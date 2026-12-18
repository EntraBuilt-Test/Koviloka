import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { OtpChannel, OtpPurpose } from '@prisma/client';
import { createHash, randomInt } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { OTP_SENDER, OtpSender } from './otp-sender';

export const hashCode = (destination: string, code: string) =>
  createHash('sha256').update(`${destination}:${code}:${process.env.JWT_ACCESS_SECRET}`).digest('hex');

@Injectable()
export class OtpService {
  constructor(private prisma: PrismaService, @Inject(OTP_SENDER) private sender: OtpSender) {}

  private ttlMs = () => Number(process.env.OTP_TTL_MINUTES ?? 5) * 60_000;
  private maxAttempts = () => Number(process.env.OTP_MAX_ATTEMPTS ?? 5);

  async issue(destination: string, channel: OtpChannel, purpose: OtpPurpose) {
    // Resend cooldown: one code per 30 seconds per destination
    const recent = await this.prisma.otpCode.findFirst({
      where: { destination, purpose, createdAt: { gt: new Date(Date.now() - 30_000) } },
    });
    if (recent) throw new BadRequestException('Please wait 30 seconds before requesting another code.');

    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await this.prisma.otpCode.create({
      data: {
        destination,
        channel,
        purpose,
        codeHash: hashCode(destination, code),
        expiresAt: new Date(Date.now() + this.ttlMs()),
      },
    });
    await this.sender.send(destination, channel, code);
    return { sent: true, expiresInSeconds: this.ttlMs() / 1000 };
  }

  /** Throws if the code is wrong/expired. Consumes it on success. */
  async verify(destination: string, purpose: OtpPurpose, code: string) {
    const otp = await this.prisma.otpCode.findFirst({
      where: { destination, purpose, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (!otp || otp.expiresAt < new Date()) {
      throw new BadRequestException('Code expired. Please request a new one.');
    }
    if (otp.attempts >= this.maxAttempts()) {
      throw new BadRequestException('Too many attempts. Please request a new code.');
    }
    if (otp.codeHash !== hashCode(destination, code)) {
      await this.prisma.otpCode.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } });
      throw new BadRequestException('Incorrect code.');
    }
    await this.prisma.otpCode.update({ where: { id: otp.id }, data: { consumedAt: new Date() } });
  }
}
