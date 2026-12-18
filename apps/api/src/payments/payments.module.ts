import {
  BadRequestException, Body, Controller, ForbiddenException, Headers, HttpCode, Injectable, Logger, Module,
  NotFoundException, Post, Req, UnauthorizedException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';
import { DonationPurpose } from '@prisma/client';
import { MoneyModule, SplitService } from '../money/money.module';
import type { Request } from 'express';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { BookingsModule } from '../bookings/bookings.module';
import { BookingsService } from '../bookings/bookings.service';
import { CurrentUser, Public } from '../common/decorators';
import { assertTempleAccess } from '../common/temple-access';
import { Get, Param } from '@nestjs/common';
import { AuthUser } from '../common/types';
import { RazorpayClient, checkoutSignatureValid, webhookSignatureValid } from './razorpay';

class CheckoutDto { @IsString() bookingReference: string; }
class VerifyDto { @IsString() orderId: string; @IsString() paymentId: string; @IsString() signature: string; }
class SandboxDto { @IsString() orderId: string; }
class DonateDto {
  @IsInt() @Min(1000) @Max(50_000_000) amountMinor: number; // ₹10 – ₹5,00,000
  @IsOptional() @IsEnum(DonationPurpose) purpose?: DonationPurpose;
  @IsString() @Length(2, 80) donorName: string;
  @IsOptional() @IsBoolean() anonymous?: boolean;
  @IsOptional() @IsString() @Length(0, 300) message?: string;
}

/**
 * PAYMENT_PROVIDER:
 *  - "razorpay": real Razorpay (use rzp_test_ keys until go-live). Booking becomes PAID only after the
 *    checkout signature is verified AND the payment is fetched from Razorpay's API, or a signed webhook arrives.
 *  - "sandbox": development only, no money moves, every payment is marked isSandbox. Refused in production.
 */
const provider = () => (process.env.PAYMENT_PROVIDER ?? 'sandbox') as 'razorpay' | 'sandbox';

@Injectable()
export class PaymentsService {
  private log = new Logger('Payments');
  constructor(private prisma: PrismaService, private bookings: BookingsService, private audit: AuditService, private split: SplitService) {}

  private rzp() {
    const id = process.env.RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET;
    if (!id || !secret) throw new BadRequestException('Online payment is not set up yet (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET).');
    return new RazorpayClient(id, secret);
  }

  async checkout(user: AuthUser, reference: string) {
    const b = await this.prisma.booking.findUnique({
      where: { reference },
      include: { devotee: true, temple: { select: { name: true } }, service: { select: { name: true } }, payments: true },
    });
    if (!b || b.devoteeId !== user.id) throw new NotFoundException('Booking not found.');
    if (b.status !== 'PAYMENT_PENDING') throw new BadRequestException('This booking is not waiting for payment.');
    if (b.holdExpiresAt && b.holdExpiresAt < new Date()) throw new BadRequestException('The seat hold has ended. Please book again.');

    const p = provider();
    if (p === 'sandbox' && process.env.NODE_ENV === 'production') throw new ForbiddenException('Sandbox payments are disabled in production.');

    let payment = b.payments.find((x) => x.status === 'CREATED' && x.provider === p && x.amountMinor === b.totalMinor);
    if (!payment) {
      let orderId: string;
      if (p === 'razorpay') {
        const order = await this.rzp().createOrder(b.totalMinor, b.currency, b.reference, { booking: b.reference });
        orderId = order.id;
      } else {
        orderId = `sandbox_order_${b.reference}_${Date.now()}`;
      }
      payment = await this.prisma.payment.create({
        data: { bookingId: b.id, provider: p, providerOrderId: orderId, amountMinor: b.totalMinor, currency: b.currency, isSandbox: p === 'sandbox' || (process.env.RAZORPAY_KEY_ID ?? '').startsWith('rzp_test_') },
      });
    }
    return {
      provider: p,
      keyId: p === 'razorpay' ? process.env.RAZORPAY_KEY_ID : null,
      orderId: payment.providerOrderId,
      amount: payment.amountMinor,
      currency: payment.currency,
      description: `${b.service.name} – ${b.temple.name}`,
      bookingReference: b.reference,
      holdExpiresAt: b.holdExpiresAt,
      prefill: { name: b.devotee.fullName, email: b.devotee.email ?? undefined, contact: b.devotee.phone ?? undefined },
    };
  }

  /** Browser says "paid": we trust nothing until the signature matches and Razorpay itself confirms. */
  async verify(user: AuthUser, dto: VerifyDto) {
    const payment = await this.prisma.payment.findUnique({ where: { providerOrderId: dto.orderId }, include: { booking: true } });
    if (!payment || payment.booking.devoteeId !== user.id) throw new NotFoundException('Payment not found.');
    if (payment.provider !== 'razorpay') throw new BadRequestException('Wrong payment provider.');
    if (!checkoutSignatureValid(dto.orderId, dto.paymentId, dto.signature, process.env.RAZORPAY_KEY_SECRET ?? '')) {
      await this.audit.log({ actorId: user.id, action: 'PAYMENT_SIGNATURE_INVALID', entityType: 'Payment', entityId: payment.id });
      throw new BadRequestException('Payment could not be verified.');
    }
    const rzp = this.rzp();
    let remote = await rzp.fetchPayment(dto.paymentId);
    if (remote.order_id !== dto.orderId || remote.amount !== payment.amountMinor || remote.currency !== payment.currency) {
      throw new BadRequestException('Payment details do not match this booking.');
    }
    if (remote.status === 'authorized') {
      await rzp.capture(dto.paymentId, payment.amountMinor, payment.currency);
      remote = await rzp.fetchPayment(dto.paymentId);
    }
    if (remote.status !== 'captured') throw new BadRequestException(`Payment is ${remote.status}, not complete yet.`);
    await this.settle(payment.id, dto.paymentId, remote.method);
    return { status: 'PAID', bookingReference: payment.booking.reference };
  }

  /** Development only. Clearly a test: no money, isSandbox=true, refused in production. */
  async completeSandbox(user: AuthUser, dto: SandboxDto) {
    if (provider() !== 'sandbox' || process.env.NODE_ENV === 'production') throw new ForbiddenException('Sandbox payments are off.');
    const payment = await this.prisma.payment.findUnique({ where: { providerOrderId: dto.orderId }, include: { booking: true } });
    if (!payment || payment.booking.devoteeId !== user.id || payment.provider !== 'sandbox') throw new NotFoundException('Payment not found.');
    await this.settle(payment.id, `sandbox_pay_${Date.now()}`, 'sandbox');
    return { status: 'PAID', bookingReference: payment.booking.reference, sandbox: true };
  }

  private async settle(paymentId: string, providerPaymentId: string, method?: string) {
    const updated = await this.prisma.payment.updateMany({
      where: { id: paymentId, status: { in: ['CREATED', 'AUTHORIZED'] } },
      data: { status: 'CAPTURED', providerPaymentId, method, verifiedAt: new Date() },
    });
    const payment = await this.prisma.payment.findUniqueOrThrow({ where: { id: paymentId } });
    if (updated.count) await this.audit.log({ action: 'PAYMENT_CAPTURED', entityType: 'Payment', entityId: paymentId, after: { providerPaymentId, method } });
    await this.bookings.markPaid(payment.bookingId);
    // Split only money we will keep: a booking that went to REFUND_PENDING is not split.
    const b = await this.prisma.booking.findUniqueOrThrow({ where: { id: payment.bookingId }, select: { status: true, templeId: true } });
    if (b.status === 'PAID') {
      await this.split.splitPayment('BOOKING', payment.bookingId, b.templeId, payment.amountMinor, payment.currency, providerPaymentId, payment.isSandbox)
        .catch((e) => this.log.error(`Split failed for booking ${payment.bookingId}: ${e?.message ?? e}`));
    }
  }

  // ---------- Donations ----------

  async donate(templeId: string, dto: DonateDto, user?: AuthUser) {
    const t = await this.prisma.temple.findUnique({ where: { id: templeId }, select: { id: true, name: true, status: true, donationsEnabled: true } });
    if (!t || t.status !== 'APPROVED') throw new NotFoundException('Temple not found.');
    if (!t.donationsEnabled) throw new BadRequestException('This temple is not accepting online donations right now.');
    const p = provider();
    if (p === 'sandbox' && process.env.NODE_ENV === 'production') throw new ForbiddenException('Sandbox payments are disabled in production.');
    const reference = `KVD-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const orderId = p === 'razorpay'
      ? (await this.rzp().createOrder(dto.amountMinor, 'INR', reference, { donation: reference, temple: t.name.slice(0, 60) })).id
      : `sandbox_donation_${reference}_${Date.now()}`;
    await this.prisma.donation.create({
      data: {
        reference, templeId, devoteeId: user?.id ?? null, donorName: dto.donorName.trim(), anonymous: !!dto.anonymous,
        purpose: dto.purpose ?? 'HUNDI', message: dto.message?.trim() || null, amountMinor: dto.amountMinor,
        provider: p, providerOrderId: orderId, isSandbox: p === 'sandbox' || (process.env.RAZORPAY_KEY_ID ?? '').startsWith('rzp_test_'),
      },
    });
    const rule = await this.split.ruleFor(templeId, 'DONATION');
    return {
      provider: p, keyId: p === 'razorpay' ? process.env.RAZORPAY_KEY_ID : null, orderId, amount: dto.amountMinor, currency: 'INR',
      reference, description: `Donation – ${t.name}`, kovilokaFeePct: rule.platformBps / 100,
    };
  }

  async verifyDonation(dto: VerifyDto) {
    const d = await this.prisma.donation.findUnique({ where: { providerOrderId: dto.orderId } });
    if (!d || d.provider !== 'razorpay') throw new NotFoundException('Donation not found.');
    if (!checkoutSignatureValid(dto.orderId, dto.paymentId, dto.signature, process.env.RAZORPAY_KEY_SECRET ?? '')) throw new BadRequestException('Payment could not be verified.');
    const rzp = this.rzp();
    let remote = await rzp.fetchPayment(dto.paymentId);
    if (remote.order_id !== dto.orderId || remote.amount !== d.amountMinor) throw new BadRequestException('Payment details do not match this donation.');
    if (remote.status === 'authorized') { await rzp.capture(dto.paymentId, d.amountMinor, d.currency); remote = await rzp.fetchPayment(dto.paymentId); }
    if (remote.status !== 'captured') throw new BadRequestException(`Payment is ${remote.status}, not complete yet.`);
    await this.settleDonation(d.id, dto.paymentId);
    return { status: 'PAID', reference: d.reference };
  }

  async sandboxDonation(dto: SandboxDto) {
    if (provider() !== 'sandbox' || process.env.NODE_ENV === 'production') throw new ForbiddenException('Sandbox payments are off.');
    const d = await this.prisma.donation.findUnique({ where: { providerOrderId: dto.orderId } });
    if (!d || d.provider !== 'sandbox') throw new NotFoundException('Donation not found.');
    await this.settleDonation(d.id, `sandbox_pay_${Date.now()}`);
    return { status: 'PAID', reference: d.reference, sandbox: true };
  }

  private async settleDonation(id: string, providerPaymentId: string) {
    const res = await this.prisma.donation.updateMany({ where: { id, status: 'PENDING' }, data: { status: 'PAID', providerPaymentId, paidAt: new Date() } });
    const d = await this.prisma.donation.findUniqueOrThrow({ where: { id } });
    if (!res.count) return d;
    await this.audit.log({ action: 'DONATION_PAID', entityType: 'Donation', entityId: id, templeId: d.templeId, after: { amountMinor: d.amountMinor } });
    await this.split.splitPayment('DONATION', id, d.templeId, d.amountMinor, d.currency, providerPaymentId, d.isSandbox)
      .catch((e) => this.log.error(`Split failed for donation ${id}: ${e?.message ?? e}`));
    return d;
  }

  async donationReceipt(reference: string) {
    const d = await this.prisma.donation.findUnique({ where: { reference }, include: { temple: { select: { name: true, slug: true } } } });
    if (!d) throw new NotFoundException('Donation not found.');
    const splits = await this.prisma.paymentSplit.findMany({ where: { sourceKind: 'DONATION', sourceId: d.id }, select: { party: true, amountMinor: true } });
    return {
      reference: d.reference, status: d.status, amountMinor: d.amountMinor, purpose: d.purpose, donorName: d.anonymous ? 'Anonymous' : d.donorName,
      temple: d.temple, paidAt: d.paidAt, isSandbox: d.isSandbox, orderId: d.status === 'PENDING' ? d.providerOrderId : undefined, provider: d.provider,
      keyId: d.status === 'PENDING' && d.provider === 'razorpay' ? process.env.RAZORPAY_KEY_ID : undefined,
      split: Object.fromEntries(splits.map((s) => [s.party, s.amountMinor])),
    };
  }

  async recentDonors(slug: string) {
    const t = await this.prisma.temple.findUnique({ where: { slug }, select: { id: true } });
    if (!t) throw new NotFoundException('Temple not found.');
    const [recent, agg] = await Promise.all([
      this.prisma.donation.findMany({ where: { templeId: t.id, status: 'PAID' }, orderBy: { paidAt: 'desc' }, take: 8, select: { donorName: true, anonymous: true, purpose: true, paidAt: true } }),
      this.prisma.donation.aggregate({ where: { templeId: t.id, status: 'PAID' }, _count: true }),
    ]);
    const rule = await this.split.ruleFor(t.id, 'DONATION');
    return { count: agg._count, kovilokaFeePct: rule.platformBps / 100, recent: recent.map((r) => ({ name: r.anonymous ? 'A devotee' : r.donorName.split(' ')[0], purpose: r.purpose, paidAt: r.paidAt })) };
  }

  async templeDonations(user: AuthUser, templeId: string) {
    assertTempleAccess(user, templeId, ['TEMPLE_ADMIN']);
    return this.prisma.donation.findMany({
      where: { templeId, status: 'PAID' }, orderBy: { paidAt: 'desc' }, take: 300,
      select: { reference: true, donorName: true, anonymous: true, purpose: true, message: true, amountMinor: true, paidAt: true, isSandbox: true },
    });
  }

  async webhook(rawBody: Buffer | undefined, signature: string | undefined, eventId: string | undefined) {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret || !rawBody || !signature) throw new UnauthorizedException();
    const valid = webhookSignatureValid(rawBody, signature, secret);
    const body = JSON.parse(rawBody.toString('utf8'));
    const id = eventId ?? `${body.event}:${body.payload?.payment?.entity?.id ?? body.created_at}`;
    try {
      await this.prisma.paymentEvent.create({
        data: { provider: 'razorpay', providerEventId: id, type: body.event ?? 'unknown', signatureValid: valid, payload: body as Prisma.InputJsonValue },
      });
    } catch {
      return { ok: true, duplicate: true }; // Razorpay retries: each event is handled once
    }
    if (!valid) {
      this.log.warn(`Webhook with a bad signature: ${id}`);
      throw new UnauthorizedException();
    }
    const entity = body.payload?.payment?.entity;
    if (!entity?.order_id) return { ok: true };
    const payment = await this.prisma.payment.findUnique({ where: { providerOrderId: entity.order_id } });
    if (!payment) {
      const d = await this.prisma.donation.findUnique({ where: { providerOrderId: entity.order_id } });
      if (d && (body.event === 'payment.captured' || body.event === 'order.paid') && entity.amount === d.amountMinor) await this.settleDonation(d.id, entity.id);
      else if (d && body.event === 'payment.failed') await this.prisma.donation.updateMany({ where: { id: d.id, status: 'PENDING' }, data: { status: 'FAILED' } });
      return { ok: true };
    }
    await this.prisma.paymentEvent.update({ where: { providerEventId: id }, data: { paymentId: payment.id } });

    if (body.event === 'payment.captured' || body.event === 'order.paid') {
      if (entity.amount !== payment.amountMinor) {
        this.log.error(`Amount mismatch on ${payment.id}`);
        return { ok: true };
      }
      await this.settle(payment.id, entity.id, entity.method);
    } else if (body.event === 'payment.failed') {
      await this.prisma.payment.updateMany({ where: { id: payment.id, status: 'CREATED' }, data: { status: 'FAILED' } });
    }
    return { ok: true };
  }
}

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(private payments: PaymentsService) {}

  @ApiBearerAuth()
  @Post('checkout')
  @HttpCode(200)
  checkout(@CurrentUser() u: AuthUser, @Body() dto: CheckoutDto) {
    return this.payments.checkout(u, dto.bookingReference);
  }

  @ApiBearerAuth()
  @Post('verify')
  @HttpCode(200)
  verify(@CurrentUser() u: AuthUser, @Body() dto: VerifyDto) {
    return this.payments.verify(u, dto);
  }

  @ApiBearerAuth()
  @Post('sandbox/complete')
  @HttpCode(200)
  sandbox(@CurrentUser() u: AuthUser, @Body() dto: SandboxDto) {
    return this.payments.completeSandbox(u, dto);
  }

  /** Razorpay → us. Public, but only a correctly signed body is acted on. */
  @Public()
  @Post('webhook/razorpay')
  @HttpCode(200)
  webhook(
    @Req() req: Request & { rawBody?: Buffer },
    @Headers('x-razorpay-signature') signature?: string,
    @Headers('x-razorpay-event-id') eventId?: string,
  ) {
    return this.payments.webhook(req.rawBody, signature, eventId);
  }
}

@ApiTags('donations')
@Controller()
export class DonationsController {
  constructor(private payments: PaymentsService) {}

  /** Anyone can donate; if signed in, the donation is linked to their account. */
  @Public()
  @Post('temples/:templeId/donations')
  donate(@Param('templeId') templeId: string, @Body() dto: DonateDto, @CurrentUser() u?: AuthUser) {
    return this.payments.donate(templeId, dto, u);
  }

  @Public()
  @Post('donations/verify')
  @HttpCode(200)
  verify(@Body() dto: VerifyDto) {
    return this.payments.verifyDonation(dto);
  }

  @Public()
  @Post('donations/sandbox/complete')
  @HttpCode(200)
  sandbox(@Body() dto: SandboxDto) {
    return this.payments.sandboxDonation(dto);
  }

  @Public()
  @Get('donations/:reference')
  receipt(@Param('reference') reference: string) {
    return this.payments.donationReceipt(reference);
  }

  @Public()
  @Get('temples/by-slug/:slug/donors')
  donors(@Param('slug') slug: string) {
    return this.payments.recentDonors(slug);
  }

  @ApiBearerAuth()
  @Get('temples/:templeId/donations')
  list(@CurrentUser() u: AuthUser, @Param('templeId') templeId: string) {
    return this.payments.templeDonations(u, templeId);
  }
}

@Module({ imports: [BookingsModule, MoneyModule], controllers: [PaymentsController, DonationsController], providers: [PaymentsService] })
export class PaymentsModule {}
