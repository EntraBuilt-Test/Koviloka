import { IsEmail, IsEnum, IsOptional, IsString, Length, Matches, MinLength } from 'class-validator';
import { OtpChannel } from '@prisma/client';

const E164 = /^\+[1-9]\d{6,14}$/;

export class RequestOtpDto {
  /** Phone in international format (+919876543210) or an email address. */
  @IsString()
  destination: string;

  @IsEnum(OtpChannel)
  channel: OtpChannel;
}

export class VerifyOtpDto {
  @IsString()
  destination: string;

  @IsString()
  @Length(6, 6)
  code: string;

  /** Needed only the first time (new account). */
  @IsOptional()
  @IsString()
  @Length(2, 120)
  fullName?: string;

  @IsOptional()
  @IsString()
  @Length(2, 2)
  countryCode?: string;
}

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsString()
  @Length(2, 120)
  fullName: string;

  @IsOptional()
  @Matches(E164, { message: 'Phone must be in international format, e.g. +919876543210' })
  phone?: string;

  @IsOptional()
  @IsString()
  @Length(2, 2)
  countryCode?: string;
}

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}

export class ResetRequestDto {
  @IsEmail()
  email: string;
}

export class ResetConfirmDto {
  @IsEmail()
  email: string;

  @IsString()
  @Length(6, 6)
  code: string;

  @IsString()
  @MinLength(8)
  newPassword: string;
}

export { E164 };
