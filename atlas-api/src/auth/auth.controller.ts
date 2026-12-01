import { Body, Controller, Get, HttpCode, Patch, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { Public } from './public.decorator';
import { CurrentUser } from './current-user.decorator';
import { AuthUser } from '../common/auth-user';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('register')
  @ApiOperation({ summary: 'Бүртгүүлэх (анхны эрх USER)' })
  @ApiCreatedResponse({ description: 'Шинэ хэрэглэгч (password_hash-гүй)' })
  @ApiBadRequestResponse({ description: 'Validation алдаа / нууц үг таарахгүй' })
  @ApiConflictResponse({ description: 'Email давхцсан' })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } }) // login rate limiting: минутэд 5 оролдлого
  @HttpCode(200)
  @Post('login')
  @ApiOperation({ summary: 'Нэвтрэх, JWT access token авах' })
  @ApiOkResponse({ description: '{ accessToken, user }' })
  @ApiUnauthorizedResponse({ description: 'Email эсвэл нууц үг буруу' })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'Өөрийн мэдээлэл' })
  @ApiUnauthorizedResponse({ description: 'Token байхгүй / хүчингүй' })
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }
  @Patch('me')
  @ApiOperation({ summary: 'Өөрийн нэрийг өөрчлөх' })
  @ApiBadRequestResponse({ description: 'Validation алдаа' })
  updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.auth.updateProfile(user.id, dto);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(200)
  @Patch('password')
  @ApiOperation({ summary: 'Нууц үг солих (одоогийн нууц үг шаардана)' })
  @ApiBadRequestResponse({ description: 'Одоогийн нууц үг буруу / шинэ нууц үг таарахгүй / 8-аас богино' })
  changePassword(@CurrentUser() user: AuthUser, @Body() dto: ChangePasswordDto) {
    return this.auth.changePassword(user.id, dto);
  }
}
