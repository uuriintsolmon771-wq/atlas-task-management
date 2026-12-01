import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  /** Бүтэн нэр */
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  /** Давхцахгүй email */
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail()
  @MaxLength(255)
  email: string;

  /** 8-аас доошгүй тэмдэгт */
  @IsString()
  @MinLength(8)
  @MaxLength(72) // bcrypt-ийн хязгаар
  password: string;

  @IsString()
  confirmPassword: string;
}
