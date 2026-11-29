import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { requireTenantContext } from '../../common/context/tenant-context';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import type { AddMemberDto, ListMembersQueryDto, UpdateMemberDto } from './dto/merchant.dto';

@Injectable()
export class MembersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  private assertRoleWithinActorPrivileges(
    targetPermissions: string[],
    actorPermissions: string[],
  ): void {
    const actorSet = new Set(actorPermissions);
    const exceeds = targetPermissions.some((perm) => !actorSet.has(perm));
    if (exceeds) {
      throw new ForbiddenException('Cannot assign a role with higher privileges than your own');
    }
  }

  async listMembers(query: ListMembersQueryDto) {
    const tenant = requireTenantContext();
    const skip = (query.page - 1) * query.limit;

    const where: Prisma.MerchantMemberWhereInput = {
      merchantId: tenant.merchantId,
      ...(query.search
        ? {
            user: {
              OR: [
                { email: { contains: query.search, mode: 'insensitive' } },
                { fullName: { contains: query.search, mode: 'insensitive' } },
              ],
            },
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.merchantMember.findMany({
        where,
        skip,
        take: query.limit,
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
      }),
      this.prisma.merchantMember.count({ where }),
    ]);

    return {
      items,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    };
  }

  async addMember(
    dto: AddMemberDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const tenant = requireTenantContext();
    const normalizedEmail = dto.email.trim().toLowerCase();

    const targetUser = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, isActive: true, email: true, fullName: true },
    });

    if (!targetUser) {
      throw new NotFoundException(
        'User account not found. Ask the member to register an account first.',
      );
    }
    if (!targetUser.isActive) {
      throw new BadRequestException('Target user account is deactivated');
    }

    const role = await this.prisma.role.findUnique({
      where: { code: dto.roleCode },
      include: { rolePermissions: { include: { permission: true } } },
    });

    if (!role || role.scope !== 'TENANT') {
      throw new BadRequestException('Invalid tenant role specified');
    }

    const targetPermissions = role.rolePermissions.map((rp) => rp.permission.code);
    this.assertRoleWithinActorPrivileges(targetPermissions, tenant.permissions);

    const existingMembership = await this.prisma.merchantMember.findUnique({
      where: {
        merchantId_userId: {
          merchantId: tenant.merchantId,
          userId: targetUser.id,
        },
      },
    });

    if (existingMembership) {
      throw new ConflictException('User is already a member of this merchant');
    }

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.merchantMember.create({
        data: {
          merchantId: tenant.merchantId,
          userId: targetUser.id,
          roleId: role.id,
          isOwner: false,
          status: 'ACTIVE',
        },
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
      });

      await this.auditService.record(
        {
          actorUserId: tenant.userId,
          merchantId: tenant.merchantId,
          action: 'MEMBER_ADDED',
          entityType: 'MerchantMember',
          entityId: created.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { targetUserId: targetUser.id, roleCode: role.code },
        },
        tx,
      );

      return created;
    });
  }

  async updateMember(
    memberId: string,
    dto: UpdateMemberDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const tenant = requireTenantContext();

    const member = await this.prisma.merchantMember.findFirst({
      where: { id: memberId, merchantId: tenant.merchantId },
      include: { role: true },
    });

    if (!member) {
      throw new NotFoundException('Merchant member not found');
    }

    if (member.userId === tenant.userId) {
      throw new ForbiddenException('Cannot modify your own role or membership status');
    }

    if (member.isOwner && dto.status === 'SUSPENDED') {
      throw new ForbiddenException('Cannot suspend the merchant owner');
    }

    let nextRoleId: string | undefined;
    if (dto.roleCode) {
      const nextRole = await this.prisma.role.findUnique({
        where: { code: dto.roleCode },
        include: { rolePermissions: { include: { permission: true } } },
      });
      if (!nextRole || nextRole.scope !== 'TENANT') {
        throw new BadRequestException('Invalid tenant role specified');
      }
      const nextPermissions = nextRole.rolePermissions.map((rp) => rp.permission.code);
      this.assertRoleWithinActorPrivileges(nextPermissions, tenant.permissions);
      nextRoleId = nextRole.id;
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.merchantMember.update({
        where: { id: member.id },
        data: {
          roleId: nextRoleId,
          status: dto.status,
        },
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
      });

      await this.auditService.record(
        {
          actorUserId: tenant.userId,
          merchantId: tenant.merchantId,
          action: 'MEMBER_UPDATED',
          entityType: 'MerchantMember',
          entityId: member.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: {
            previousRole: member.role.code,
            newRole: dto.roleCode ?? member.role.code,
            status: dto.status ?? member.status,
          },
        },
        tx,
      );

      return updated;
    });
  }

  async removeMember(
    memberId: string,
    meta: { ipAddress?: string; userAgent?: string },
  ): Promise<void> {
    const tenant = requireTenantContext();

    const member = await this.prisma.merchantMember.findFirst({
      where: { id: memberId, merchantId: tenant.merchantId },
    });

    if (!member) {
      throw new NotFoundException('Merchant member not found');
    }

    if (member.isOwner || member.userId === tenant.userId) {
      throw new ForbiddenException('Cannot remove the merchant owner or yourself');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.merchantMember.delete({ where: { id: member.id } });

      await this.auditService.record(
        {
          actorUserId: tenant.userId,
          merchantId: tenant.merchantId,
          action: 'MEMBER_REMOVED',
          entityType: 'MerchantMember',
          entityId: member.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { removedUserId: member.userId },
        },
        tx,
      );
    });
  }
}
