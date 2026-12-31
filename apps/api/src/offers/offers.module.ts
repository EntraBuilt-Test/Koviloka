import { BadRequestException, Body, Controller, Delete, Get, Module, NotFoundException, Param, Post } from '@nestjs/common';
import { IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { CurrentUser, Public, Roles } from '../common/decorators';
import { assertTempleAccess } from '../common/temple-access';
import { AuthUser } from '../common/types';
import { PrismaService } from '../prisma/prisma.service';
import { todayIST } from './pricing';
import { activeDiscount } from './discount';

class OfferDto {
  @IsIn(['OFFER', 'SHOW', 'FESTIVAL']) type!: string;
  @IsString() @MinLength(3) @MaxLength(120) title!: string;
  @IsOptional() @IsString() @MaxLength(120) temple?: string;
  @IsOptional() @IsString() @MaxLength(60) date?: string;
  @IsOptional() @IsString() @MaxLength(500) details?: string;
}

class TempleOfferDto {
  @IsIn(['OFFER', 'SHOW', 'FESTIVAL']) type!: string;
  @IsString() @MinLength(3) @MaxLength(120) title!: string;
  @IsOptional() @IsString() @MaxLength(60) date?: string;
  @IsOptional() @IsString() @MaxLength(500) details?: string;
  // Only for discounts
  @IsOptional() @IsString() serviceId?: string;
  @IsOptional() @IsInt() @Min(1) @Max(90) percentOff?: number;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) startsOn?: string;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) endsOn?: string;
}

@Controller()
class OffersController {
  constructor(private readonly prisma: PrismaService) {}

  /** Public list. Finished discounts are hidden. */
  @Public() @Get('offers') list() {
    return this.prisma.offer.findMany({
      where: { OR: [{ endsOn: null }, { endsOn: { gte: todayIST() } }] },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  @Public() @Get('services/:serviceId/discount') async discount(@Param('serviceId') serviceId: string) {
    return { percentOff: await activeDiscount(this.prisma, serviceId) };
  }

  // ---------- super admin ----------

  @Roles('SUPER_ADMIN') @Post('admin/offers') create(@Body() data: OfferDto) {
    return this.prisma.offer.create({ data });
  }

  @Roles('SUPER_ADMIN') @Delete('admin/offers/:id') remove(@Param('id') id: string) {
    return this.prisma.offer.delete({ where: { id } });
  }

  // ---------- temple partner (own temple only) ----------

  @Get('temples/:templeId/offers') templeList(@CurrentUser() user: AuthUser, @Param('templeId') templeId: string) {
    assertTempleAccess(user, templeId);
    return this.prisma.offer.findMany({ where: { templeId }, orderBy: { createdAt: 'desc' } });
  }

  @Post('temples/:templeId/offers') async templeCreate(@CurrentUser() user: AuthUser, @Param('templeId') templeId: string, @Body() dto: TempleOfferDto) {
    assertTempleAccess(user, templeId);
    const temple = await this.prisma.temple.findUnique({ where: { id: templeId } });
    if (!temple || temple.status !== 'APPROVED') throw new BadRequestException('Only approved temples can publish.');
    const { type, title, date, details, serviceId, percentOff, startsOn, endsOn } = dto;
    const base = { type, title, date, details, templeId, temple: temple.name, templeSlug: temple.slug };
    if (type !== 'OFFER') return this.prisma.offer.create({ data: base });

    if (!serviceId || !percentOff || !startsOn || !endsOn) throw new BadRequestException('Choose a service, discount, start date and end date.');
    if (endsOn < startsOn || endsOn < todayIST()) throw new BadRequestException('Check the start and end dates.');
    const service = await this.prisma.templeService.findFirst({ where: { id: serviceId, templeId } });
    if (!service) throw new BadRequestException('That service does not belong to this temple.');
    return this.prisma.offer.create({ data: { ...base, serviceId, percentOff, startsOn, endsOn } });
  }

  @Delete('temples/:templeId/offers/:id') async templeRemove(@CurrentUser() user: AuthUser, @Param('templeId') templeId: string, @Param('id') id: string) {
    assertTempleAccess(user, templeId);
    const res = await this.prisma.offer.deleteMany({ where: { id, templeId } });
    if (!res.count) throw new NotFoundException('Entry not found.');
    return { ok: true };
  }
}

@Module({ controllers: [OffersController] })
export class OffersModule {}