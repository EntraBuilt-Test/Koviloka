import { Body, Controller, HttpCode, Post, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { CurrentUser, Public } from '../common/decorators';
import { AuthUser } from '../common/types';
import { AuthService } from './auth.service';
import { LoginDto, RegisterDto, RequestOtpDto, ResetConfirmDto, ResetRequestDto, VerifyOtpDto } from './dto';

const COOKIE = 'kvl_rt';

/**
 * In production the website (Vercel) and API (another host) are on different domains,
 * so the refresh cookie must be SameSite=None + Secure or the browser won't send it.
 * Override with COOKIE_SAMESITE=lax when both share one domain (e.g. koviloka.in + api.koviloka.in).
 */
function cookieOpts() {
  const prod = process.env.NODE_ENV === 'production';
  const sameSite = (process.env.COOKIE_SAMESITE ?? (prod ? 'none' : 'lax')) as 'lax' | 'none' | 'strict';
  return { httpOnly: true, secure: prod || sameSite === 'none', sameSite, path: '/api/auth' };
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  private meta(req: Request) {
    return { userAgent: req.headers['user-agent'], ip: req.ip };
  }

  /** Puts the refresh token in an httpOnly cookie; only the short-lived access token goes to JS. */
  private respond(res: Response, s: Awaited<ReturnType<AuthService['startSession']>>) {
    res.cookie(COOKIE, s.refreshToken, { ...cookieOpts(), maxAge: s.refreshMaxAgeMs });
    return { accessToken: s.accessToken, user: s.user };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('otp/request')
  @HttpCode(200)
  requestOtp(@Body() dto: RequestOtpDto) {
    return this.auth.requestOtp(dto.destination, dto.channel);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('otp/verify')
  @HttpCode(200)
  async verifyOtp(@Body() dto: VerifyOtpDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.respond(res, await this.auth.verifyOtp(dto, this.meta(req)));
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  async register(@Body() dto: RegisterDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.respond(res, await this.auth.register(dto, this.meta(req)));
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.respond(res, await this.auth.login(dto, this.meta(req)));
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.respond(res, await this.auth.refresh(req.cookies?.[COOKIE], this.meta(req)));
  }

  @Public()
  @Post('logout')
  @HttpCode(200)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.cookies?.[COOKIE]);
    res.clearCookie(COOKIE, cookieOpts());
    return { ok: true };
  }

  @Post('logout-all')
  @HttpCode(200)
  async logoutAll(@CurrentUser() user: AuthUser, @Res({ passthrough: true }) res: Response) {
    res.clearCookie(COOKIE, cookieOpts());
    return this.auth.logoutAll(user.id);
  }

  @Public()
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @Post('password/reset/request')
  @HttpCode(200)
  resetRequest(@Body() dto: ResetRequestDto) {
    return this.auth.requestPasswordReset(dto.email);
  }

  @Public()
  @Post('password/reset/confirm')
  @HttpCode(200)
  resetConfirm(@Body() dto: ResetConfirmDto) {
    return this.auth.confirmPasswordReset(dto);
  }
}
