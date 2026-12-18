import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { assertTempleAccess } from '../common/temple-access';
import { AuthUser } from '../common/types';
import { CreateServiceDto, RequirementDto, UpdateServiceDto } from './dto';

const INCLUDE = {
  category: true,
  deity: { select: { id: true, name: true, localName: true } },
  requirements: { orderBy: { sortOrder: 'asc' as const } },
};

@Injectable()
export class ServicesService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  categories() {
    return this.prisma.serviceCategory.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  async listPublic(templeId: string) {
    const t = await this.prisma.temple.findFirst({ where: { id: templeId, status: 'APPROVED' } });
    if (!t) throw new NotFoundException('Temple not found.');
    return this.prisma.templeService.findMany({ where: { templeId, isActive: true }, include: INCLUDE, orderBy: { name: 'asc' } });
  }

  listForManage(user: AuthUser, templeId: string) {
    assertTempleAccess(user, templeId, ['TEMPLE_ADMIN', 'TEMPLE_STAFF']);
    return this.prisma.templeService.findMany({ where: { templeId }, include: INCLUDE, orderBy: { createdAt: 'desc' } });
  }

  private async checkDeity(templeId: string, deityId?: string) {
    if (!deityId) return;
    const d = await this.prisma.deity.findFirst({ where: { id: deityId, templeId } });
    if (!d) throw new BadRequestException('That deity does not belong to this temple.');
  }

  private reqRows(reqs: RequirementDto[] = []) {
    return reqs.map((r, i) => ({
      field: r.field,
      label: r.label,
      isRequired: r.isRequired ?? true,
      appliesTo: r.appliesTo ?? ['PERSON' as const],
      helpText: r.helpText,
      sortOrder: i,
    }));
  }

  async create(user: AuthUser, templeId: string, dto: CreateServiceDto) {
    assertTempleAccess(user, templeId);
    await this.checkDeity(templeId, dto.deityId);
    const temple = await this.prisma.temple.findUniqueOrThrow({ where: { id: templeId } });
    if (dto.darshanLevel === 'LIVE' && !temple.offersLiveDarshan) {
      throw new BadRequestException('Enable live darshan for the temple before offering it on a service.');
    }
    if (dto.darshanLevel === 'RECORDED' && !temple.allowsPhotography && !temple.allowsVideoRecording) {
      throw new BadRequestException('This temple does not permit photos or video, so recorded darshan cannot be offered.');
    }
    const { requirements, priceRupees, ...rest } = dto;
    const s = await this.prisma.templeService.create({
      data: { ...rest, templeId, priceMinor: priceRupees * 100, requirements: { create: this.reqRows(requirements) } },
      include: INCLUDE,
    });
    await this.audit.log({ actorId: user.id, action: 'SERVICE_CREATED', entityType: 'TempleService', entityId: s.id, templeId, after: dto });
    return s;
  }

  private async scoped(user: AuthUser, id: string) {
    const s = await this.prisma.templeService.findUnique({ where: { id } });
    if (!s) throw new NotFoundException('Service not found.');
    assertTempleAccess(user, s.templeId);
    return s;
  }

  async update(user: AuthUser, id: string, dto: UpdateServiceDto) {
    const before = await this.scoped(user, id);
    await this.checkDeity(before.templeId, dto.deityId);
    const { priceRupees, ...rest } = dto;
    const s = await this.prisma.templeService.update({
      where: { id },
      data: { ...rest, ...(priceRupees !== undefined ? { priceMinor: priceRupees * 100 } : {}) },
      include: INCLUDE,
    });
    await this.audit.log({ actorId: user.id, action: 'SERVICE_UPDATED', entityType: 'TempleService', entityId: id, templeId: before.templeId, before, after: dto });
    return s;
  }

  async replaceRequirements(user: AuthUser, id: string, reqs: RequirementDto[]) {
    const s = await this.scoped(user, id);
    await this.prisma.$transaction([
      this.prisma.serviceRequirement.deleteMany({ where: { serviceId: id } }),
      this.prisma.serviceRequirement.createMany({ data: this.reqRows(reqs).map((r) => ({ ...r, serviceId: id })) }),
    ]);
    await this.audit.log({ actorId: user.id, action: 'SERVICE_REQUIREMENTS_SET', entityType: 'TempleService', entityId: id, templeId: s.templeId, after: reqs });
    return this.prisma.templeService.findUnique({ where: { id }, include: INCLUDE });
  }
}
