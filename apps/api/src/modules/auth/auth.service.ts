import { createHash, randomBytes, randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { AuthenticatedUserProfile } from '@shahnati/shared';
import * as argon2 from 'argon2';
import type { EnvConfig } from '../../config/env.validation';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import { BusinessType, type ChangePasswordDto, type LoginDto, type RegisterDto } from './dto/auth.dto';
import type { JwtAccessPayload } from './strategies/jwt.strategy';
import { TurnstileService } from './turnstile.service';

export interface AuthTokenBundle {
  accessToken: string;
  refreshToken: string;
  user: AuthenticatedUserProfile;
}

const REFRESH_GRACE_WINDOW_MS = 10_000;
const PASSWORD_RESET_TTL_MS = 15 * 60 * 1000;

interface ResetTokenRecord {
  userId: string;
  expiresAt: number;
  used: boolean;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly resetTokens = new Map<string, ResetTokenRecord>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<EnvConfig, true>,
    private readonly auditService: AuditService,
    private readonly turnstileService: TurnstileService,
  ) {}

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private generateRefreshToken(): string {
    return randomBytes(48).toString('base64url');
  }

  private signAccessToken(user: AuthenticatedUserProfile): string {
    const payload: JwtAccessPayload = {
      sub: user.id,
      email: user.email,
      platformRoles: user.platformRoles,
      type: 'access',
    };
    return this.jwtService.sign(payload);
  }

  private slugifyMerchant(name: string): string {
    const base = name
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32);
    const suffix = randomBytes(3).toString('hex');
    return `${base || 'merchant'}-${suffix}`;
  }

  async getUserProfile(userId: string): Promise<AuthenticatedUserProfile> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        userRoles: { include: { role: true } },
        memberships: {
          where: { status: 'ACTIVE', merchant: { status: 'ACTIVE' } },
          include: {
            merchant: true,
            role: {
              include: {
                rolePermissions: { include: { permission: true } },
              },
            },
          },
        },
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Account is inactive or unavailable');
    }

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      platformRoles: user.userRoles.map((ur) => ur.role.code),
      memberships: user.memberships.map((m) => ({
        merchantId: m.merchantId,
        merchantName: m.merchant.name,
        merchantSlug: m.merchant.slug,
        roleCode: m.role.code,
        isOwner: m.isOwner,
        permissions: m.role.rolePermissions.map((rp) => rp.permission.code),
      })),
    };
  }

  async register(
    dto: RegisterDto,
    meta: { userAgent?: string; ipAddress?: string },
  ): Promise<AuthTokenBundle> {
    if (dto.businessType === BusinessType.OTHER && !dto.businessTypeOther?.trim()) {
      throw new BadRequestException('Please specify your business type');
    }

    await this.turnstileService.verify(dto.turnstileToken, meta.ipAddress);

    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('Registration could not be completed with this email');
    }

    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id });
    const merchantRole = await this.prisma.role.findUnique({ where: { code: 'MERCHANT' } });
    if (!merchantRole) {
      throw new Error('Default MERCHANT role is missing from database');
    }

    const refreshToken = this.generateRefreshToken();
    const tokenHash = this.hashToken(refreshToken);
    const familyId = randomUUID();
    const refreshDays = this.configService.get('JWT_REFRESH_TTL_DAYS', { infer: true });
    const expiresAt = new Date(Date.now() + refreshDays * 86_400_000);

    const createdUser = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: normalizedEmail,
          passwordHash,
          fullName: dto.fullName.trim(),
          phone: dto.phone?.trim() || null,
          isActive: true,
        },
      });

      const merchant = await tx.merchant.create({
        data: {
          name: dto.merchantName.trim(),
          slug: this.slugifyMerchant(dto.merchantName),
          status: 'ACTIVE',
          businessType: dto.businessType,
          businessTypeOther:
            dto.businessType === BusinessType.OTHER ? dto.businessTypeOther?.trim() || null : null,
          monthlyShipmentVolume: dto.monthlyShipmentVolume,
          hasOnlineStore: dto.hasOnlineStore,
          storeWebsiteUrl:
            dto.hasOnlineStore && dto.storeWebsiteUrl?.trim() ? dto.storeWebsiteUrl.trim() : null,
        },
      });

      await tx.merchantMember.create({
        data: {
          merchantId: merchant.id,
          userId: user.id,
          roleId: merchantRole.id,
          isOwner: true,
          status: 'ACTIVE',
        },
      });

      await tx.refreshSession.create({
        data: {
          userId: user.id,
          tokenHash,
          familyId,
          expiresAt,
          userAgent: meta.userAgent ?? null,
          ipAddress: meta.ipAddress ?? null,
        },
      });

      await this.auditService.record(
        {
          actorUserId: user.id,
          merchantId: merchant.id,
          action: 'MERCHANT_CREATED',
          entityType: 'Merchant',
          entityId: merchant.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { slug: merchant.slug },
        },
        tx,
      );

      return user;
    });

    const profile = await this.getUserProfile(createdUser.id);
    return {
      accessToken: this.signAccessToken(profile),
      refreshToken,
      user: profile,
    };
  }

  async login(
    dto: LoginDto,
    meta: { userAgent?: string; ipAddress?: string },
  ): Promise<AuthTokenBundle> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        userRoles: { include: { role: true } },
        memberships: {
          where: { status: 'ACTIVE', merchant: { status: 'ACTIVE' } },
          include: {
            merchant: true,
            role: {
              include: {
                rolePermissions: { include: { permission: true } },
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const validPassword = await argon2.verify(user.passwordHash, dto.password);
    if (!validPassword || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const refreshToken = this.generateRefreshToken();
    const tokenHash = this.hashToken(refreshToken);
    const familyId = randomUUID();
    const refreshDays = this.configService.get('JWT_REFRESH_TTL_DAYS', { infer: true });
    const expiresAt = new Date(Date.now() + refreshDays * 86_400_000);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      }),
      this.prisma.refreshSession.create({
        data: {
          userId: user.id,
          tokenHash,
          familyId,
          expiresAt,
          userAgent: meta.userAgent ?? null,
          ipAddress: meta.ipAddress ?? null,
        },
      }),
    ]);

    const profile: AuthenticatedUserProfile = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      platformRoles: user.userRoles.map((ur) => ur.role.code),
      memberships: user.memberships.map((m) => ({
        merchantId: m.merchantId,
        merchantName: m.merchant.name,
        merchantSlug: m.merchant.slug,
        roleCode: m.role.code,
        isOwner: m.isOwner,
        permissions: m.role.rolePermissions.map((rp) => rp.permission.code),
      })),
    };
    return {
      accessToken: this.signAccessToken(profile),
      refreshToken,
      user: profile,
    };
  }

  async refresh(
    rawRefreshToken: string,
    meta: { userAgent?: string; ipAddress?: string },
  ): Promise<AuthTokenBundle> {
    const tokenHash = this.hashToken(rawRefreshToken);
    const refreshDays = this.configService.get('JWT_REFRESH_TTL_DAYS', { infer: true });
    const nextExpiresAt = new Date(Date.now() + refreshDays * 86_400_000);
    const nextRefreshToken = this.generateRefreshToken();
    const nextTokenHash = this.hashToken(nextRefreshToken);
    const now = new Date();

    const result = await this.prisma.$transaction(async (tx) => {
      const session = await tx.refreshSession.findUnique({
        where: { tokenHash },
        include: { user: { select: { id: true, isActive: true } } },
      });

      if (!session) {
        throw new UnauthorizedException('Invalid refresh session');
      }

      if (session.revokedAt) {
        if (session.graceExpiresAt && session.graceExpiresAt > now) {
          throw new ConflictException('Concurrent refresh already rotated this token');
        }
        // Token reuse outside grace window: revoke entire session family and commit before throwing
        await tx.refreshSession.updateMany({
          where: { familyId: session.familyId, revokedAt: null },
          data: { revokedAt: now },
        });
        this.logger.warn(`Refresh token reuse detected for family ${session.familyId}`);
        return { userId: session.userId, reused: true as const };
      }

      if (session.expiresAt <= now || !session.user.isActive) {
        await tx.refreshSession.update({
          where: { id: session.id },
          data: { revokedAt: now },
        });
        return { userId: session.userId, expiredOrInactive: true as const };
      }

      const nextSession = await tx.refreshSession.create({
        data: {
          userId: session.userId,
          tokenHash: nextTokenHash,
          familyId: session.familyId,
          expiresAt: nextExpiresAt,
          userAgent: meta.userAgent ?? null,
          ipAddress: meta.ipAddress ?? null,
        },
      });

      const updated = await tx.refreshSession.updateMany({
        where: { id: session.id, revokedAt: null },
        data: {
          revokedAt: now,
          graceExpiresAt: new Date(now.getTime() + REFRESH_GRACE_WINDOW_MS),
          replacedBySessionId: nextSession.id,
        },
      });

      if (updated.count === 0) {
        throw new ConflictException('Concurrent refresh already rotated this token');
      }

      return { userId: session.userId, reused: false as const, expiredOrInactive: false as const };
    });

    if ('reused' in result && result.reused) {
      throw new UnauthorizedException('Session revoked due to token reuse');
    }
    if ('expiredOrInactive' in result && result.expiredOrInactive) {
      throw new UnauthorizedException('Refresh session expired or account inactive');
    }

    const profile = await this.getUserProfile(result.userId);
    return {
      accessToken: this.signAccessToken(profile),
      refreshToken: nextRefreshToken,
      user: profile,
    };
  }

  async logout(rawRefreshToken: string): Promise<void> {
    const tokenHash = this.hashToken(rawRefreshToken);
    const session = await this.prisma.refreshSession.findUnique({
      where: { tokenHash },
      select: { familyId: true },
    });

    if (session) {
      await this.prisma.refreshSession.updateMany({
        where: { familyId: session.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
  }

  async logoutAll(userId: string): Promise<void> {
    await this.prisma.refreshSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, passwordHash: true, isActive: true },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Account is inactive or unavailable');
    }

    const valid = await argon2.verify(user.passwordHash, dto.currentPassword);
    if (!valid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const newHash = await argon2.hash(dto.newPassword, { type: argon2.argon2id });

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash },
      }),
      this.prisma.refreshSession.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
  }

  async forgotPassword(email: string): Promise<void> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, isActive: true },
    });

    if (!user || !user.isActive) {
      return;
    }

    const now = Date.now();
    for (const [hash, record] of this.resetTokens.entries()) {
      if (record.used || record.expiresAt <= now) {
        this.resetTokens.delete(hash);
      }
    }

    const rawToken = randomBytes(32).toString('base64url');
    const tokenHash = this.hashToken(rawToken);
    this.resetTokens.set(tokenHash, {
      userId: user.id,
      expiresAt: now + PASSWORD_RESET_TTL_MS,
      used: false,
    });

    // Note: Email delivery requires SMTP/mailer integration in production.
    // Token is intentionally never logged for security.
    this.logger.log(`Password reset requested for user ${user.id}`);
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const tokenHash = this.hashToken(token.trim());
    const record = this.resetTokens.get(tokenHash);

    if (!record || record.used || record.expiresAt <= Date.now()) {
      throw new UnauthorizedException('Reset token is invalid or has expired');
    }

    record.used = true;
    const newHash = await argon2.hash(newPassword, { type: argon2.argon2id });

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash: newHash },
      }),
      this.prisma.refreshSession.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    this.resetTokens.delete(tokenHash);
  }
}
