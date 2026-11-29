import { Controller, Get, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { requireTenantContext } from '../../common/context/tenant-context';
import { Permissions, Roles } from '../../common/decorators/auth.decorators';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { TenantContextInterceptor } from '../auth/interceptors/tenant-context.interceptor';

@ApiTags('Tenants')
@ApiBearerAuth()
@Controller('tenants')
export class TenantsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('current')
  @UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
  @UseInterceptors(TenantContextInterceptor)
  @Permissions('tenant:read')
  @ApiHeader({ name: 'X-Merchant-Id', required: false })
  @ApiOperation({ summary: 'Get active tenant resolved via TenantContext' })
  async getCurrentTenant() {
    const tenant = requireTenantContext();
    return this.prisma.merchant.findUnique({
      where: { id: tenant.merchantId },
      select: { id: true, name: true, slug: true, status: true, createdAt: true },
    });
  }

  @Get('members')
  @UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
  @UseInterceptors(TenantContextInterceptor)
  @Permissions('tenant:members:read')
  @ApiHeader({ name: 'X-Merchant-Id', required: false })
  @ApiOperation({ summary: 'List active members of the current tenant (RBAC protected)' })
  async getTenantMembers() {
    const tenant = requireTenantContext();
    return this.prisma.merchantMember.findMany({
      where: { merchantId: tenant.merchantId },
      select: {
        id: true,
        isOwner: true,
        status: true,
        role: { select: { code: true, nameAr: true, nameEn: true } },
        user: { select: { id: true, email: true, fullName: true } },
      },
    });
  }

  @Get('platform-check')
  @UseGuards(JwtAuthGuard, RbacGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({ summary: 'Verify platform-level admin RBAC separation' })
  platformCheck() {
    return { scope: 'PLATFORM', authorized: true };
  }
}
