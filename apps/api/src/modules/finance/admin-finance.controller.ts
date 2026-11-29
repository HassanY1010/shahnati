import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentUser, Permissions, Roles } from '../../common/decorators/auth.decorators';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { CodService } from './cod.service';
import {
  CreateReversalDto,
  FinanceListQueryDto,
  PaySettlementDto,
  RecordCodRemittanceDto,
  RejectSettlementDto,
} from './dto/finance.dto';
import { LedgerService } from './ledger.service';
import { ReconciliationService } from './reconciliation.service';
import { SettlementService } from './settlement.service';

@ApiTags('Finance (Platform Admin)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RbacGuard)
@Roles('SUPER_ADMIN')
@Controller('admin/finance')
export class AdminFinanceController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledgerService: LedgerService,
    private readonly codService: CodService,
    private readonly settlementService: SettlementService,
    private readonly reconciliation: ReconciliationService,
  ) {}

  @Get('accounts')
  @Permissions('admin:finance:read')
  @ApiOperation({ summary: 'List platform and merchant ledger accounts' })
  listAccounts() {
    return this.prisma.ledgerAccount.findMany({ orderBy: { accountKey: 'asc' } });
  }

  @Get('wallets')
  @Permissions('admin:finance:read')
  @ApiOperation({ summary: 'List all merchant wallet balances' })
  listWallets() {
    return this.prisma.wallet.findMany({
      include: { merchant: { select: { id: true, name: true } } },
      orderBy: { updatedAt: 'desc' },
    });
  }

  @Get('ledger/entries')
  @Permissions('admin:finance:read')
  @ApiOperation({ summary: 'List all platform journal entries' })
  async listEntries(@Query() query: FinanceListQueryDto) {
    const skip = (query.page - 1) * query.limit;
    const where = query.merchantId ? { merchantId: query.merchantId } : {};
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

  @Post('ledger/entries/:id/reverse')
  @Permissions('admin:finance:manage')
  @ApiOperation({ summary: 'Post a reversal entry for an existing journal entry' })
  reverseEntry(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateReversalDto,
    @CurrentUser() adminUser: { userId: string },
    @Req() req: Request,
  ) {
    return this.ledgerService.reverseEntry(id, adminUser.userId, dto.reason, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Get('cod')
  @Permissions('admin:finance:read')
  @ApiOperation({ summary: 'List all COD collections' })
  listCod(@Query() query: FinanceListQueryDto) {
    return this.codService.listCodCollections(query.merchantId, query);
  }

  @Post('cod/remittances')
  @Permissions('admin:finance:manage')
  @ApiOperation({ summary: 'Record a carrier COD remittance batch' })
  recordRemittance(
    @Body() dto: RecordCodRemittanceDto,
    @CurrentUser() adminUser: { userId: string },
    @Req() req: Request,
  ) {
    return this.codService.recordRemittance(adminUser.userId, dto, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Get('settlements')
  @Permissions('admin:finance:read')
  @ApiOperation({ summary: 'List all platform settlements' })
  listSettlements(@Query() query: FinanceListQueryDto) {
    return this.settlementService.listSettlements(query.merchantId, query);
  }

  @Post('settlements/:id/approve')
  @Permissions('admin:finance:manage')
  @ApiOperation({ summary: 'Approve a pending settlement' })
  approveSettlement(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() adminUser: { userId: string },
    @Req() req: Request,
  ) {
    return this.settlementService.approveSettlement(id, adminUser.userId, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Post('settlements/:id/pay')
  @Permissions('admin:finance:manage')
  @ApiOperation({ summary: 'Mark an approved settlement as paid with payment reference' })
  paySettlement(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PaySettlementDto,
    @CurrentUser() adminUser: { userId: string },
    @Req() req: Request,
  ) {
    return this.settlementService.paySettlement(id, adminUser.userId, dto, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Post('settlements/:id/reject')
  @Permissions('admin:finance:manage')
  @ApiOperation({ summary: 'Reject a settlement and release reserved balance' })
  rejectSettlement(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectSettlementDto,
    @CurrentUser() adminUser: { userId: string },
    @Req() req: Request,
  ) {
    return this.settlementService.rejectSettlement(id, adminUser.userId, dto, {
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
    });
  }

  @Get('reconciliation')
  @Permissions('admin:finance:read')
  @ApiOperation({ summary: 'Run platform-wide financial reconciliation' })
  reconcile(@Query('merchantId') merchantId?: string) {
    return this.reconciliation.runReconciliation(merchantId);
  }
}
