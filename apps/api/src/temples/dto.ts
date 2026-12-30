import {
  ArrayMaxSize, IsArray, IsBoolean, IsEmail, IsEnum, IsNumber, IsObject, IsOptional, IsString, IsUrl, Length,
} from 'class-validator';
import { FulfilmentMode, RoleName } from '@prisma/client';

export class CreateTempleDto {
  @IsString() @Length(3, 160) name: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() tradition?: string;
  @IsString() addressLine: string;
  @IsString() city: string;
  @IsString() state: string;
  @IsOptional() @IsString() @Length(2, 2) country?: string;
  @IsOptional() @IsString() postalCode?: string;
  @IsOptional() @IsNumber() latitude?: number;
  @IsOptional() @IsNumber() longitude?: number;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsUrl() website?: string;
  @IsOptional() @IsUrl() coverImageUrl?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(10) languages?: string[];
  @IsOptional() @IsString() timeZone?: string;
  /** Who performs & confirms rituals at this temple (Both, per temple). */
  @IsOptional() @IsEnum(FulfilmentMode) fulfilmentMode?: FulfilmentMode;
  @IsOptional() @IsBoolean() allowsPhotography?: boolean;
  @IsOptional() @IsBoolean() allowsVideoRecording?: boolean;
  @IsOptional() @IsBoolean() offersLiveDarshan?: boolean;
  /** Link to the signed authorisation letter / service agreement. Required before approval. */
  @IsOptional() @IsUrl() authorizationDocUrl?: string;
}

export class UpdateTempleDto {
  @IsOptional() @IsString() @Length(3, 160) name?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() tradition?: string;
  @IsOptional() @IsString() addressLine?: string;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsString() state?: string;
  @IsOptional() @IsString() postalCode?: string;
  @IsOptional() @IsNumber() latitude?: number;
  @IsOptional() @IsNumber() longitude?: number;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsUrl() website?: string;
  @IsOptional() @IsArray() languages?: string[];
  @IsOptional() @IsObject() openingHours?: Record<string, string>;
  @IsOptional() @IsUrl() coverImageUrl?: string;
  @IsOptional() @IsArray() galleryUrls?: string[];
  @IsOptional() @IsEnum(FulfilmentMode) fulfilmentMode?: FulfilmentMode;
  @IsOptional() @IsBoolean() allowsPhotography?: boolean;
  @IsOptional() @IsBoolean() allowsVideoRecording?: boolean;
  @IsOptional() @IsBoolean() offersLiveDarshan?: boolean;
  @IsOptional() @IsUrl() authorizationDocUrl?: string;
}

export class AddStaffDto {
  /** Existing Koviloka account – email or phone (+91...). */
  @IsString() identifier: string;
  @IsEnum(RoleName) role: RoleName; // TEMPLE_ADMIN | TEMPLE_STAFF | PRIEST
  @IsOptional() @IsString() priestTitle?: string;
}

export class TempleQueryDto {
  @IsOptional() @IsString() q?: string;
  @IsOptional() @IsString() state?: string;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsString() deity?: string;
  @IsOptional() @IsString() service?: string;
  @IsOptional() @IsString() liveDarshan?: string; // "true"
}
