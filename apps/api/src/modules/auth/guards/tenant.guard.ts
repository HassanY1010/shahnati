import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import type { TenantContextData } from '../../../common/context/tenant-context';
import type { RequestUser } from '../../../common/decorators/auth.decorators';
import { PrismaService } from '../../../prisma/prisma.service';

export interface TenantAwareRequest extends Request {
  user?: RequestUser;
  tenantContext?: TenantContextData;
}

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<TenantAwareRequest>();
    const user = request.user;
    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    const headerMerchantId = request.headers['x-merchant-id'];
    const requestedMerchantId =
      typeof headerMerchantId === 'string' && headerMerchantId.trim().length > 0
        ? headerMerchantId.trim()
        : undefined;

    const memberships = await this.prisma.merchantMember.findMany({
      where: {
        userId: user.userId,
        status: 'ACTIVE',
        merchant: { status: 'ACTIVE' },
      },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: { permission: true },
            },
          },
        },
      },
    });

    if (memberships.length === 0) {
      throw new ForbiddenException('No active tenant membership found');
    }

    let selected = memberships[0];
    if (requestedMerchantId) {
      selected = memberships.find((m) => m.merchantId === requestedMerchantId);
      if (!selected) {
        throw new ForbiddenException('Access denied for the requested tenant');
      }
    } else if (memberships.length > 1) {
      throw new BadRequestException('X-Merchant-Id header is required for multi-tenant accounts');
    }

    if (!selected) {
      throw new ForbiddenException('Tenant membership resolution failed');
    }

    request.tenantContext = {
      userId: user.userId,
      merchantId: selected.merchantId,
      memberRoleCode: selected.role.code,
      permissions: selected.role.rolePermissions.map((rp) => rp.permission.code),
      isOwner: selected.isOwner,
    };

    return true;
  }
}
