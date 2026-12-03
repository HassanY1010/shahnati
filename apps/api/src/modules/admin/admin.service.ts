import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { MerchantStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import { PERMISSIONS, ROLE_DEFINITIONS } from '../auth/rbac-definitions';
import type {
  AdminAuditQueryDto,
  AdminMerchantsQueryDto,
  AdminUsersQueryDto,
  UpdateMerchantStatusDto,
  UpdateUserStatusDto,
} from './dto/admin.dto';

const ALLOWED_MERCHANT_TRANSITIONS: Record<MerchantStatus, MerchantStatus[]> = {
  PENDING: ['ACTIVE', 'SUSPENDED'],
  ACTIVE: ['SUSPENDED'],
  SUSPENDED: ['ACTIVE'],
};

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async listMerchants(query: AdminMerchantsQueryDto) {
    const skip = (query.page - 1) * query.limit;
    const isUuid =
      query.search &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(query.search.trim());

    const where: Prisma.MerchantWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search.trim(), mode: 'insensitive' } },
              { slug: { contains: query.search.trim(), mode: 'insensitive' } },
              ...(isUuid ? [{ id: query.search.trim() }] : []),
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.merchant.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          city: true,
          createdAt: true,
          updatedAt: true,
          _count: { select: { members: true } },
        },
      }),
      this.prisma.merchant.count({ where }),
    ]);

    return {
      items,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    };
  }

  async getMerchantDetails(merchantId: string) {
    const merchant = await this.prisma.merchant.findUnique({
      where: { id: merchantId },
      include: {
        members: {
          orderBy: [{ isOwner: 'desc' }, { createdAt: 'asc' }],
          select: {
            id: true,
            merchantId: true,
            userId: true,
            isOwner: true,
            status: true,
            createdAt: true,
            role: { select: { id: true, code: true, nameAr: true, nameEn: true } },
            user: { select: { id: true, email: true, fullName: true, isActive: true } },
          },
        },
        auditLogs: {
          take: 25,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            actorUserId: true,
            merchantId: true,
            action: true,
            entityType: true,
            entityId: true,
            metadata: true,
            createdAt: true,
          },
        },
      },
    });

    if (!merchant) {
      throw new NotFoundException('Merchant not found');
    }

    return merchant;
  }

  async updateMerchantStatus(
    merchantId: string,
    dto: UpdateMerchantStatusDto,
    actorUserId: string,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const merchant = await this.prisma.merchant.findUnique({
      where: { id: merchantId },
    });

    if (!merchant) {
      throw new NotFoundException('Merchant not found');
    }

    const allowedNext = ALLOWED_MERCHANT_TRANSITIONS[merchant.status];
    if (!allowedNext.includes(dto.status)) {
      throw new BadRequestException(
        `Invalid merchant status transition from ${merchant.status} to ${dto.status}`,
      );
    }

    if (dto.status === 'SUSPENDED' && (!dto.reason || dto.reason.trim().length < 3)) {
      throw new BadRequestException('A suspension reason is required');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.merchant.update({
        where: { id: merchant.id },
        data:
          dto.status === 'SUSPENDED'
            ? {
                status: 'SUSPENDED',
                suspendedAt: new Date(),
                suspendedByUserId: actorUserId,
                suspensionReason: dto.reason!.trim(),
              }
            : {
                status: 'ACTIVE',
                suspendedAt: null,
                suspendedByUserId: null,
                suspensionReason: null,
              },
      });

      await this.auditService.record(
        {
          actorUserId,
          merchantId: merchant.id,
          action: dto.status === 'SUSPENDED' ? 'MERCHANT_SUSPENDED' : 'MERCHANT_REACTIVATED',
          entityType: 'Merchant',
          entityId: merchant.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: {
            previousStatus: merchant.status,
            newStatus: dto.status,
            reason: dto.reason?.trim() ?? null,
          },
        },
        tx,
      );

      return updated;
    });
  }

  async listUsers(query: AdminUsersQueryDto) {
    const skip = (query.page - 1) * query.limit;

    const where: Prisma.UserWhereInput = {
      ...(query.isActive !== undefined ? { isActive: query.isActive } : {}),
      ...(query.search
        ? {
            OR: [
              { email: { contains: query.search.trim(), mode: 'insensitive' } },
              { fullName: { contains: query.search.trim(), mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
          userRoles: { select: { role: { select: { code: true } } } },
          memberships: {
            select: {
              merchantId: true,
              status: true,
              merchant: { select: { name: true } },
              role: { select: { code: true } },
            },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    const items = users.map((u) => ({
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      phone: u.phone,
      isActive: u.isActive,
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
      platformRoles: u.userRoles.map((ur) => ur.role.code),
      memberships: u.memberships.map((m) => ({
        merchantId: m.merchantId,
        merchantName: m.merchant.name,
        roleCode: m.role.code,
        status: m.status,
      })),
    }));

    return {
      items,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    };
  }

  async updateUserStatus(
    targetUserId: string,
    dto: UpdateUserStatusDto,
    actorUserId: string,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    if (targetUserId === actorUserId) {
      throw new ForbiddenException('Cannot deactivate or modify your own active status');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, email: true, isActive: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: user.id },
        data: { isActive: dto.isActive },
        select: {
          id: true,
          email: true,
          fullName: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
        },
      });

      if (!dto.isActive) {
        await tx.refreshSession.updateMany({
          where: { userId: user.id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      await this.auditService.record(
        {
          actorUserId,
          merchantId: null,
          action: dto.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
          entityType: 'User',
          entityId: user.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: {
            previousIsActive: user.isActive,
            newIsActive: dto.isActive,
            reason: dto.reason?.trim() ?? null,
          },
        },
        tx,
      );

      return updated;
    });
  }

  async listAuditLogs(query: AdminAuditQueryDto) {
    const skip = (query.page - 1) * query.limit;
    const where: Prisma.AuditLogWhereInput = {
      ...(query.merchantId ? { merchantId: query.merchantId } : {}),
      ...(query.action ? { action: query.action } : {}),
      ...(query.entityType ? { entityType: query.entityType } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          actorUserId: true,
          merchantId: true,
          action: true,
          entityType: true,
          entityId: true,
          metadata: true,
          createdAt: true,
        },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return {
      items,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    };
  }

  private isSeeding = false;

  async seedPermissions(platformRoles: string[]) {
    if (!platformRoles.includes('SUPER_ADMIN')) {
      throw new ForbiddenException('Only SUPER_ADMIN can run permission seeding');
    }
    if (this.isSeeding) {
      throw new ConflictException('Permission seeding is already in progress');
    }

    this.isSeeding = true;
    try {
      const merchantDef = ROLE_DEFINITIONS.find((r) => r.code === 'MERCHANT');
      if (!merchantDef) {
        return { ok: false, message: 'MERCHANT definition missing' };
      }

      const merchantRole = await this.prisma.role.findUnique({ where: { code: 'MERCHANT' } });
      if (!merchantRole) {
        return { ok: false, message: 'MERCHANT role not found' };
      }

      const permMap = new Map(PERMISSIONS.map((p) => [p.code, p]));
      let synced = 0;

      for (const code of merchantDef.permissions) {
        const def = permMap.get(code);
        if (!def) continue;

        const perm = await this.prisma.permission.upsert({
          where: { code: def.code },
          update: { module: def.module, description: def.description },
          create: def,
        });
        await this.prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: merchantRole.id, permissionId: perm.id } },
          update: {},
          create: { roleId: merchantRole.id, permissionId: perm.id },
        });
        synced++;
      }

      return {
        ok: true,
        role: 'MERCHANT',
        permissionsSynced: synced,
        expectedCount: merchantDef.permissions.length,
      };
    } finally {
      this.isSeeding = false;
    }
  }
}
