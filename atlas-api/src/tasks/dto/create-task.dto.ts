import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Priority } from '@prisma/client';

export class CreateTaskDto {
  /** Нэр (заавал) */
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  /** Default MEDIUM */
  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  /** ISO 8601, жишээ: 2026-12-31T17:00:00.000Z */
  @IsOptional()
  @IsDateString()
  dueDate?: string | null;

  /** Хариуцагчийн user id (DB-д бүртгэлтэй байх ёстой) */
  @IsOptional()
  @IsInt()
  assignedTo?: number | null;
}
