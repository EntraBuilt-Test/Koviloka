import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsEnum, IsObject, IsOptional, IsString, Length, ValidateNested,
} from 'class-validator';
import { BookingStatus, EntityKind } from '@prisma/client';

export class BookingItemDto {
  /** A saved devotional profile, or leave empty and type the details */
  @IsOptional() @IsString() profileId?: string;
  @IsOptional() @IsEnum(EntityKind) kind?: EntityKind;
  /** Keyed by requirement field, e.g. {"FULL_NAME":"Lakshmi","NAKSHATRA":"Rohini"} */
  @IsOptional() @IsObject() details?: Record<string, string>;
}

export class CreateBookingDto {
  @IsString() serviceId: string;
  @IsString() slotId: string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(20) @ValidateNested({ each: true }) @Type(() => BookingItemDto) items: BookingItemDto[];
  @IsOptional() @IsString() @Length(0, 500) specialNotes?: string;
  @IsOptional() @IsString() @Length(3, 3) displayCurrency?: string;
  /** Same key = same booking, so a double-tap or a retry never books twice */
  @IsOptional() @IsString() @Length(8, 80) idempotencyKey?: string;
}

export class CancelDto {
  @IsOptional() @IsString() @Length(0, 300) reason?: string;
}

export class RejectDto {
  @IsString() @Length(3, 300) reason: string;
}

export class TempleBookingsQuery {
  @IsOptional() @IsString() date?: string;
  @IsOptional() @IsEnum(BookingStatus) status?: BookingStatus;
}
