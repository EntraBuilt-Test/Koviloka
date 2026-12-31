import { BadRequestException, Logger, ServiceUnavailableException } from '@nestjs/common';
import { OtpChannel } from '@prisma/client';
import { OtpSender } from './otp-sender';

/** Emails login codes through Brevo. Needs BREVO_API_KEY and OTP_FROM_EMAIL (a verified sender). */
export class BrevoOtpSender implements OtpSender {
  private log = new Logger('Brevo');

  async send(destination: string, channel: OtpChannel, code: string) {
    if (channel !== 'EMAIL') throw new BadRequestException('Please use your email address. SMS codes are not available yet.');
    const key = process.env.BREVO_API_KEY;
    const from = process.env.OTP_FROM_EMAIL;
    if (!key || !from) {
      this.log.error('BREVO_API_KEY or OTP_FROM_EMAIL is missing.');
      throw new ServiceUnavailableException('Email codes are not set up yet.');
    }
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': key, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { email: from, name: 'Koviloka' },
        to: [{ email: destination }],
        subject: 'Your Koviloka sign-in code',
        textContent: `Your Koviloka code is ${code}. It expires in ${process.env.OTP_TTL_MINUTES ?? 5} minutes. Do not share it.`,
      }),
    });
    if (!res.ok) {
      this.log.error(`Brevo refused the email (${res.status}): ${await res.text()}`);
      throw new ServiceUnavailableException('We could not send the code. Please try again.');
    }
  }
}