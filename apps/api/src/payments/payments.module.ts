import {
  BadRequestException, Body, Controller, ForbiddenException, Headers, HttpCode, Injectable, Logger, Module,
  NotFoundException, Post, Req, UnauthorizedException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import type { Request } from 'express';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { BookingsModule } from '../bookings/bookings.module';
import { BookingsService } from '../bookings/bookings.service';
import { CurrentUser, Public } from '../common/decorators';
import { AuthUser } from '../common/types';
import { RazorpayClient, checkoutSignatureValid, webhookSignatureValid } from './razorpay';

class CheckoutDto { @IsString() bookingReference: string; }
class VerifyDto { @IsString() orderId: string; @IsString() paymentId: string; @IsString() signature: string; }
class SandboxDto { @IsString() orderId: string; }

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
  constructor(private prisma: PrismaService, private bookings: BookingsService, private audit: AuditService) {}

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
    if (!payment) return { ok: true };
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

@Module({ imports: [BookingsModule], controllers: [PaymentsController], providers: [PaymentsService] })
export class PaymentsModule {}
