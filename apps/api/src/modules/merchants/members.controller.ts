import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Permissions } from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { TenantContextInterceptor } from '../auth/interceptors/tenant-context.interceptor';
import { AddMemberDto, ListMembersQueryDto, UpdateMemberDto } from './dto/merchant.dto';
import { MembersService } from './members.service';

@ApiTags('Merchant Members')
@ApiBearerAuth()
@ApiHeader({ name: 'X-Merchant-Id', required: false })
@Controller('merchant/members')
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
@UseInterceptors(TenantContextInterceptor)
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  @Get()
  @Permissions('tenant:members:read')
  @ApiOperation({ summary: 'List members of the current merchant' })
  async listMembers(@Query() query: ListMembersQueryDto) {
    return this.membersService.listMembers(query);
  }

  @Post()
  @Permissions('tenant:members:create')
  @ApiOperation({ summary: 'Add an existing user as a member of the current merchant' })
  async addMember(@Body() dto: AddMemberDto, @Req() req: Request) {
    return this.membersService.addMember(dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Patch(':memberId')
  @Permissions('tenant:members:update')
  @ApiOperation({ summary: 'Update a member role or membership status' })
  async updateMember(
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Body() dto: UpdateMemberDto,
    @Req() req: Request,
  ) {
    return this.membersService.updateMember(memberId, dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }

  @Delete(':memberId')
  @Permissions('tenant:members:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove a member from the current merchant' })
  async removeMember(
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Req() req: Request,
  ): Promise<void> {
    await this.membersService.removeMember(memberId, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  }
}
