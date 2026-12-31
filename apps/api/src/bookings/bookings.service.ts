import {
  BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException,
  OnModuleDestroy, OnModuleInit,
} from '@nestjs/common';
import { BookingStatus, EntityKind, Prisma, RequirementField, RoleName } from '@prisma/client';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { canAccessTemple, isSuperAdmin } from '../common/temple-access';
import { AuthUser } from '../common/types';
import { CreateBookingDto } from './dto';
import { activeDiscount } from '../offers/discount';
import { discounted } from '../offers/pricing';
export const HOLD_MINUTES = Number(process.env.BOOKING_HOLD_MINUTES ?? 15);
const SERVICE_FEE_BPS = Number(process.env.SERVICE_FEE_BPS ?? 0); // 500 = 5%

/** Which profile column fills a requirement when the devotee picks a saved profile. */
const FROM_PROFILE: Partial<Record<RequirementField, (p: any) => string | undefined>> = {
  FULL_NAME: (p) => p.displayName,
  PET_NAME: (p) => (p.kind === 'PET' ? p.displayName : undefined),
  BUSINESS_NAME: (p) => (p.kind === 'BUSINESS' ? p.displayName : undefined),
  NAKSHATRA: (p) => p.nakshatra ?? undefined,
  RASI: (p) => p.rasi ?? undefined,
  GOTRA: (p) => p.gotra ?? undefined,
  DATE_OF_BIRTH: (p) => (p.dateOfBirth ? new Date(p.dateOfBirth).toISOString().slice(0, 10) : undefined),
  VEHICLE_REGISTRATION: (p) => p.attributes?.registrationNo,
  PROPERTY_ADDRESS: (p) => p.attributes?.location,
  PRAYER_INTENTION: (p) => p.attributes?.intention ?? p.attributes?.purpose ?? p.attributes?.occasion,
};

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newReference = () => {
  const bytes = randomBytes(6);
  let s = '';
  for (const b of bytes) s += ALPHABET[b % ALPHABET.length];
  return `KVL-${new Date().getFullYear()}-${s}`;
};

type Tx = Prisma.TransactionClient;

@Injectable()
export class BookingsService implements OnModuleInit, OnModuleDestroy {
  private log = new Logger('Bookings');
  private timer?: NodeJS.Timeout;

  constructor(private prisma: PrismaService, private audit: AuditService) {}

  onModuleInit() {
    // Unpaid bookings give their seat back after the hold runs out
    this.timer = setInterval(() => this.expireHolds().catch((e) => this.log.error(e)), 60_000);
    this.timer.unref?.();
  }
  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  // ---------- helpers ----------

  private async history(tx: Tx, bookingId: string, from: BookingStatus | null, to: BookingStatus, actor?: AuthUser | null, reason?: string) {
    const role = actor?.roles[0]?.role as RoleName | undefined;
    await tx.bookingStatusHistory.create({
      data: { bookingId, fromStatus: from, toStatus: to, actorId: actor?.id ?? null, actorRole: role ?? null, reason },
    });
  }

  /** Moves a booking only if it is still in one of `from` – safe against two requests racing. */
  private async move(tx: Tx, bookingId: string, from: BookingStatus[], to: BookingStatus, actor?: AuthUser | null, reason?: string, extra: Prisma.BookingUpdateManyMutationInput = {}) {
    const current = await tx.booking.findUnique({ where: { id: bookingId } });
    if (!current) throw new NotFoundException('Booking not found.');
    const res = await tx.booking.updateMany({ where: { id: bookingId, status: { in: from } }, data: { status: to, ...extra } });
    if (res.count === 0) throw new ConflictException(`This booking is ${current.status.toLowerCase().replace(/_/g, ' ')}, so it can’t be changed that way.`);
    await this.history(tx, bookingId, current.status, to, actor, reason);
    return current;
  }

  private async releaseSeat(tx: Tx, slotId: string | null) {
    if (!slotId) return;
    await tx.$executeRaw`UPDATE "ServiceSlot" SET "booked" = GREATEST("booked" - 1, 0) WHERE "id" = ${slotId}`;
  }

  /** Takes one seat with a row lock, so two devotees can never get the last seat. */
  private async takeSeat(tx: Tx, slotId: string) {
    const rows = await tx.$queryRaw<{ capacity: number; booked: number; isBlocked: boolean }[]>`
      SELECT "capacity", "booked", "isBlocked" FROM "ServiceSlot" WHERE "id" = ${slotId} FOR UPDATE`;
    const slot = rows[0];
    if (!slot) throw new NotFoundException('That time slot no longer exists.');
    if (slot.isBlocked) throw new ConflictException('The temple has closed this time slot.');
    if (slot.booked >= slot.capacity) throw new ConflictException('This time slot just filled up. Please pick another.');
    await tx.$executeRaw`UPDATE "ServiceSlot" SET "booked" = "booked" + 1 WHERE "id" = ${slotId}`;
  }

  private canStaff(user: AuthUser, templeId: string, fulfilmentMode: string) {
    if (canAccessTemple(user, templeId, ['TEMPLE_ADMIN', 'TEMPLE_STAFF'])) return true;
    return fulfilmentMode !== 'TEMPLE_STAFF' && user.roles.some((r) => r.role === 'OPS_STAFF');
  }

  // ---------- devotee ----------

  async create(user: AuthUser, dto: CreateBookingDto) {
    if (dto.idempotencyKey) {
      const existing = await this.prisma.booking.findUnique({ where: { idempotencyKey: dto.idempotencyKey } });
      if (existing) {
        if (existing.devoteeId !== user.id) throw new ConflictException('Duplicate request.');
        return this.getForUser(user, existing.reference);
      }
    }

    const service = await this.prisma.templeService.findUnique({
      where: { id: dto.serviceId },
      include: { temple: true, requirements: true },
    });
    if (!service || !service.isActive || service.temple.status !== 'APPROVED') throw new BadRequestException('This service is not open for booking.');
    if (dto.items.length > service.maxProfilesPerBooking) {
      throw new BadRequestException(`This temple takes at most ${service.maxProfilesPerBooking} names per booking.`);
    }

    const slot = await this.prisma.serviceSlot.findFirst({ where: { id: dto.slotId, serviceId: service.id } });
    if (!slot) throw new BadRequestException('Pick a time slot for this service.');
    const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z');
    if (slot.date < today) throw new BadRequestException('That date has passed.');

    // Build what the priest will see, checking only the details THIS temple asks for
    const snapshots: { profileId: string | null; kind: EntityKind; snapshot: Record<string, string> }[] = [];
    for (const [i, item] of dto.items.entries()) {
      let profile: any = null;
      if (item.profileId) {
        profile = await this.prisma.devotionalProfile.findFirst({ where: { id: item.profileId, ownerId: user.id, archivedAt: null } });
        if (!profile) throw new BadRequestException(`Profile ${i + 1} was not found.`);
      }
      const kind: EntityKind = profile?.kind ?? item.kind ?? 'PERSON';
      if (!service.allowedEntityKinds.includes(kind)) {
        throw new BadRequestException(`This service can’t be booked for a ${kind.toLowerCase()}.`);
      }
      const snap: Record<string, string> = { kind };
      for (const req of service.requirements.filter((r) => r.appliesTo.includes(kind))) {
        const typed = item.details?.[req.field]?.trim();
        const value = typed || (profile ? FROM_PROFILE[req.field]?.(profile) : undefined);
        if (!value && req.isRequired) throw new BadRequestException(`Please give “${req.label}” for name ${i + 1}.`);
        if (value) snap[req.label] = value;
      }
      if (!snap['Name'] && !snap['Pet name'] && !snap['Business name']) {
        snap['Name'] = item.details?.FULL_NAME?.trim() || profile?.displayName || '';
        if (!snap['Name']) throw new BadRequestException(`Please give a name for entry ${i + 1}.`);
      }
      snapshots.push({ profileId: profile?.id ?? null, kind, snapshot: snap });
    }

    const percentOff = await activeDiscount(this.prisma, service.id);
    const subtotal = discounted(service.priceMinor, percentOff) * snapshots.length;
    const fee = Math.round((subtotal * SERVICE_FEE_BPS) / 10_000);
    const reference = newReference();

    const booking = await this.prisma.$transaction(async (tx) => {
      await this.takeSeat(tx, slot.id);
      const b = await tx.booking.create({
        data: {
          reference,
          devoteeId: user.id,
          templeId: service.templeId,
          serviceId: service.id,
          slotId: slot.id,
          status: 'PAYMENT_PENDING',
          scheduledDate: slot.date,
          scheduledTime: slot.startTime,
          specialNotes: dto.specialNotes,
          subtotalMinor: subtotal,
          feeMinor: fee,
          taxMinor: 0, // GST on the service fee is added once the tax treatment is confirmed
          totalMinor: subtotal + fee,
          displayCurrency: dto.displayCurrency,
          holdExpiresAt: new Date(Date.now() + HOLD_MINUTES * 60_000),
          idempotencyKey: dto.idempotencyKey,
          profiles: { create: snapshots.map((s) => ({ profileId: s.profileId, kind: s.kind, snapshot: s.snapshot })) },
        },
      });
      await this.history(tx, b.id, null, 'CREATED', user);
      await this.history(tx, b.id, 'CREATED', 'PAYMENT_PENDING', user, `Seat held for ${HOLD_MINUTES} minutes`);
      return b;
    }, { isolationLevel: 'ReadCommitted' });

    return this.getForUser(user, booking.reference);
  }

  myBookings(user: AuthUser) {
    return this.prisma.booking.findMany({
      where: { devoteeId: user.id },
      include: { temple: { select: { name: true, slug: true, city: true } }, service: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async getForUser(user: AuthUser, reference: string) {
    const b = await this.prisma.booking.findUnique({
      where: { reference },
      include: {
        temple: { select: { id: true, name: true, slug: true, city: true, state: true, fulfilmentMode: true, timeZone: true } },
        service: { select: { name: true, darshanLevel: true, cancellationHours: true } },
        profiles: { select: { kind: true, snapshot: true } },
        statusHistory: { orderBy: { createdAt: 'asc' }, select: { toStatus: true, reason: true, createdAt: true, actorRole: true } },
        payments: { select: { provider: true, status: true, amountMinor: true, isSandbox: true, verifiedAt: true }, orderBy: { createdAt: 'desc' } },
      },
    });
    if (!b) throw new NotFoundException('Booking not found.');
    const own = b.devoteeId === user.id;
    if (!own && !isSuperAdmin(user) && !this.canStaff(user, b.templeId, b.temple.fulfilmentMode)) {
      throw new NotFoundException('Booking not found.');
    }
    return b;
  }

  async cancelByDevotee(user: AuthUser, reference: string, reason?: string) {
    const b = await this.prisma.booking.findUnique({ where: { reference }, include: { service: true } });
    if (!b || b.devoteeId !== user.id) throw new NotFoundException('Booking not found.');

    return this.prisma.$transaction(async (tx) => {
      if (b.status === 'PAYMENT_PENDING' || b.status === 'CREATED') {
        await this.move(tx, b.id, ['CREATED', 'PAYMENT_PENDING'], 'CANCELLED', user, reason ?? 'Cancelled before payment');
        await this.releaseSeat(tx, b.slotId);
        return { status: 'CANCELLED' };
      }
      if (b.status === 'PAID' || b.status === 'TEMPLE_CONFIRMED') {
        const start = new Date(`${b.scheduledDate.toISOString().slice(0, 10)}T${b.scheduledTime ?? '00:00'}:00+05:30`);
        const hoursLeft = (start.getTime() - Date.now()) / 3_600_000;
        if (hoursLeft < b.service.cancellationHours) {
          throw new BadRequestException(`Free cancellation closes ${b.service.cancellationHours} hours before the ritual. Please contact support.`);
        }
        await this.move(tx, b.id, ['PAID', 'TEMPLE_CONFIRMED'], 'CANCELLED', user, reason ?? 'Cancelled by devotee');
        await this.move(tx, b.id, ['CANCELLED'], 'REFUND_PENDING', null, 'Refund to be processed');
        await this.releaseSeat(tx, b.slotId);
        return { status: 'REFUND_PENDING' };
      }
      throw new ConflictException('This booking can no longer be cancelled here. Please contact support.');
    });
  }

  // ---------- payments call these ----------

  /** Idempotent: called by verified checkout AND by the webhook; whichever comes first wins. */
  async markPaid(bookingId: string) {
    return this.prisma.$transaction(async (tx) => {
      const b = await tx.booking.findUnique({ where: { id: bookingId } });
      if (!b) return;
      if (['PAID', 'TEMPLE_CONFIRMED', 'PRIEST_ASSIGNED', 'SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'PROOF_AVAILABLE'].includes(b.status)) return;
      if (b.status === 'PAYMENT_PENDING' || b.status === 'CREATED') {
        await this.move(tx, b.id, ['PAYMENT_PENDING', 'CREATED'], 'PAID', null, 'Payment verified', { holdExpiresAt: null });
        return;
      }
      if (b.status === 'EXPIRED' && b.slotId) {
        // Money arrived after the hold ended: take the seat again if one is free, else refund
        try {
          await this.takeSeat(tx, b.slotId);
          await this.move(tx, b.id, ['EXPIRED'], 'PAID', null, 'Payment verified after hold; seat re-taken', { holdExpiresAt: null });
        } catch {
          await this.move(tx, b.id, ['EXPIRED'], 'REFUND_PENDING', null, 'Paid after the slot filled – full refund due');
        }
        return;
      }
      // Paid for a cancelled booking → refund
      if (b.status === 'CANCELLED') await this.move(tx, b.id, ['CANCELLED'], 'REFUND_PENDING', null, 'Payment arrived for a cancelled booking');
    });
  }

  async expireHolds() {
    const due = await this.prisma.booking.findMany({
      where: { status: 'PAYMENT_PENDING', holdExpiresAt: { lt: new Date() } },
      select: { id: true },
      take: 200,
    });
    for (const { id } of due) {
      await this.prisma.$transaction(async (tx) => {
        const res = await tx.booking.updateMany({ where: { id, status: 'PAYMENT_PENDING' }, data: { status: 'EXPIRED' } });
        if (!res.count) return;
        const b = await tx.booking.findUniqueOrThrow({ where: { id } });
        await this.history(tx, id, 'PAYMENT_PENDING', 'EXPIRED', null, 'Not paid in time – seat released');
        await this.releaseSeat(tx, b.slotId);
      });
    }
    if (due.length) this.log.log(`Released ${due.length} unpaid booking(s).`);
  }

  // ---------- temple side ----------

  async listForTemple(user: AuthUser, templeId: string, date?: string, status?: BookingStatus) {
    const temple = await this.prisma.temple.findUnique({ where: { id: templeId } });
    if (!temple) throw new NotFoundException('Temple not found.');
    if (!isSuperAdmin(user) && !this.canStaff(user, templeId, temple.fulfilmentMode)) throw new ForbiddenException('You cannot see this temple’s bookings.');
    return this.prisma.booking.findMany({
      where: {
        templeId,
        ...(date ? { scheduledDate: new Date(`${date}T00:00:00.000Z`) } : {}),
        ...(status ? { status } : { status: { notIn: ['CREATED', 'PAYMENT_PENDING', 'EXPIRED'] } }),
      },
      include: {
        service: { select: { name: true } },
        profiles: { select: { kind: true, snapshot: true } },
        devotee: { select: { fullName: true, countryCode: true } }, // no phone/email: priests don't need it
      },
      orderBy: [{ scheduledDate: 'asc' }, { scheduledTime: 'asc' }],
      take: 500,
    });
  }

  private async staffBooking(user: AuthUser, bookingId: string) {
    const b = await this.prisma.booking.findUnique({ where: { id: bookingId }, include: { temple: true } });
    if (!b) throw new NotFoundException('Booking not found.');
    if (!isSuperAdmin(user) && !this.canStaff(user, b.templeId, b.temple.fulfilmentMode)) throw new ForbiddenException('You cannot change this booking.');
    return b;
  }

  async confirm(user: AuthUser, bookingId: string) {
    const b = await this.staffBooking(user, bookingId);
    const byOps = !canAccessTemple(user, b.templeId, ['TEMPLE_ADMIN', 'TEMPLE_STAFF']);
    await this.prisma.$transaction((tx) =>
      this.move(tx, b.id, ['PAID'], 'TEMPLE_CONFIRMED', user, byOps ? 'Confirmed by Koviloka operations' : 'Confirmed by temple', {
        confirmedBy: byOps ? 'KOVILOKA_OPS' : 'TEMPLE_STAFF',
      }),
    );
    await this.audit.log({ actorId: user.id, action: 'BOOKING_CONFIRMED', entityType: 'Booking', entityId: b.id, templeId: b.templeId });
    return { status: 'TEMPLE_CONFIRMED' };
  }

  async reject(user: AuthUser, bookingId: string, reason: string) {
    const b = await this.staffBooking(user, bookingId);
    await this.prisma.$transaction(async (tx) => {
      await this.move(tx, b.id, ['PAID', 'TEMPLE_CONFIRMED'], 'REJECTED_BY_TEMPLE', user, reason);
      await this.move(tx, b.id, ['REJECTED_BY_TEMPLE'], 'REFUND_PENDING', null, 'Full refund due – temple could not perform');
      await this.releaseSeat(tx, b.slotId);
    });
    await this.audit.log({ actorId: user.id, action: 'BOOKING_REJECTED', entityType: 'Booking', entityId: b.id, templeId: b.templeId, after: { reason } });
    return { status: 'REFUND_PENDING' };
  }
}
