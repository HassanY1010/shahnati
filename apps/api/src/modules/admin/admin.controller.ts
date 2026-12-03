import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  ParseUUIDPipe,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentUser, Permissions, Roles, type RequestUser } from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { AdminService } from './admin.service';
import {
  AdminAuditQueryDto,
  AdminMerchantsQueryDto,
  AdminUsersQueryDto,
  UpdateMerchantStatusDto,
  UpdateUserStatusDto,
} from './dto/admin.dto';

@ApiTags('Platform Admin')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(JwtAuthGuard, RbacGuard)
@Roles('SUPER_ADMIN', 'ADMIN')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('merchants')
  @Permissions('admin:merchants:read')
  @ApiOperation({ summary: 'List all merchants with search, status filter, and pagination' })
  async listMerchants(@Query() query: AdminMerchantsQueryDto) {
    return this.adminService.listMerchants(query);
  }

  @Get('merchants/:id')
  @Permissions('admin:merchants:read')
  @ApiOperation({ summary: 'Get merchant details, members, and audit logs' })
  async getMerchantDetails(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getMerchantDetails(id);
  }

  @Patch('merchants/:id/status')
  @Permissions('admin:merchants:manage')
  @ApiOperation({ summary: 'Suspend or reactivate a merchant account' })
  async updateMerchantStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMerchantStatusDto,
    @CurrentUser() actor: RequestUser,
    @Req() req: Request,
  ) {
    return this.adminService.updateMerchantStatus(id, dto, actor.userId, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('users')
  @Permissions('admin:users:read')
  @ApiOperation({ summary: 'List platform users without sensitive hashes' })
  async listUsers(@Query() query: AdminUsersQueryDto) {
    return this.adminService.listUsers(query);
  }

  @Patch('users/:id/status')
  @Permissions('admin:users:manage')
  @ApiOperation({ summary: 'Activate or deactivate a user account' })
  async updateUserStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserStatusDto,
    @CurrentUser() actor: RequestUser,
    @Req() req: Request,
  ) {
    return this.adminService.updateUserStatus(id, dto, actor.userId, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Get('audit-logs')
  @Permissions('admin:audit:read')
  @ApiOperation({ summary: 'Query platform audit logs' })
  async listAuditLogs(@Query() query: AdminAuditQueryDto) {
    return this.adminService.listAuditLogs(query);
  }

  @Post('seed-permissions')
  @Permissions('admin:platform:manage')
  @ApiOperation({ summary: 'Seed missing MERCHANT permissions (SUPER_ADMIN only)' })
  async seedPermissions(@CurrentUser() actor: RequestUser) {
    return this.adminService.seedPermissions(actor.platformRoles);
  }
}
