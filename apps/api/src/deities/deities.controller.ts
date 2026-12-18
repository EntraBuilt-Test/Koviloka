import { Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, IsUrl, Length } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CurrentUser, Public } from '../common/decorators';
import { assertTempleAccess } from '../common/temple-access';
import { AuthUser } from '../common/types';

export class DeityDto {
  @IsString() @Length(2, 120) name: string;
  /** Temple-approved Tamil/Sanskrit name – never auto-translated. */
  @IsOptional() @IsString() localName?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsUrl() imageUrl?: string;
  @IsOptional() @IsBoolean() isMain?: boolean;
  @IsOptional() @IsInt() sortOrder?: number;
}

export class UpdateDeityDto {
  @IsOptional() @IsString() @Length(2, 120) name?: string;
  @IsOptional() @IsString() localName?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsUrl() imageUrl?: string;
  @IsOptional() @IsBoolean() isMain?: boolean;
  @IsOptional() @IsInt() sortOrder?: number;
}

@Injectable()
export class DeitiesService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  async listPublic(templeId: string) {
    const t = await this.prisma.temple.findFirst({ where: { id: templeId, status: 'APPROVED' } });
    if (!t) throw new NotFoundException('Temple not found.');
    return this.prisma.deity.findMany({ where: { templeId }, orderBy: [{ isMain: 'desc' }, { sortOrder: 'asc' }] });
  }

  async create(user: AuthUser, templeId: string, dto: DeityDto) {
    assertTempleAccess(user, templeId);
    const d = await this.prisma.deity.create({ data: { ...dto, templeId } });
    await this.audit.log({ actorId: user.id, action: 'DEITY_CREATED', entityType: 'Deity', entityId: d.id, templeId, after: dto });
    return d;
  }

  private async scoped(user: AuthUser, templeId: string, id: string) {
    assertTempleAccess(user, templeId);
    const d = await this.prisma.deity.findFirst({ where: { id, templeId } });
    if (!d) throw new NotFoundException('Deity not found.');
    return d;
  }

  async update(user: AuthUser, templeId: string, id: string, dto: UpdateDeityDto) {
    await this.scoped(user, templeId, id);
    const d = await this.prisma.deity.update({ where: { id }, data: dto });
    await this.audit.log({ actorId: user.id, action: 'DEITY_UPDATED', entityType: 'Deity', entityId: id, templeId, after: dto });
    return d;
  }

  async remove(user: AuthUser, templeId: string, id: string) {
    await this.scoped(user, templeId, id);
    await this.prisma.deity.delete({ where: { id } }); // services keep working: deityId is set null
    await this.audit.log({ actorId: user.id, action: 'DEITY_DELETED', entityType: 'Deity', entityId: id, templeId });
    return { deleted: true };
  }
}

@ApiTags('deities')
@Controller('temples/:templeId/deities')
export class DeitiesController {
  constructor(private deities: DeitiesService) {}

  @Public()
  @Get()
  list(@Param('templeId') templeId: string) {
    return this.deities.listPublic(templeId);
  }

  @ApiBearerAuth()
  @Post()
  create(@CurrentUser() u: AuthUser, @Param('templeId') templeId: string, @Body() dto: DeityDto) {
    return this.deities.create(u, templeId, dto);
  }

  @ApiBearerAuth()
  @Patch(':id')
  update(@CurrentUser() u: AuthUser, @Param('templeId') templeId: string, @Param('id') id: string, @Body() dto: UpdateDeityDto) {
    return this.deities.update(u, templeId, id, dto);
  }

  @ApiBearerAuth()
  @Delete(':id')
  remove(@CurrentUser() u: AuthUser, @Param('templeId') templeId: string, @Param('id') id: string) {
    return this.deities.remove(u, templeId, id);
  }
}

@Module({ controllers: [DeitiesController], providers: [DeitiesService] })
export class DeitiesModule {}
