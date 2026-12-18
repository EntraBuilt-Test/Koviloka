import { Injectable, Logger } from '@nestjs/common';
import { OtpChannel } from '@prisma/client';

/**
 * Adapter for delivering OTPs. Phase 1 ships the console sender for development.
 * To go live, add a class (e.g. Msg91Sender, TwilioSender, SesEmailSender) that implements
 * OtpSender and select it with OTP_PROVIDER. Credentials needed are listed in docs/INTEGRATIONS.md.
 */
export interface OtpSender {
  send(destination: string, channel: OtpChannel, code: string): Promise<void>;
}

@Injectable()
export class ConsoleOtpSender implements OtpSender {
  private log = new Logger('OTP');
  async send(destination: string, channel: OtpChannel, code: string) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Console OTP sender must not be used in production. Configure OTP_PROVIDER.');
    }
    this.log.warn(`[DEV ONLY] ${channel} OTP for ${destination}: ${code}`);
  }
}

export const OTP_SENDER = Symbol('OTP_SENDER');
