import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { OtpService } from './otp.service';
import { ConsoleOtpSender, OTP_SENDER } from './otp-sender';
import { BrevoOtpSender } from './brevo-sender';
@Module({
  imports: [JwtModule.register({ global: true })],
  controllers: [AuthController],
  providers: [
    AuthService,
    OtpService,
    // Swap for a real provider when OTP_PROVIDER is set (see docs/INTEGRATIONS.md)
    { provide: OTP_SENDER, useFactory: () => (process.env.OTP_PROVIDER === 'brevo' ? new BrevoOtpSender() : new ConsoleOtpSender()) },
  ],
  exports: [AuthService],
})
export class AuthModule {}
