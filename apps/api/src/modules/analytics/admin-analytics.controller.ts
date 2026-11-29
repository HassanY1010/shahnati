import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ReportType } from '@prisma/client';
import { CurrentUser, Permissions, Roles } from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { AnalyticsService } from './analytics.service';
import {
  AnalyticsDateRangeQueryDto,
  CreateReportExportDto,
  ReportQueryDto,
} from './dto/analytics.dto';
import { ReportsService } from './reports.service';

@ApiTags('Analytics & Reports (Platform Admin)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RbacGuard)
@Roles('SUPER_ADMIN', 'ADMIN')
@Controller('admin')
export class AdminAnalyticsController {
  constructor(
    private readonly analyticsService: AnalyticsService,
    private readonly reportsService: ReportsService,
  ) {}

  @Get('analytics/overview')
  @Permissions('admin:analytics:read')
  @ApiOperation({ summary: 'Get platform-wide admin analytics overview' })
  getOverview(@Query() query: AnalyticsDateRangeQueryDto) {
    return this.analyticsService.getAdminOverview(query);
  }

  @Get('reports/:type')
  @Permissions('admin:reports:manage')
  @ApiOperation({ summary: 'Query platform-wide report data' })
  getReport(
    @Param('type', new ParseEnumPipe(ReportType)) type: ReportType,
    @Query() query: ReportQueryDto,
  ) {
    return this.reportsService.queryReportData('PLATFORM', null, type, query);
  }

  @Post('reports/exports')
  @Permissions('admin:reports:manage')
  @ApiOperation({ summary: 'Create a platform-wide report export job' })
  createExport(
    @Body() dto: CreateReportExportDto,
    @CurrentUser() admin: { userId: string },
    @Headers('idempotency-key') key: string | undefined,
  ) {
    return this.reportsService.createExportJob('PLATFORM', null, admin.userId, dto, key);
  }

  @Get('reports/exports/jobs')
  @Permissions('admin:reports:manage')
  @ApiOperation({ summary: 'List platform-wide report export jobs' })
  listExports() {
    return this.reportsService.listExportJobs('PLATFORM', null);
  }

  @Get('reports/exports/:jobId/download')
  @Permissions('admin:reports:manage')
  @ApiOperation({ summary: 'Download completed platform report export' })
  downloadExport(@Param('jobId', ParseUUIDPipe) jobId: string) {
    return this.reportsService.getExportDownload(jobId, 'PLATFORM', null);
  }
}
