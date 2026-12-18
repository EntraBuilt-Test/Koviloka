import { Type } from 'class-transformer';
import {
  ArrayMinSize, IsArray, IsBoolean, IsEnum, IsInt, IsOptional, IsString, Length, Max, Min, ValidateNested,
} from 'class-validator';
import { DarshanLevel, EntityKind, RequirementField } from '@prisma/client';

export class RequirementDto {
  @IsEnum(RequirementField) field: RequirementField;
  @IsString() @Length(2, 80) label: string;
  @IsOptional() @IsBoolean() isRequired?: boolean;
  @IsOptional() @IsArray() @IsEnum(EntityKind, { each: true }) appliesTo?: EntityKind[];
  @IsOptional() @IsString() helpText?: string;
}

export class CreateServiceDto {
  @IsString() categoryId: string;
  @IsOptional() @IsString() deityId?: string;
  @IsString() @Length(2, 160) name: string;
  @IsOptional() @IsString() description?: string;
  @IsArray() @ArrayMinSize(1) @IsEnum(EntityKind, { each: true }) allowedEntityKinds: EntityKind[];
  /** Price in rupees (e.g. 101). Stored as paise. */
  @IsInt() @Min(0) @Max(10_000_000) priceRupees: number;
  @IsOptional() @IsInt() @Min(5) @Max(600) durationMinutes?: number;
  @IsOptional() @IsInt() @Min(1) @Max(10_000) dailyCapacity?: number;
  @IsOptional() @IsInt() @Min(1) @Max(20) maxProfilesPerBooking?: number;
  @IsOptional() @IsInt() @Min(1) @Max(365) advanceBookingDays?: number;
  @IsOptional() @IsInt() @Min(0) @Max(720) cancellationHours?: number;
  @IsOptional() @IsEnum(DarshanLevel) darshanLevel?: DarshanLevel;
  @IsOptional() @IsBoolean() prasadamAvailable?: boolean;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => RequirementDto) requirements?: RequirementDto[];
}

export class UpdateServiceDto {
  @IsOptional() @IsString() categoryId?: string;
  @IsOptional() @IsString() deityId?: string;
  @IsOptional() @IsString() @Length(2, 160) name?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsArray() @IsEnum(EntityKind, { each: true }) allowedEntityKinds?: EntityKind[];
  @IsOptional() @IsInt() @Min(0) @Max(10_000_000) priceRupees?: number;
  @IsOptional() @IsInt() @Min(5) @Max(600) durationMinutes?: number;
  @IsOptional() @IsInt() @Min(1) @Max(10_000) dailyCapacity?: number;
  @IsOptional() @IsInt() @Min(1) @Max(20) maxProfilesPerBooking?: number;
  @IsOptional() @IsInt() @Min(1) @Max(365) advanceBookingDays?: number;
  @IsOptional() @IsInt() @Min(0) @Max(720) cancellationHours?: number;
  @IsOptional() @IsEnum(DarshanLevel) darshanLevel?: DarshanLevel;
  @IsOptional() @IsBoolean() prasadamAvailable?: boolean;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class ReplaceRequirementsDto {
  @IsArray() @ValidateNested({ each: true }) @Type(() => RequirementDto) requirements: RequirementDto[];
}
