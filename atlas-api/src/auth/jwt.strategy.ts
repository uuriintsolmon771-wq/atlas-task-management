import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';
import { AuthUser } from '../common/auth-user';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService, private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false, // expiration шалгана (NFR-01)
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  /** Signature + expiry зөв бол ажиллана. Хэрэглэгчийг DB-ээс дахин уншиж эрхийн өөрчлөлт/устгалтыг тусгана. */
  async validate(payload: { sub: number }): Promise<AuthUser> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, name: true, email: true, role: true },
    });
    if (!user) throw new UnauthorizedException('User no longer exists');
    return user;
  }
}
