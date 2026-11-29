import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { requireTenantContext } from '../../common/context/tenant-context';
import { Permissions } from '../../common/decorators/auth.decorators';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { TenantGuard } from '../auth/guards/tenant.guard';
import { TenantContextInterceptor } from '../auth/interceptors/tenant-context.interceptor';
import { CodService } from './cod.service';
import {
  ChargeShipmentDto,
  CreateSettlementDto,
  FinanceListQueryDto,
  ProcessReturnRefundDto,
  RecordCodCollectionDto,
  WalletTopupDto,
} from './dto/finance.dto';
import { ReconciliationService } from './reconciliation.service';
import { ReturnsFinanceService } from './returns-finance.service';
import { SettlementService } from './settlement.service';
import { WalletService } from './wallet.service';

@ApiTags('Finance (Merchant)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, TenantGuard, RbacGuard)
@UseInterceptors(TenantContextInterceptor)
@Controller('finance')
export class FinanceController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly walletService: WalletService,
    private readonly codService: CodService,
    private readonly returnsFinance: ReturnsFinanceService,
    private readonly settlementService: SettlementService,
    private readonly reconciliation: ReconciliationService,
  ) {}

  @Get('wallet')
  @Permissions('finance:read')
  @ApiOperation({ summary: 'Get merchant wallet balances' })
  getWallet() {
    const tenant = requireTenantContext();
    return this.walletService.getWalletSummary(tenant.merchantId);
  }

  @Get('wallet/transactions')
  @Permissions('finance:read')
  @ApiOperation({ summary: 'List merchant wallet transactions' })
  listTransactions(@Query() query: FinanceListQueryDto) {
    const tenant = requireTenantContext();
    return this.walletService.listTransactions(tenant.merchantId, query);
  }

  @Post('wallet/topup')
  @Permissions('finance:manage')
  @ApiOperation({ summary: 'Top up merchant wallet with Double-Entry Ledger posting' })
  topup(
    @Body() dto: WalletTopupDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() req: Request,
  ) {
    const tenant = requireTenantContext();
    return this.walletService.topupWallet(tenant.merchantId, tenant.userId, dto, key, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Post('shipments/charge')
  @Permissions('finance:manage')
  @ApiOperation({ summary: 'Charge shipment cost to merchant wallet from server-verified quote' })
  chargeShipment(
    @Body() dto: ChargeShipmentDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() req: Request,
  ) {
    const tenant = requireTenantContext();
    return this.walletService.chargeShipment(
      tenant.merchantId,
      dto.shipmentId,
      tenant.userId,
      key,
      { ipAddress: req.ip, userAgent: req.get('user-agent') },
    );
  }

  @Get('ledger/entries')
  @Permissions('finance:read')
  @ApiOperation({ summary: 'List merchant journal entries and postings' })
  async listLedgerEntries(@Query() query: FinanceListQueryDto) {
    const tenant = requireTenantContext();
    const skip = (query.page - 1) * query.limit;
    const where = { merchantId: tenant.merchantId };
    const [items, total] = await Promise.all([
      this.prisma.journalEntry.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { postedAt: 'desc' },
        include: { postings: { include: { account: true } } },
      }),
      this.prisma.journalEntry.count({ where }),
    ]);
    return { items, total, page: query.page, limit: query.limit };
  }

  @Get('cod')
  @Permissions('finance:read')
  @ApiOperation({ summary: 'List merchant COD collection records' })
  listCod(@Query() query: FinanceListQueryDto) {
    const tenant = requireTenantContext();
    return this.codService.listCodCollections(tenant.merchantId, query);
  }

  @Post('cod/collect')
  @Permissions('finance:manage')
  @ApiOperation({ summary: 'Record verified COD collection for shipment' })
  recordCod(
    @Body() dto: RecordCodCollectionDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() req: Request,
  ) {
    const tenant = requireTenantContext();
    return this.codService.recordCollection(tenant.merchantId, tenant.userId, dto, key, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Post('returns/refund')
  @Permissions('finance:manage')
  @ApiOperation({ summary: 'Process financial refund for an inspected/completed return' })
  refundReturn(
    @Body() dto: ProcessReturnRefundDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() req: Request,
  ) {
    const tenant = requireTenantContext();
    return this.returnsFinance.processReturnRefund(
      tenant.merchantId,
      tenant.userId,
      dto,
      key,
      { ipAddress: req.ip, userAgent: req.get('user-agent') },
    );
  }

  @Get('settlements')
  @Permissions('finance:read')
  @ApiOperation({ summary: 'List merchant settlements' })
  listSettlements(@Query() query: FinanceListQueryDto) {
    const tenant = requireTenantContext();
    return this.settlementService.listSettlements(tenant.merchantId, query);
  }

  @Post('settlements')
  @Permissions('finance:manage')
  @ApiOperation({ summary: 'Request a new merchant settlement period' })
  createSettlement(
    @Body() dto: CreateSettlementDto,
    @Headers('idempotency-key') key: string | undefined,
    @Req() req: Request,
  ) {
    const tenant = requireTenantContext();
    return this.settlementService.createSettlement(
      tenant.merchantId,
      tenant.userId,
      dto,
      key,
      { ipAddress: req.ip, userAgent: req.get('user-agent') },
    );
  }

  @Get('settlements/:id/statement')
  @Permissions('finance:read')
  @ApiOperation({ summary: 'Get merchant settlement statement' })
  getStatement(@Param('id', ParseUUIDPipe) id: string) {
    const tenant = requireTenantContext();
    return this.settlementService.getStatement(id, tenant.merchantId);
  }

  @Get('reconciliation')
  @Permissions('finance:read')
  @ApiOperation({ summary: 'Run financial reconciliation for current merchant' })
  reconcile() {
    const tenant = requireTenantContext();
    return this.reconciliation.runReconciliation(tenant.merchantId);
  }
}
