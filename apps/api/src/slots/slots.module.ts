import { BadRequestException, Body, Controller, Get, Injectable, Module, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsDateString, IsInt, IsOptional, IsString, Matches, Max, Min } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CurrentUser, Public } from '../common/decorators';
import { assertTempleAccess } from '../common/temple-access';
import { AuthUser } from '../common/types';

export class GenerateSlotsDto {
  @IsDateString() fromDate: string; // 2027-01-05
  @IsDateString() toDate: string;
  /** Times in the temple's time zone, e.g. ["06:30","08:00","17:30"] */
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(24) @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { each: true }) times: string[];
  /** People per slot. Default: the service's daily capacity split across the times. */
  @IsOptional() @IsInt() @Min(1) @Max(1000) capacityPerSlot?: number;
  /** Days of week to skip, 0 = Sunday */
  @IsOptional() @IsArray() @IsInt({ each: true }) skipWeekdays?: number[];
}

export class SlotQueryDto {
  @IsDateString() from: string;
  @IsOptional() @IsDateString() to?: string;
}

export class BlockSlotDto {
  @IsString() slotId: string;
}

const day = (s: string) => new Date(`${s.slice(0, 10)}T00:00:00.000Z`);

@Injectable()
export class SlotsService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  async generate(user: AuthUser, serviceId: string, dto: GenerateSlotsDto) {
    const service = await this.prisma.templeService.findUnique({ where: { id: serviceId } });
    if (!service) throw new NotFoundException('Service not found.');
    assertTempleAccess(user, service.templeId, ['TEMPLE_ADMIN', 'TEMPLE_STAFF']);

    const from = day(dto.fromDate);
    const to = day(dto.toDate);
    if (to < from) throw new BadRequestException('End date is before start date.');
    const days = Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1;
    if (days > 120) throw new BadRequestException('Create at most 120 days of slots at a time.');

    const capacity = dto.capacityPerSlot ?? Math.max(1, Math.floor(service.dailyCapacity / dto.times.length));
    const skip = new Set(dto.skipWeekdays ?? []);
    const data: { templeId: string; serviceId: string; date: Date; startTime: string; capacity: number }[] = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(from.getTime() + i * 86_400_000);
      if (skip.has(d.getUTCDay())) continue;
      for (const t of dto.times) data.push({ templeId: service.templeId, serviceId, date: d, startTime: t, capacity });
    }
    // Existing slots (same service, date, time) are left untouched
    const res = await this.prisma.serviceSlot.createMany({ data, skipDuplicates: true });
    await this.audit.log({ actorId: user.id, action: 'SLOTS_GENERATED', entityType: 'TempleService', entityId: serviceId, templeId: service.templeId, after: { ...dto, created: res.count } });
    return { created: res.count, skippedExisting: data.length - res.count };
  }

  /** Public: open slots with seats left, never in the past. */
  async listOpen(serviceId: string, q: SlotQueryDto) {
    const service = await this.prisma.templeService.findFirst({
      where: { id: serviceId, isActive: true, temple: { status: 'APPROVED' } },
    });
    if (!service) throw new NotFoundException('Service not available.');
    const today = day(new Date().toISOString());
    const from = day(q.from) < today ? today : day(q.from);
    const maxTo = new Date(today.getTime() + service.advanceBookingDays * 86_400_000);
    const to = q.to ? (day(q.to) > maxTo ? maxTo : day(q.to)) : new Date(from.getTime() + 30 * 86_400_000);
    const slots = await this.prisma.serviceSlot.findMany({
      where: { serviceId, isBlocked: false, date: { gte: from, lte: to } },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
    return slots
      .filter((s) => s.booked < s.capacity)
      .map((s) => ({ id: s.id, date: s.date.toISOString().slice(0, 10), startTime: s.startTime, seatsLeft: s.capacity - s.booked }));
  }

  async listForManage(user: AuthUser, serviceId: string, q: SlotQueryDto) {
    const service = await this.prisma.templeService.findUnique({ where: { id: serviceId } });
    if (!service) throw new NotFoundException('Service not found.');
    assertTempleAccess(user, service.templeId, ['TEMPLE_ADMIN', 'TEMPLE_STAFF']);
    return this.prisma.serviceSlot.findMany({
      where: { serviceId, date: { gte: day(q.from), lte: q.to ? day(q.to) : new Date(day(q.from).getTime() + 31 * 86_400_000) } },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  async setBlocked(user: AuthUser, slotId: string, isBlocked: boolean) {
    const slot = await this.prisma.serviceSlot.findUnique({ where: { id: slotId } });
    if (!slot) throw new NotFoundException('Slot not found.');
    assertTempleAccess(user, slot.templeId, ['TEMPLE_ADMIN', 'TEMPLE_STAFF']);
    const s = await this.prisma.serviceSlot.update({ where: { id: slotId }, data: { isBlocked } });
    await this.audit.log({ actorId: user.id, action: isBlocked ? 'SLOT_BLOCKED' : 'SLOT_OPENED', entityType: 'ServiceSlot', entityId: slotId, templeId: slot.templeId });
    return s;
  }
}

@ApiTags('slots')
@Controller()
export class SlotsController {
  constructor(private slots: SlotsService) {}

  @Public()
  @Get('services/:id/slots')
  open(@Param('id') id: string, @Query() q: SlotQueryDto) {
    return this.slots.listOpen(id, q);
  }

  @ApiBearerAuth()
  @Get('services/:id/slots/manage')
  manage(@CurrentUser() u: AuthUser, @Param('id') id: string, @Query() q: SlotQueryDto) {
    return this.slots.listForManage(u, id, q);
  }

  @ApiBearerAuth()
  @Post('services/:id/slots/generate')
  generate(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: GenerateSlotsDto) {
    return this.slots.generate(u, id, dto);
  }

  @ApiBearerAuth()
  @Post('slots/block')
  block(@CurrentUser() u: AuthUser, @Body() dto: BlockSlotDto) {
    return this.slots.setBlocked(u, dto.slotId, true);
  }

  @ApiBearerAuth()
  @Post('slots/open')
  openSlot(@CurrentUser() u: AuthUser, @Body() dto: BlockSlotDto) {
    return this.slots.setBlocked(u, dto.slotId, false);
  }
}

@Module({ controllers: [SlotsController], providers: [SlotsService], exports: [SlotsService] })
export class SlotsModule {}
