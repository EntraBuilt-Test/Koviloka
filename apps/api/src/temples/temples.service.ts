import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, RoleName } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { assertTempleAccess, canAccessTemple } from '../common/temple-access';
import { AuthUser } from '../common/types';
import { AddStaffDto, CreateTempleDto, TempleQueryDto, UpdateTempleDto } from './dto';

export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').slice(0, 80);

const PUBLIC_SELECT = {
  id: true, slug: true, name: true, description: true, tradition: true, addressLine: true,
  city: true, state: true, country: true, postalCode: true, latitude: true, longitude: true,
  phone: true, email: true, website: true, languages: true, openingHours: true,
  coverImageUrl: true, galleryUrls: true, timeZone: true, verifiedAt: true,
  allowsPhotography: true, allowsVideoRecording: true, offersLiveDarshan: true,
} satisfies Prisma.TempleSelect;

@Injectable()
export class TemplesService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  /** Public directory: only approved, verified partner temples. */
  list(q: TempleQueryDto) {
    const where: Prisma.TempleWhereInput = {
      status: 'APPROVED',
      ...(q.state ? { state: { equals: q.state, mode: 'insensitive' } } : {}),
      ...(q.city ? { city: { equals: q.city, mode: 'insensitive' } } : {}),
      ...(q.liveDarshan === 'true' ? { offersLiveDarshan: true } : {}),
      ...(q.deity ? { deities: { some: { name: { contains: q.deity, mode: 'insensitive' } } } } : {}),
      ...(q.service
        ? {
            services: {
              some: {
                isActive: true,
                AND: q.service
                  .trim()
                  .split(/\s+/)
                  .filter(Boolean)
                  .map((word) => ({ name: { contains: word, mode: 'insensitive' } })),
              },
            },
          }
        : {}),
      ...(q.q
        ? {
            OR: [
              { name: { contains: q.q, mode: 'insensitive' } },
              { city: { contains: q.q, mode: 'insensitive' } },
              { deities: { some: { name: { contains: q.q, mode: 'insensitive' } } } },
            ],
          }
        : {}),
    };
    return this.prisma.temple.findMany({
      where,
      select: {
        ...PUBLIC_SELECT,
        deities: { where: { isMain: true }, select: { name: true, localName: true } },
        _count: { select: { services: { where: { isActive: true } } } },
      },
      orderBy: { name: 'asc' },
      take: 100,
    });
  }

  async getBySlug(slug: string, user?: AuthUser) {
    const t = await this.prisma.temple.findUnique({
      where: { slug },
      include: {
        deities: { orderBy: [{ isMain: 'desc' }, { sortOrder: 'asc' }] },
        services: {
          where: { isActive: true },
          include: { category: true, requirements: { orderBy: { sortOrder: 'asc' } } },
          orderBy: { name: 'asc' },
        },
      },
    });
    if (!t) throw new NotFoundException('Temple not found.');
    const privileged = user && canAccessTemple(user, t.id, ['TEMPLE_ADMIN', 'TEMPLE_STAFF']);
    if (t.status !== 'APPROVED' && !privileged) throw new NotFoundException('Temple not found.');
    if (privileged) return t;
    // Public view: strip internal fields
    const { authorizationDocUrl, statusReason, razorpayAccountId, ...pub } = t;
    return pub;
  }

  /** Any signed-in user may apply to list a temple; it stays hidden until a super admin approves it. */
  async create(user: AuthUser, dto: CreateTempleDto) {
    let slug = slugify(`${dto.name}-${dto.city}`);
    if (await this.prisma.temple.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;

    const temple = await this.prisma.$transaction(async (tx) => {
      const t = await tx.temple.create({ data: { ...dto, slug, status: 'PENDING_REVIEW' } });
      await tx.userRole.create({ data: { userId: user.id, role: 'TEMPLE_ADMIN', templeId: t.id } });
      await this.audit.log(
        { actorId: user.id, action: 'TEMPLE_REGISTERED', entityType: 'Temple', entityId: t.id, templeId: t.id, after: dto },
        tx,
      );
      return t;
    });
    // The client must call /auth/refresh to receive the new TEMPLE_ADMIN claim in its token.
    return { temple, refreshTokenRequired: true };
  }

  mine(user: AuthUser) {
    const ids = user.roles.filter((r) => r.templeId).map((r) => r.templeId as string);
    return this.prisma.temple.findMany({
      where: { id: { in: ids } },
      select: { id: true, slug: true, name: true, city: true, state: true, status: true, statusReason: true, fulfilmentMode: true, coverImageUrl: true },
    });
  }

  async update(user: AuthUser, id: string, dto: UpdateTempleDto) {
    assertTempleAccess(user, id);
    const before = await this.prisma.temple.findUnique({ where: { id } });
    if (!before) throw new NotFoundException('Temple not found.');
    const after = await this.prisma.temple.update({ where: { id }, data: dto });
    await this.audit.log({ actorId: user.id, action: 'TEMPLE_UPDATED', entityType: 'Temple', entityId: id, templeId: id, before, after: dto });
    return after;
  }

  // ----- Staff & priests -----

  async listStaff(user: AuthUser, templeId: string) {
    assertTempleAccess(user, templeId);
    return this.prisma.userRole.findMany({
      where: { templeId },
      include: { user: { select: { id: true, fullName: true, email: true, phone: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  async addStaff(user: AuthUser, templeId: string, dto: AddStaffDto) {
    assertTempleAccess(user, templeId);
    const allowed: RoleName[] = ['TEMPLE_ADMIN', 'TEMPLE_STAFF', 'PRIEST'];
    if (!allowed.includes(dto.role)) throw new BadRequestException('Role must be TEMPLE_ADMIN, TEMPLE_STAFF or PRIEST.');

    const id = dto.identifier.trim();
    const member = await this.prisma.user.findFirst({
      where: id.includes('@') ? { email: id.toLowerCase() } : { phone: id.replace(/[\s-]/g, '') },
    });
    if (!member) throw new NotFoundException('No Koviloka account found. Ask them to sign up first.');

    const exists = await this.prisma.userRole.findFirst({ where: { userId: member.id, role: dto.role, templeId } });
    if (exists) throw new ConflictException('This person already has that role.');

    const role = await this.prisma.$transaction(async (tx) => {
      const r = await tx.userRole.create({ data: { userId: member.id, role: dto.role, templeId } });
      if (dto.role === 'PRIEST') {
        await tx.priestProfile.upsert({
          where: { userId: member.id },
          create: { userId: member.id, templeId, title: dto.priestTitle },
          update: { templeId, title: dto.priestTitle, isActive: true },
        });
      }
      await this.audit.log(
        { actorId: user.id, action: 'ROLE_GRANTED', entityType: 'UserRole', entityId: r.id, templeId, after: { userId: member.id, role: dto.role } },
        tx,
      );
      return r;
    });
    return role;
  }

  async removeStaff(user: AuthUser, templeId: string, roleId: string) {
    assertTempleAccess(user, templeId);
    const role = await this.prisma.userRole.findFirst({ where: { id: roleId, templeId } });
    if (!role) throw new NotFoundException('Role not found.');
    if (role.userId === user.id && role.role === 'TEMPLE_ADMIN') {
      const admins = await this.prisma.userRole.count({ where: { templeId, role: 'TEMPLE_ADMIN' } });
      if (admins <= 1) throw new BadRequestException('A temple must keep at least one administrator.');
    }
    await this.prisma.userRole.delete({ where: { id: roleId } });
    await this.audit.log({ actorId: user.id, action: 'ROLE_REVOKED', entityType: 'UserRole', entityId: roleId, templeId, before: role });
    return { removed: true };
  }
}