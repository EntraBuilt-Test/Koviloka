import {
  BadRequestException, Body, Controller, Get, Injectable, Module, NotFoundException, Param, Post, Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, Length } from 'class-validator';
import { FulfilmentMode, TempleStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CurrentUser, Roles } from '../common/decorators';
import { AuthUser } from '../common/types';

export enum ReviewDecision {
  APPROVE = 'APPROVE',
  REJECT = 'REJECT',
  SUSPEND = 'SUSPEND',
}

export class ReviewTempleDto {
  @IsEnum(ReviewDecision) decision: ReviewDecision;
  @IsOptional() @IsString() @Length(3, 500) reason?: string;
  @IsOptional() @IsEnum(FulfilmentMode) fulfilmentMode?: FulfilmentMode;
}

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  async stats() {
    const [devotees, temples, verified, pending, activeServices] = await Promise.all([
      this.prisma.userRole.count({ where: { role: 'DEVOTEE' } }),
      this.prisma.temple.count(),
      this.prisma.temple.count({ where: { status: 'APPROVED' } }),
      this.prisma.temple.count({ where: { status: 'PENDING_REVIEW' } }),
      this.prisma.templeService.count({ where: { isActive: true, temple: { status: 'APPROVED' } } }),
    ]);
    return { devotees, temples, verifiedTemples: verified, pendingTemples: pending, activeServices };
  }

  temples(status?: TempleStatus) {
    return this.prisma.temple.findMany({
      where: status && Object.values(TempleStatus).includes(status) ? { status } : {},
      include: {
        members: { where: { role: 'TEMPLE_ADMIN' }, include: { user: { select: { fullName: true, email: true, phone: true } } } },
        _count: { select: { services: true, deities: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async review(admin: AuthUser, id: string, dto: ReviewTempleDto) {
    const t = await this.prisma.temple.findUnique({ where: { id } });
    if (!t) throw new NotFoundException('Temple not found.');
    if (dto.decision === 'APPROVE' && !t.authorizationDocUrl) {
      throw new BadRequestException('Upload the temple’s signed authorisation / service agreement before approval.');
    }
    if (dto.decision !== 'APPROVE' && !dto.reason) throw new BadRequestException('Please give a reason.');

    const status: TempleStatus =
      dto.decision === 'APPROVE' ? 'APPROVED' : dto.decision === 'REJECT' ? 'REJECTED' : 'SUSPENDED';
    const updated = await this.prisma.temple.update({
      where: { id },
      data: {
        status,
        statusReason: dto.reason ?? null,
        verifiedAt: status === 'APPROVED' ? new Date() : t.verifiedAt,
        ...(dto.fulfilmentMode ? { fulfilmentMode: dto.fulfilmentMode } : {}),
      },
    });
    await this.audit.log({
      actorId: admin.id, action: `TEMPLE_${status}`, entityType: 'Temple', entityId: id, templeId: id,
      before: { status: t.status }, after: { status, reason: dto.reason },
    });
    return updated;
  }

  auditLogs(templeId?: string) {
    return this.prisma.auditLog.findMany({
      where: templeId ? { templeId } : {},
      include: { actor: { select: { fullName: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }
}

@ApiTags('admin')
@ApiBearerAuth()
@Roles('SUPER_ADMIN')
@Controller('admin')
export class AdminController {
  constructor(private admin: AdminService) {}

  @Get('stats')
  stats() {
    return this.admin.stats();
  }

  @Get('temples')
  temples(@Query('status') status?: TempleStatus) {
    return this.admin.temples(status);
  }

  @Post('temples/:id/review')
  review(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: ReviewTempleDto) {
    return this.admin.review(u, id, dto);
  }

  @Get('audit-logs')
  audit(@Query('templeId') templeId?: string) {
    return this.admin.auditLogs(templeId);
  }
}

@Module({ controllers: [AdminController], providers: [AdminService] })
export class AdminModule {}
