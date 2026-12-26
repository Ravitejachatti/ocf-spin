import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UnauthorizedException } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/decorators/current-user.decorator';
import { PrismaService } from '../../../prisma/prisma.service';
import { bi } from '../../../common/i18n';
import { normalizeRole } from '../../../common/role-compat';

interface JwtPayload {
  sub: string;
  role: string;
  mobileNumber: string;
}

const USER_CACHE_TTL_MS = 30_000;
const userCache = new Map<string, { isActive: boolean; mustChangePassword: boolean; at: number }>();

export function invalidateJwtUserCache(userId: string) {
  userCache.delete(userId);
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
    });
  }

  // Checked against the DB (cached briefly in memory to avoid an extra DB round-trip on every
  // single request) so deactivation still takes effect quickly without slowing down every click.
  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    const cached = userCache.get(payload.sub);
    let user: { isActive: boolean; mustChangePassword: boolean } | null = null;
    if (cached && Date.now() - cached.at < USER_CACHE_TTL_MS) {
      user = { isActive: cached.isActive, mustChangePassword: cached.mustChangePassword };
    } else {
      user = await this.prisma.user.findUnique({ where: { id: payload.sub }, select: { isActive: true, mustChangePassword: true } });
      if (user) {
        if (userCache.size > 5000) userCache.clear();
        userCache.set(payload.sub, { ...user, at: Date.now() });
      }
    }
    if (!user?.isActive) {
      throw new UnauthorizedException(bi('This account is deactivated', 'ఈ ఖాతా నిష్క్రియం చేయబడింది'));
    }
    // A token issued before the FARMER/CUSTOMER -> MEMBER merge still carries the old role.
    return {
      userId: payload.sub,
      role: normalizeRole(payload.role),
      mobileNumber: payload.mobileNumber,
      mustChangePassword: user.mustChangePassword,
    };
  }
}
