import { Controller, ForbiddenException, Get, Injectable, Logger, Module, NotFoundException, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CurrentUser, Roles } from '../common/decorators';
import { AuthUser } from '../common/types';
import { assertTempleAccess } from '../common/temple-access';
import { RazorpayClient } from '../payments/razorpay';
import { DEFAULT_BOOKING_FEE_BPS, DEFAULT_DONATION_FEE_BPS, DEFAULT_PRIEST_SHARE_BPS, computeSplit } from './split';

/**
 * Money flow (Razorpay Route):
 *   Devotee pays → Koviloka's Razorpay account → split right after capture:
 *     • Temple share   → temple's linked account (acc_…)   [bookings: held until the Archanai is done]
 *     • Priest dakshina → recorded, paid after the priest completes the Archanai
 *     • Koviloka fee    → stays in Koviloka's account
 * If Route isn't switched on (ROUTE_ENABLED=true) or the temple has no linked account yet,
 * the temple share is recorded as PENDING_MANUAL and paid in the weekly settlement.
 */
@Injectable()
export class SplitService {
  private log = new Logger('Split');
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  private rzp() {
    const id = process.env.RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET;
    return id && secret ? new RazorpayClient(id, secret) : null;
  }

  async ruleFor(templeId: string, kind: 'BOOKING' | 'DONATION') {
    const now = new Date();
    const ag = await this.prisma.commercialAgreement.findFirst({
      where: { templeId, validFrom: { lte: now }, OR: [{ validTo: null }, { validTo: { gte: now } }] },
      orderBy: { validFrom: 'desc' },
    });
    return kind === 'DONATION'
      ? { platformBps: ag?.donationFeeBps ?? DEFAULT_DONATION_FEE_BPS(), priestBps: 0 }
      : { platformBps: ag?.percentBps ?? DEFAULT_BOOKING_FEE_BPS(), priestBps: ag?.priestShareBps ?? DEFAULT_PRIEST_SHARE_BPS() };
  }

  /** Called once a payment is verified. Safe to call twice: the second call does nothing. */
  async splitPayment(kind: 'BOOKING' | 'DONATION', sourceId: string, templeId: string, grossMinor: number, currency: string, providerPaymentId: string, isSandbox: boolean) {
    if (await this.prisma.paymentSplit.count({ where: { sourceKind: kind, sourceId } })) return;
    const temple = await this.prisma.temple.findUniqueOrThrow({ where: { id: templeId }, select: { razorpayAccountId: true, name: true } });
    const rule = await this.ruleFor(templeId, kind);
    const s = computeSplit(grossMinor, rule);

    let templeStatus: 'TRANSFERRED' | 'PENDING_MANUAL' | 'FAILED' = 'PENDING_MANUAL';
    let transferId: string | null = null;
    let note = temple.razorpayAccountId ? 'Route is off: paid in the weekly settlement' : 'Temple has no linked bank account yet: paid in the weekly settlement';
    const rzp = this.rzp();
    const routeOn = process.env.ROUTE_ENABLED === 'true' && !isSandbox && process.env.PAYMENT_PROVIDER === 'razorpay';
    if (routeOn && rzp && temple.razorpayAccountId && s.temple > 0) {
      try {
        const res = await rzp.transfer(providerPaymentId, [{
          account: temple.razorpayAccountId, amount: s.temple, currency,
          notes: { kind, source: sourceId, temple: temple.name.slice(0, 60) },
          on_hold: kind === 'BOOKING', // released when the Archanai is completed, so refunds stay possible
        }]);
        transferId = res.items?.[0]?.id ?? null;
        templeStatus = 'TRANSFERRED';
        note = kind === 'BOOKING' ? 'Sent to temple, on hold until the Archanai is completed' : 'Sent to temple';
      } catch (e: any) {
        templeStatus = 'FAILED';
        note = `Route transfer failed: ${String(e?.message ?? e).slice(0, 180)}`;
        this.log.error(`${kind} ${sourceId}: ${note}`);
      }
    }

    await this.prisma.paymentSplit.createMany({
      data: [
        { sourceKind: kind, sourceId, templeId, party: 'TEMPLE', accountId: temple.razorpayAccountId, amountMinor: s.temple, status: templeStatus, transferId, note },
        ...(s.priest > 0 ? [{ sourceKind: kind, sourceId, templeId, party: 'PRIEST' as const, amountMinor: s.priest, status: 'PENDING_MANUAL' as const, note: 'Paid to the priest after the Archanai is completed' }] : []),
        { sourceKind: kind, sourceId, templeId, party: 'PLATFORM', amountMinor: s.platform, status: 'RETAINED', note: `Koviloka fee ${(rule.platformBps / 100).toFixed(2)}%` },
      ],
    });
    await this.audit.log({ action: 'PAYMENT_SPLIT', entityType: kind === 'BOOKING' ? 'Booking' : 'Donation', entityId: sourceId, templeId, after: { ...s, templeStatus, transferId } });
  }

  /** Release a held booking transfer to the temple (after the Archanai is done). Super admin / ops. */
  async release(user: AuthUser, splitId: string) {
    const sp = await this.prisma.paymentSplit.findUnique({ where: { id: splitId } });
    if (!sp) throw new NotFoundException('Split not found.');
    if (!sp.transferId) throw new ForbiddenException('This share was not sent through Route; pay it in the settlement.');
    const rzp = this.rzp();
    if (!rzp) throw new ForbiddenException('Razorpay keys are not set.');
    await rzp.releaseTransfer(sp.transferId);
    await this.prisma.paymentSplit.update({ where: { id: splitId }, data: { note: 'Released to temple' } });
    await this.audit.log({ actorId: user.id, action: 'TRANSFER_RELEASED', entityType: 'PaymentSplit', entityId: splitId, templeId: sp.templeId });
    return { ok: true };
  }

  async templeSummary(user: AuthUser, templeId: string) {
    assertTempleAccess(user, templeId, ['TEMPLE_ADMIN']);
    const [rows, groups, rule, donationRule, temple] = await Promise.all([
      this.prisma.paymentSplit.findMany({ where: { templeId }, orderBy: { createdAt: 'desc' }, take: 200 }),
      this.prisma.paymentSplit.groupBy({ by: ['party', 'status'], where: { templeId }, _sum: { amountMinor: true } }),
      this.ruleFor(templeId, 'BOOKING'),
      this.ruleFor(templeId, 'DONATION'),
      this.prisma.temple.findUniqueOrThrow({ where: { id: templeId }, select: { razorpayAccountId: true } }),
    ]);
    const sum = (party: string, status?: string) => groups.filter((g) => g.party === party && (!status || g.status === status)).reduce((a, g) => a + (g._sum.amountMinor ?? 0), 0);
    return {
      linkedAccount: !!temple.razorpayAccountId,
      routeEnabled: process.env.ROUTE_ENABLED === 'true',
      bookingFeePct: rule.platformBps / 100,
      priestSharePct: rule.priestBps / 100,
      donationFeePct: donationRule.platformBps / 100,
      totals: {
        templeShare: sum('TEMPLE'),
        transferred: sum('TEMPLE', 'TRANSFERRED'),
        pendingSettlement: sum('TEMPLE', 'PENDING_MANUAL') + sum('TEMPLE', 'FAILED'),
        priestShare: sum('PRIEST'),
        kovilokaFee: sum('PLATFORM'),
      },
      rows,
    };
  }

  async platformSummary() {
    const groups = await this.prisma.paymentSplit.groupBy({ by: ['party', 'status'], _sum: { amountMinor: true } });
    const donations = await this.prisma.donation.aggregate({ where: { status: 'PAID' }, _sum: { amountMinor: true }, _count: true });
    return { groups, donations: { count: donations._count, totalMinor: donations._sum.amountMinor ?? 0 } };
  }
}

@ApiTags('money')
@ApiBearerAuth()
@Controller()
export class MoneyController {
  constructor(private split: SplitService) {}

  @Get('temples/:templeId/payouts')
  payouts(@CurrentUser() u: AuthUser, @Param('templeId') templeId: string) {
    return this.split.templeSummary(u, templeId);
  }

  @Roles('SUPER_ADMIN', 'OPS_STAFF')
  @Get('admin/money')
  money() {
    return this.split.platformSummary();
  }

  @Roles('SUPER_ADMIN', 'OPS_STAFF')
  @Post('admin/splits/:id/release')
  release(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.split.release(u, id);
  }
}

@Module({ controllers: [MoneyController], providers: [SplitService], exports: [SplitService] })
export class MoneyModule {}
