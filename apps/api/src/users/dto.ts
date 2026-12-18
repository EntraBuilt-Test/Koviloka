import { IsDateString, IsEnum, IsObject, IsOptional, IsString, Length } from 'class-validator';
import { EntityKind } from '@prisma/client';

export class UpdateMeDto {
  @IsOptional() @IsString() @Length(2, 120) fullName?: string;
  @IsOptional() @IsString() @Length(2, 2) countryCode?: string;
  @IsOptional() @IsString() preferredLanguage?: string;
  @IsOptional() @IsString() timeZone?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsObject() notificationPrefs?: Record<string, boolean>;
}

export class ProfileDto {
  @IsEnum(EntityKind) kind: EntityKind;
  @IsString() @Length(1, 160) displayName: string;
  @IsOptional() @IsString() relationship?: string;
  @IsOptional() @IsString() gender?: string;
  @IsOptional() @IsDateString() dateOfBirth?: string;
  @IsOptional() @IsString() rasi?: string;
  @IsOptional() @IsString() nakshatra?: string;
  @IsOptional() @IsString() gotra?: string;
  /** Kind-specific details, e.g. {"animalType":"Dog"} or {"registrationNo":"TN01AB1234"} */
  @IsOptional() @IsObject() attributes?: Record<string, string>;
}

export class UpdateProfileDto {
  @IsOptional() @IsString() @Length(1, 160) displayName?: string;
  @IsOptional() @IsString() relationship?: string;
  @IsOptional() @IsString() gender?: string;
  @IsOptional() @IsDateString() dateOfBirth?: string;
  @IsOptional() @IsString() rasi?: string;
  @IsOptional() @IsString() nakshatra?: string;
  @IsOptional() @IsString() gotra?: string;
  @IsOptional() @IsObject() attributes?: Record<string, string>;
}

/** Allowed keys inside `attributes` per kind – anything else is dropped. */
export const ATTRIBUTE_KEYS: Record<EntityKind, string[]> = {
  PERSON: [],
  PET: ['animalType', 'description', 'intention'],
  VEHICLE: ['vehicleType', 'registrationNo', 'purchaseDate', 'ownerName'],
  PROPERTY: ['propertyType', 'location', 'ownerName', 'purpose'],
  BUSINESS: ['category', 'ownerName', 'location', 'occasion'],
  OTHER: ['description'],
};
