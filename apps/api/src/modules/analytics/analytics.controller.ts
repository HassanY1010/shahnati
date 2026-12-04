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
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ReportType } from '@prisma/client';
import { requireTenantContext } from '../../common/context/tenant-context';
import { Permissions } from '../../common/decorators/auth.decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { TenantContextInterceptor } from '../auth/interceptors/tenant-context.interceptor';
import { AnalyticsService } from './analytics.service';
import {
  AnalyticsDateRangeQueryDto,
  CreateReportExportDto,
  ReportQueryDto,
} from './dto/analytics.dto';
import { ReportsService } from './reports.service';

@ApiTags('Analytics & Reports (Merchant)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
@UseInterceptors(TenantContextInterceptor)
@Controller()
export class AnalyticsController {
  constructor(
    private readonly analyticsService: AnalyticsService,
    private readonly reportsService: ReportsService,
  ) {}

  @Get('analytics/overview')
  @Permissions('analytics:read')
  @ApiOperation({ summary: 'Get merchant analytics overview' })
  getOverview(@Query() query: AnalyticsDateRangeQueryDto) {
    const tenant = requireTenantContext();
    return this.analyticsService.getMerchantOverview(tenant.merchantId, query);
  }

  @Get('analytics/reports-summary')
  @Permissions('reports:read')
  @ApiOperation({ summary: 'Get aggregated reports summary for merchant' })
  getReportsSummary(@Query('fromDate') fromDate?: string, @Query('toDate') toDate?: string) {
    const tenant = requireTenantContext();
    return this.analyticsService.getReportsSummary(tenant.merchantId, fromDate, toDate);
  }

  @Get('reports/:type')
  @Permissions('reports:read')
  @ApiOperation({ summary: 'Query merchant report data with pagination and filters' })
  getReport(
    @Param('type', new ParseEnumPipe(ReportType)) type: ReportType,
    @Query() query: ReportQueryDto,
  ) {
    const tenant = requireTenantContext();
    return this.reportsService.queryReportData('MERCHANT', tenant.merchantId, type, query);
  }

  @Post('reports/exports')
  @Permissions('reports:export')
  @ApiOperation({ summary: 'Create an async report export job (CSV/XLSX/PDF)' })
  createExport(
    @Body() dto: CreateReportExportDto,
    @Headers('idempotency-key') key: string | undefined,
  ) {
    const tenant = requireTenantContext();
    return this.reportsService.createExportJob(
      'MERCHANT',
      tenant.merchantId,
      tenant.userId,
      dto,
      key,
    );
  }

  @Get('reports/exports/jobs')
  @Permissions('reports:read')
  @ApiOperation({ summary: 'List merchant report export jobs' })
  listExports() {
    const tenant = requireTenantContext();
    return this.reportsService.listExportJobs('MERCHANT', tenant.merchantId);
  }

  @Get('reports/exports/:jobId/download')
  @Permissions('reports:export')
  @ApiOperation({ summary: 'Get short-lived signed download URL for completed report export' })
  downloadExport(@Param('jobId', ParseUUIDPipe) jobId: string) {
    const tenant = requireTenantContext();
    return this.reportsService.getExportDownload(jobId, 'MERCHANT', tenant.merchantId);
  }
}
