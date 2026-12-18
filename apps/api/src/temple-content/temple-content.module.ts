import {
  BadRequestException, Body, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, Patch, Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  Equals, IsBoolean, IsDateString, IsEnum, IsInt, IsOptional, IsString, IsUrl, Length, Matches, Max, Min,
} from 'class-validator';
import { DarshanSessionStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CurrentUser, Public, Roles } from '../common/decorators';
import { AuthUser } from '../common/types';
import { assertTempleAccess } from '../common/temple-access';

const HTTPS = { protocols: ['https'], require_protocol: true };

class TrackDto {
  @IsString() @Length(2, 120) title: string;
  @IsOptional() @IsString() @Length(0, 120) artist?: string;
  @IsOptional() @IsString() @Length(0, 80) deityName?: string;
  @IsOptional() @IsString() @Length(2, 8) language?: string;
  @IsUrl(HTTPS) audioUrl: string;
  @IsOptional() @IsUrl(HTTPS) coverUrl?: string;
  @IsOptional() @IsInt() @Min(1) @Max(36_000) durationSec?: number;
  /** The temple must confirm it owns or has licensed the recording. */
  @IsBoolean() @Equals(true, { message: 'Please confirm the temple owns the rights to this recording.' }) rightsConfirmed: boolean;
  @IsOptional() @IsBoolean() isPublished?: boolean;
}
class PrasadamDto {
  @IsString() @Length(2, 120) name: string;
  @IsOptional() @IsString() @Length(0, 500) description?: string;
  @IsInt() @Min(0) @Max(10_000_000) priceMinor: number;
  @IsOptional() @IsInt() @Min(0) stock?: number;
  @IsOptional() @IsBoolean() internationalAllowed?: boolean;
  @IsOptional() @IsBoolean() isActive?: boolean;
}
class LiveDto {
  @IsString() @Length(3, 120) title: string;
  @IsDateString() scheduledAt: string;
  @IsOptional() @IsDateString() endsAt?: string;
  /** Public playback link, e.g. the temple's YouTube live URL. Stream keys never go here. */
  @IsOptional() @IsUrl(HTTPS) playbackUrl?: string;
  @IsOptional() @IsBoolean() recordingAllowed?: boolean;
}
class LiveStatusDto { @IsEnum(DarshanSessionStatus) status: DarshanSessionStatus; @IsOptional() @IsUrl(HTTPS) playbackUrl?: string; }
class RequestDto { @IsString() @Length(2, 80) state: string; @IsString() @Length(0, 80) town: string; @IsString() @Length(2, 160) temple: string; }
class PayoutDto {
  @IsOptional() @Matches(/^acc_[A-Za-z0-9]{8,24}$/, { message: 'Razorpay linked account ids look like acc_XXXXXXXXXXXX.' }) razorpayAccountId?: string | null;
  @IsOptional() @IsBoolean() donationsEnabled?: boolean;
}

/** Turns a YouTube watch/live/short link into an embeddable URL; other https links pass through. */
export function embedUrl(url?: string | null) {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    let id: string | null = null;
    if (host === 'youtu.be') id = u.pathname.slice(1);
    else if (host === 'youtube.com') id = u.searchParams.get('v') ?? (u.pathname.match(/^\/(live|shorts|embed)\/([\w-]{6,})/)?.[2] ?? null);
    return id ? `https://www.youtube-nocookie.com/embed/${id}` : url;
  } catch { return null; }
}

@Injectable()
export class TempleContentService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  private async templeBySlug(slug: string) {
    const t = await this.prisma.temple.findUnique({ where: { slug }, select: { id: true, status: true } });
    if (!t || t.status !== 'APPROVED') throw new NotFoundException('Temple not found.');
    return t;
  }

  // ----- music -----
  async publicTracks(slug: string) {
    const t = await this.templeBySlug(slug);
    return this.prisma.track.findMany({
      where: { templeId: t.id, isPublished: true, rightsConfirmed: true }, orderBy: { releasedAt: 'desc' }, take: 100,
      select: { id: true, title: true, artist: true, deityName: true, language: true, audioUrl: true, coverUrl: true, durationSec: true, releasedAt: true },
    });
  }
  manageTracks(user: AuthUser, templeId: string) {
    assertTempleAccess(user, templeId, ['TEMPLE_ADMIN', 'TEMPLE_STAFF']);
    return this.prisma.track.findMany({ where: { templeId }, orderBy: { releasedAt: 'desc' } });
  }
  async addTrack(user: AuthUser, templeId: string, dto: TrackDto) {
    assertTempleAccess(user, templeId);
    const tr = await this.prisma.track.create({ data: { ...dto, templeId } });
    await this.audit.log({ actorId: user.id, action: 'TRACK_ADDED', entityType: 'Track', entityId: tr.id, templeId, after: { title: tr.title, rightsConfirmed: true } });
    return tr;
  }
  async removeTrack(user: AuthUser, id: string) {
    const tr = await this.prisma.track.findUnique({ where: { id } });
    if (!tr) throw new NotFoundException('Track not found.');
    assertTempleAccess(user, tr.templeId);
    await this.prisma.track.delete({ where: { id } });
    await this.audit.log({ actorId: user.id, action: 'TRACK_REMOVED', entityType: 'Track', entityId: id, templeId: tr.templeId });
    return { ok: true };
  }

  // ----- prasadam -----
  async publicPrasadam(slug: string) {
    const t = await this.templeBySlug(slug);
    return this.prisma.prasadamItem.findMany({ where: { templeId: t.id, isActive: true }, orderBy: { priceMinor: 'asc' } });
  }
  managePrasadam(user: AuthUser, templeId: string) {
    assertTempleAccess(user, templeId, ['TEMPLE_ADMIN', 'TEMPLE_STAFF']);
    return this.prisma.prasadamItem.findMany({ where: { templeId }, orderBy: { name: 'asc' } });
  }
  addPrasadam(user: AuthUser, templeId: string, dto: PrasadamDto) {
    assertTempleAccess(user, templeId);
    return this.prisma.prasadamItem.create({ data: { ...dto, templeId } });
  }
  async updatePrasadam(user: AuthUser, id: string, dto: Partial<PrasadamDto>) {
    const p = await this.prisma.prasadamItem.findUnique({ where: { id } });
    if (!p) throw new NotFoundException('Item not found.');
    assertTempleAccess(user, p.templeId);
    return this.prisma.prasadamItem.update({ where: { id }, data: dto });
  }

  // ----- live darshan -----
  async publicLive(slug: string) {
    const t = await this.templeBySlug(slug);
    const since = new Date(Date.now() - 3 * 86_400_000);
    const rows = await this.prisma.darshanSession.findMany({
      where: { templeId: t.id, status: { in: ['SCHEDULED', 'LIVE', 'ENDED'] }, scheduledAt: { gte: since } },
      orderBy: { scheduledAt: 'asc' }, take: 30,
    });
    // stream keys never leave the server; recordings only if the temple allows them
    return rows.map(({ streamKey, playbackUrl, ...r }) => ({
      ...r,
      embedUrl: r.status === 'LIVE' || (r.status === 'ENDED' && r.recordingAllowed) ? embedUrl(playbackUrl) : null,
    }));
  }
  manageLive(user: AuthUser, templeId: string) {
    assertTempleAccess(user, templeId, ['TEMPLE_ADMIN', 'TEMPLE_STAFF']);
    return this.prisma.darshanSession.findMany({ where: { templeId }, orderBy: { scheduledAt: 'desc' }, take: 100 });
  }
  async addLive(user: AuthUser, templeId: string, dto: LiveDto) {
    assertTempleAccess(user, templeId, ['TEMPLE_ADMIN', 'TEMPLE_STAFF']);
    const t = await this.prisma.temple.findUniqueOrThrow({ where: { id: templeId }, select: { offersLiveDarshan: true } });
    if (!t.offersLiveDarshan) throw new BadRequestException('Turn on “Live darshan” for this temple first (temple settings).');
    return this.prisma.darshanSession.create({
      data: { templeId, title: dto.title, scheduledAt: new Date(dto.scheduledAt), endsAt: dto.endsAt ? new Date(dto.endsAt) : null, playbackUrl: dto.playbackUrl, recordingAllowed: !!dto.recordingAllowed },
    });
  }
  async setLiveStatus(user: AuthUser, id: string, dto: LiveStatusDto) {
    const s = await this.prisma.darshanSession.findUnique({ where: { id } });
    if (!s) throw new NotFoundException('Session not found.');
    assertTempleAccess(user, s.templeId, ['TEMPLE_ADMIN', 'TEMPLE_STAFF']);
    return this.prisma.darshanSession.update({ where: { id }, data: { status: dto.status, ...(dto.playbackUrl ? { playbackUrl: dto.playbackUrl } : {}) } });
  }

  // ----- directory requests -----
  async request(dto: RequestDto) {
    const key = { state: dto.state.trim(), town: dto.town.trim(), temple: dto.temple.trim() };
    await this.prisma.templeRequest.upsert({ where: { state_town_temple: key }, create: key, update: { count: { increment: 1 } } });
    return { ok: true };
  }
  topRequests() {
    return this.prisma.templeRequest.findMany({ orderBy: [{ count: 'desc' }, { updatedAt: 'desc' }], take: 200 });
  }

  // ----- payout account (super admin only: bank details are checked by Razorpay KYC) -----
  async setPayout(user: AuthUser, templeId: string, dto: PayoutDto) {
    const before = await this.prisma.temple.findUnique({ where: { id: templeId }, select: { razorpayAccountId: true, donationsEnabled: true } });
    if (!before) throw new NotFoundException('Temple not found.');
    const t = await this.prisma.temple.update({
      where: { id: templeId },
      data: { ...(dto.razorpayAccountId !== undefined ? { razorpayAccountId: dto.razorpayAccountId || null } : {}), ...(dto.donationsEnabled !== undefined ? { donationsEnabled: dto.donationsEnabled } : {}) },
      select: { razorpayAccountId: true, donationsEnabled: true },
    });
    await this.audit.log({ actorId: user.id, action: 'TEMPLE_PAYOUT_UPDATED', entityType: 'Temple', entityId: templeId, templeId, before, after: t });
    return t;
  }
}

@ApiTags('temple content')
@Controller()
export class TempleContentController {
  constructor(private c: TempleContentService) {}

  @Public() @Get('temples/by-slug/:slug/tracks') tracks(@Param('slug') s: string) { return this.c.publicTracks(s); }
  @Public() @Get('temples/by-slug/:slug/prasadam') prasadam(@Param('slug') s: string) { return this.c.publicPrasadam(s); }
  @Public() @Get('temples/by-slug/:slug/live') live(@Param('slug') s: string) { return this.c.publicLive(s); }

  @ApiBearerAuth() @Get('temples/:templeId/tracks') mTracks(@CurrentUser() u: AuthUser, @Param('templeId') id: string) { return this.c.manageTracks(u, id); }
  @ApiBearerAuth() @Post('temples/:templeId/tracks') addTrack(@CurrentUser() u: AuthUser, @Param('templeId') id: string, @Body() d: TrackDto) { return this.c.addTrack(u, id, d); }
  @ApiBearerAuth() @Delete('tracks/:id') delTrack(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.c.removeTrack(u, id); }

  @ApiBearerAuth() @Get('temples/:templeId/prasadam') mPrasadam(@CurrentUser() u: AuthUser, @Param('templeId') id: string) { return this.c.managePrasadam(u, id); }
  @ApiBearerAuth() @Post('temples/:templeId/prasadam') addPrasadam(@CurrentUser() u: AuthUser, @Param('templeId') id: string, @Body() d: PrasadamDto) { return this.c.addPrasadam(u, id, d); }
  @ApiBearerAuth() @Patch('prasadam/:id') updPrasadam(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: PrasadamDto) { return this.c.updatePrasadam(u, id, d); }

  @ApiBearerAuth() @Get('temples/:templeId/live') mLive(@CurrentUser() u: AuthUser, @Param('templeId') id: string) { return this.c.manageLive(u, id); }
  @ApiBearerAuth() @Post('temples/:templeId/live') addLive(@CurrentUser() u: AuthUser, @Param('templeId') id: string, @Body() d: LiveDto) { return this.c.addLive(u, id, d); }
  @ApiBearerAuth() @Patch('live/:id') liveStatus(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() d: LiveStatusDto) { return this.c.setLiveStatus(u, id, d); }

  @Public() @Post('directory/requests') @HttpCode(200) request(@Body() d: RequestDto) { return this.c.request(d); }
  @Roles('SUPER_ADMIN', 'OPS_STAFF') @ApiBearerAuth() @Get('admin/directory-requests') requests() { return this.c.topRequests(); }

  @Roles('SUPER_ADMIN') @ApiBearerAuth() @Patch('admin/temples/:templeId/payout') payout(@CurrentUser() u: AuthUser, @Param('templeId') id: string, @Body() d: PayoutDto) { return this.c.setPayout(u, id, d); }
}

@Module({ controllers: [TempleContentController], providers: [TempleContentService] })
export class TempleContentModule {}
