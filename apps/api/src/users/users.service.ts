import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityKind } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { ATTRIBUTE_KEYS, ProfileDto, UpdateMeDto, UpdateProfileDto } from './dto';

const pick = (obj: Record<string, string> | undefined, keys: string[]) =>
  Object.fromEntries(Object.entries(obj ?? {}).filter(([k]) => keys.includes(k)));

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  async me(userId: string) {
    const u = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { roles: { include: { temple: { select: { id: true, name: true, status: true } } } } },
    });
    const { passwordHash, ...safe } = u;
    return { ...safe, hasPassword: !!passwordHash };
  }

  updateMe(userId: string, dto: UpdateMeDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: dto,
      select: { id: true, fullName: true, countryCode: true, preferredLanguage: true, timeZone: true, address: true, notificationPrefs: true },
    });
  }

  async requestDeletion(userId: string) {
    await this.prisma.user.update({ where: { id: userId }, data: { status: 'DELETION_REQUESTED' } });
    await this.prisma.userSession.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
    await this.audit.log({ actorId: userId, action: 'ACCOUNT_DELETION_REQUESTED', entityType: 'User', entityId: userId });
    return { requested: true };
  }

  // ----- My Devotional Profiles -----

  listProfiles(ownerId: string, kind?: EntityKind) {
    return this.prisma.devotionalProfile.findMany({
      where: { ownerId, archivedAt: null, ...(kind ? { kind } : {}) },
      orderBy: [{ kind: 'asc' }, { createdAt: 'asc' }],
    });
  }

  createProfile(ownerId: string, dto: ProfileDto) {
    const personOnly = dto.kind === 'PERSON';
    return this.prisma.devotionalProfile.create({
      data: {
        ownerId,
        kind: dto.kind,
        displayName: dto.displayName,
        relationship: dto.relationship,
        gender: personOnly ? dto.gender : undefined,
        dateOfBirth: personOnly && dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
        rasi: personOnly ? dto.rasi : undefined,
        nakshatra: personOnly ? dto.nakshatra : undefined,
        gotra: personOnly ? dto.gotra : undefined,
        attributes: pick(dto.attributes, ATTRIBUTE_KEYS[dto.kind]),
      },
    });
  }

  private async own(ownerId: string, id: string) {
    const p = await this.prisma.devotionalProfile.findFirst({ where: { id, ownerId, archivedAt: null } });
    if (!p) throw new NotFoundException('Profile not found.');
    return p;
  }

  async updateProfile(ownerId: string, id: string, dto: UpdateProfileDto) {
    const p = await this.own(ownerId, id);
    return this.prisma.devotionalProfile.update({
      where: { id: p.id },
      data: {
        ...dto,
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
        attributes: dto.attributes ? pick(dto.attributes, ATTRIBUTE_KEYS[p.kind]) : undefined,
      },
    });
  }

  /** Archived, not deleted, so past bookings keep their link. */
  async archiveProfile(ownerId: string, id: string) {
    const p = await this.own(ownerId, id);
    await this.prisma.devotionalProfile.update({ where: { id: p.id }, data: { archivedAt: new Date() } });
    return { archived: true };
  }
}
