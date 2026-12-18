import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { OtpChannel } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { RoleClaim } from '../common/types';
import { OtpService } from './otp.service';
import { E164, LoginDto, RegisterDto, ResetConfirmDto, VerifyOtpDto } from './dto';

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

export interface SessionMeta {
  userAgent?: string;
  ip?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private otp: OtpService,
    private audit: AuditService,
  ) {}

  // ---------- OTP login (phone or email) ----------

  normaliseDestination(destination: string, channel: OtpChannel) {
    const d = destination.trim();
    if (channel === 'EMAIL') {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d)) throw new BadRequestException('Enter a valid email.');
      return d.toLowerCase();
    }
    const phone = d.replace(/[\s-]/g, '');
    if (!E164.test(phone)) {
      throw new BadRequestException('Enter the phone with country code, e.g. +919876543210');
    }
    return phone;
  }

  async requestOtp(destination: string, channel: OtpChannel) {
    const dest = this.normaliseDestination(destination, channel);
    return this.otp.issue(dest, channel, 'LOGIN');
  }

  async verifyOtp(dto: VerifyOtpDto, meta: SessionMeta) {
    const isEmail = dto.destination.includes('@');
    const dest = this.normaliseDestination(dto.destination, isEmail ? 'EMAIL' : 'SMS');
    let user = await this.prisma.user.findFirst({
      where: isEmail ? { email: dest } : { phone: dest },
    });
    // Ask for the name BEFORE consuming the code, so the same code still works on the retry.
    if (!user && !dto.fullName) {
      throw new BadRequestException({ code: 'NAME_REQUIRED', message: 'Welcome! Please tell us your name.' });
    }
    await this.otp.verify(dest, 'LOGIN', dto.code);

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          fullName: dto.fullName as string,
          countryCode: dto.countryCode,
          ...(isEmail ? { email: dest, emailVerifiedAt: new Date() } : { phone: dest, phoneVerifiedAt: new Date() }),
          roles: { create: { role: 'DEVOTEE' } },
        },
      });
    } else {
      await this.prisma.user.update({
        where: { id: user.id },
        data: isEmail ? { emailVerifiedAt: user.emailVerifiedAt ?? new Date() } : { phoneVerifiedAt: user.phoneVerifiedAt ?? new Date() },
      });
    }
    return this.startSession(user.id, meta);
  }

  // ---------- Email + password ----------

  async register(dto: RegisterDto, meta: SessionMeta) {
    const email = dto.email.toLowerCase();
    const exists = await this.prisma.user.findFirst({
      where: { OR: [{ email }, ...(dto.phone ? [{ phone: dto.phone }] : [])] },
    });
    if (exists) throw new ConflictException('An account with this email or phone already exists.');

    const user = await this.prisma.user.create({
      data: {
        email,
        phone: dto.phone,
        countryCode: dto.countryCode,
        fullName: dto.fullName,
        passwordHash: await bcrypt.hash(dto.password, 12),
        roles: { create: { role: 'DEVOTEE' } },
      },
    });
    return this.startSession(user.id, meta);
  }

  async login(dto: LoginDto, meta: SessionMeta) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    const ok = user?.passwordHash && (await bcrypt.compare(dto.password, user.passwordHash));
    if (!user || !ok) {
      await this.audit.log({ action: 'LOGIN_FAILED', entityType: 'User', entityId: user?.id, ipAddress: meta.ip });
      throw new UnauthorizedException('Email or password is incorrect.');
    }
    return this.startSession(user.id, meta);
  }

  async requestPasswordReset(email: string) {
    const e = email.toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email: e } });
    // Same response whether or not the account exists (no account enumeration)
    if (user) await this.otp.issue(e, 'EMAIL', 'RESET_PASSWORD').catch(() => undefined);
    return { sent: true };
  }

  async confirmPasswordReset(dto: ResetConfirmDto) {
    const email = dto.email.toLowerCase();
    await this.otp.verify(email, 'RESET_PASSWORD', dto.code);
    const user = await this.prisma.user.update({
      where: { email },
      data: { passwordHash: await bcrypt.hash(dto.newPassword, 12) },
    });
    await this.logoutAll(user.id); // sign out everywhere after a reset
    await this.audit.log({ actorId: user.id, action: 'PASSWORD_RESET', entityType: 'User', entityId: user.id });
    return { reset: true };
  }

  // ---------- Sessions ----------

  private async claims(userId: string): Promise<RoleClaim[]> {
    const roles = await this.prisma.userRole.findMany({ where: { userId } });
    return roles.map((r) => ({ role: r.role, templeId: r.templeId }));
  }

  async startSession(userId: string, meta: SessionMeta) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (user.status !== 'ACTIVE') throw new ForbiddenException('This account is not active.');

    const refreshToken = randomBytes(48).toString('hex');
    const days = Number(process.env.REFRESH_TTL_DAYS ?? 30);
    await this.prisma.userSession.create({
      data: {
        userId,
        refreshTokenHash: sha256(refreshToken),
        userAgent: meta.userAgent?.slice(0, 255),
        ipAddress: meta.ip,
        expiresAt: new Date(Date.now() + days * 86_400_000),
      },
    });
    const roles = await this.claims(userId);
    const accessToken = await this.jwt.signAsync(
      { sub: userId, roles },
      { secret: process.env.JWT_ACCESS_SECRET, expiresIn: process.env.JWT_ACCESS_TTL ?? '15m' },
    );
    return {
      accessToken,
      refreshToken,
      refreshMaxAgeMs: days * 86_400_000,
      user: { id: user.id, fullName: user.fullName, email: user.email, phone: user.phone, roles },
    };
  }

  /** Rotates the refresh token: old one is revoked, new one issued. */
  async refresh(refreshToken: string | undefined, meta: SessionMeta) {
    if (!refreshToken) throw new UnauthorizedException('Please sign in.');
    const session = await this.prisma.userSession.findUnique({
      where: { refreshTokenHash: sha256(refreshToken) },
    });
    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      // Reuse of a revoked token = possible theft → revoke every session for that user
      if (session?.revokedAt) await this.logoutAll(session.userId);
      throw new UnauthorizedException('Session expired. Please sign in again.');
    }
    await this.prisma.userSession.update({ where: { id: session.id }, data: { revokedAt: new Date() } });
    return this.startSession(session.userId, meta);
  }

  async logout(refreshToken: string | undefined) {
    if (!refreshToken) return { ok: true };
    await this.prisma.userSession.updateMany({
      where: { refreshTokenHash: sha256(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { ok: true };
  }

  async logoutAll(userId: string) {
    await this.prisma.userSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { ok: true };
  }
}
