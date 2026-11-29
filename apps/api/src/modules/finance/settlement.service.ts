import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  JournalReferenceType,
  PostingDirection,
  SettlementStatus,
  WalletTransactionType,
  type Prisma,
} from '@prisma/client';
import Decimal from 'decimal.js';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import type {
  CreateSettlementDto,
  FinanceListQueryDto,
  PaySettlementDto,
  RejectSettlementDto,
} from './dto/finance.dto';
import { LedgerService } from './ledger.service';

@Injectable()
export class SettlementService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly auditService: AuditService,
  ) {}

  async listSettlements(merchantId: string | undefined, query: FinanceListQueryDto) {
    const skip = (query.page - 1) * query.limit;
    const where: Prisma.SettlementWhereInput = {
      ...(merchantId ? { merchantId } : {}),
      ...(query.status ? { status: query.status as SettlementStatus } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.settlement.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        include: { items: true },
      }),
      this.prisma.settlement.count({ where }),
    ]);

    return { items, total, page: query.page, limit: query.limit };
  }

  async getStatement(settlementId: string, merchantId?: string) {
    const settlement = await this.prisma.settlement.findFirst({
      where: {
        id: settlementId,
        ...(merchantId ? { merchantId } : {}),
      },
      include: {
        items: true,
        merchant: { select: { id: true, name: true } },
      },
    });
    if (!settlement) {
      throw new NotFoundException('Settlement not found');
    }
    return settlement;
  }

  async createSettlement(
    merchantId: string,
    actorUserId: string,
    dto: CreateSettlementDto,
    idempotencyKey: string | undefined,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const periodStart = new Date(dto.periodStart);
    const periodEnd = new Date(dto.periodEnd);
    if (periodEnd <= periodStart) {
      throw new BadRequestException('periodEnd must be after periodStart');
    }

    return this.prisma.$transaction(async (tx) => {
      if (idempotencyKey) {
        const existing = await tx.settlement.findUnique({
          where: { merchantId_idempotencyKey: { merchantId, idempotencyKey } },
          include: { items: true },
        });
        if (existing) {
          return existing;
        }
      }

      await this.ledger.ensureMerchantProvisioned(merchantId, tx);

      const lockedWallets = await tx.$queryRaw<
        Array<{ id: string; available_balance: Prisma.Decimal; reserved_balance: Prisma.Decimal }>
      >`SELECT id, available_balance, reserved_balance FROM wallets WHERE merchant_id = ${merchantId}::uuid FOR UPDATE`;
      const wallet = lockedWallets[0]!;

      const eligibleTxs = await tx.walletTransaction.findMany({
        where: {
          merchantId,
          createdAt: { gte: periodStart, lte: periodEnd },
          settlementItem: null,
          type: {
            in: [
              WalletTransactionType.TOPUP,
              WalletTransactionType.COD_SETTLED,
              WalletTransactionType.REFUND,
              WalletTransactionType.SHIPMENT_CHARGE,
            ],
          },
        },
        orderBy: { createdAt: 'asc' },
      });

      if (eligibleTxs.length === 0) {
        throw new BadRequestException('No unsettled transactions found in the selected period');
      }

      let grossCredits = new Decimal(0);
      let totalDeductions = new Decimal(0);

      for (const wtx of eligibleTxs) {
        if (wtx.direction === PostingDirection.CREDIT) {
          grossCredits = grossCredits.plus(wtx.amount.toString());
        } else {
          totalDeductions = totalDeductions.plus(wtx.amount.toString());
        }
      }

      const available = new Decimal(wallet.available_balance.toString());
      const netPayout = grossCredits.minus(totalDeductions).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
      if (netPayout.lte(0)) {
        throw new BadRequestException('Net settlement payout must be positive');
      }
      if (available.lt(netPayout)) {
        throw new UnprocessableEntityException({
          code: 'INSUFFICIENT_BALANCE',
          message: `Insufficient available balance (${available.toFixed(2)}) for settlement (${netPayout.toFixed(2)})`,
        });
      }

      const newAvailable = available.minus(netPayout).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
      const newReserved = new Decimal(wallet.reserved_balance.toString())
        .plus(netPayout)
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

      const settlementNumber = `STL-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString('hex').toUpperCase()}`;

      await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          availableBalance: newAvailable.toFixed(2),
          reservedBalance: newReserved.toFixed(2),
          version: { increment: 1 },
        },
      });

      const settlement = await tx.settlement.create({
        data: {
          merchantId,
          settlementNumber,
          periodStart,
          periodEnd,
          openingBalance: available.toFixed(2),
          grossCredits: grossCredits.toFixed(2),
          totalDeductions: totalDeductions.toFixed(2),
          netPayoutAmount: netPayout.toFixed(2),
          closingBalance: newAvailable.toFixed(2),
          currency: 'SAR',
          status: SettlementStatus.PENDING_APPROVAL,
          createdByUserId: actorUserId,
          idempotencyKey: idempotencyKey ?? null,
          notes: dto.notes ?? null,
          items: {
            create: eligibleTxs.map((wtx) => ({
              walletTransactionId: wtx.id,
              type: wtx.type,
              amount: wtx.amount.toString(),
              description: wtx.description,
            })),
          },
        },
        include: { items: true },
      });

      await this.auditService.record(
        {
          actorUserId,
          merchantId,
          action: 'SETTLEMENT_CREATED',
          entityType: 'Settlement',
          entityId: settlement.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { settlementNumber, netPayoutAmount: netPayout.toFixed(2) },
        },
        tx,
      );

      return settlement;
    });
  }

  async approveSettlement(
    settlementId: string,
    adminUserId: string,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<Array<{ id: string; merchant_id: string; status: SettlementStatus }>>`
        SELECT id, merchant_id, status FROM settlements WHERE id = ${settlementId}::uuid FOR UPDATE
      `;
      const row = rows[0];
      if (!row) {
        throw new NotFoundException('Settlement not found');
      }
      if (row.status !== SettlementStatus.PENDING_APPROVAL) {
        throw new ConflictException(`Cannot approve settlement in status ${row.status}`);
      }

      const updated = await tx.settlement.update({
        where: { id: row.id },
        data: {
          status: SettlementStatus.APPROVED,
          approvedByUserId: adminUserId,
          approvedAt: new Date(),
        },
        include: { items: true },
      });

      await this.auditService.record(
        {
          actorUserId: adminUserId,
          merchantId: row.merchant_id,
          action: 'SETTLEMENT_APPROVED',
          entityType: 'Settlement',
          entityId: row.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx,
      );

      return updated;
    });
  }

  async paySettlement(
    settlementId: string,
    adminUserId: string,
    dto: PaySettlementDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<
        Array<{
          id: string;
          merchant_id: string;
          settlement_number: string;
          net_payout_amount: Prisma.Decimal;
          status: SettlementStatus;
        }>
      >`SELECT id, merchant_id, settlement_number, net_payout_amount, status FROM settlements WHERE id = ${settlementId}::uuid FOR UPDATE`;
      const row = rows[0];
      if (!row) {
        throw new NotFoundException('Settlement not found');
      }
      if (row.status !== SettlementStatus.APPROVED) {
        throw new ConflictException(`Settlement must be APPROVED before payment (status=${row.status})`);
      }

      const payoutDec = new Decimal(row.net_payout_amount.toString());
      const globals = await this.ledger.ensureGlobalAccounts(tx);
      const provisioned = await this.ledger.ensureMerchantProvisioned(row.merchant_id, tx);

      const lockedWallets = await tx.$queryRaw<
        Array<{ id: string; available_balance: Prisma.Decimal; reserved_balance: Prisma.Decimal }>
      >`SELECT id, available_balance, reserved_balance FROM wallets WHERE merchant_id = ${row.merchant_id}::uuid FOR UPDATE`;
      const wallet = lockedWallets[0]!;
      const reserved = new Decimal(wallet.reserved_balance.toString());
      if (reserved.lt(payoutDec)) {
        throw new UnprocessableEntityException('Reserved balance is less than settlement payout');
      }

      const newReserved = reserved.minus(payoutDec).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
      const entry = await this.ledger.postEntry(
        {
          tenantScopeKey: `MERCHANT:${row.merchant_id}`,
          merchantId: row.merchant_id,
          referenceType: JournalReferenceType.SETTLEMENT_PAYOUT,
          referenceId: row.id,
          idempotencyKey: `stl-pay:${row.id}`,
          currency: 'SAR',
          description: `Settlement payout ${row.settlement_number} (${dto.paymentReference})`,
          actorUserId: adminUserId,
          postings: [
            {
              accountId: provisioned.walletLiabilityAccountId,
              direction: PostingDirection.DEBIT,
              amount: payoutDec.toFixed(2),
            },
            {
              accountId: globals['PLATFORM_BANK_CLEARING:GLOBAL']!,
              direction: PostingDirection.CREDIT,
              amount: payoutDec.toFixed(2),
            },
          ],
        },
        tx,
      );

      await tx.wallet.update({
        where: { id: wallet.id },
        data: { reservedBalance: newReserved.toFixed(2), version: { increment: 1 } },
      });

      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          merchantId: row.merchant_id,
          journalEntryId: entry.id,
          type: WalletTransactionType.PAYOUT,
          direction: PostingDirection.DEBIT,
          amount: payoutDec.toFixed(2),
          balanceAfter: wallet.available_balance.toString(),
          currency: 'SAR',
          idempotencyKey: `stl-pay:${row.id}`,
          description: `Settlement payout ${row.settlement_number}`,
        },
      });

      const paid = await tx.settlement.update({
        where: { id: row.id },
        data: {
          status: SettlementStatus.PAID,
          paymentReference: dto.paymentReference,
          paidAt: new Date(),
          payoutJournalEntryId: entry.id,
        },
        include: { items: true },
      });

      await this.auditService.record(
        {
          actorUserId: adminUserId,
          merchantId: row.merchant_id,
          action: 'SETTLEMENT_PAID',
          entityType: 'Settlement',
          entityId: row.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { paymentReference: dto.paymentReference, amount: payoutDec.toFixed(2) },
        },
        tx,
      );

      return paid;
    });
  }

  async rejectSettlement(
    settlementId: string,
    adminUserId: string,
    dto: RejectSettlementDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<
        Array<{
          id: string;
          merchant_id: string;
          net_payout_amount: Prisma.Decimal;
          status: SettlementStatus;
        }>
      >`SELECT id, merchant_id, net_payout_amount, status FROM settlements WHERE id = ${settlementId}::uuid FOR UPDATE`;
      const row = rows[0];
      if (!row) {
        throw new NotFoundException('Settlement not found');
      }
      if (
        row.status !== SettlementStatus.PENDING_APPROVAL &&
        row.status !== SettlementStatus.APPROVED
      ) {
        throw new ConflictException(`Cannot reject settlement in status ${row.status}`);
      }

      const payoutDec = new Decimal(row.net_payout_amount.toString());
      const lockedWallets = await tx.$queryRaw<
        Array<{ id: string; available_balance: Prisma.Decimal; reserved_balance: Prisma.Decimal }>
      >`SELECT id, available_balance, reserved_balance FROM wallets WHERE merchant_id = ${row.merchant_id}::uuid FOR UPDATE`;
      const wallet = lockedWallets[0]!;

      const newReserved = Decimal.max(
        0,
        new Decimal(wallet.reserved_balance.toString()).minus(payoutDec),
      ).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
      const newAvailable = new Decimal(wallet.available_balance.toString())
        .plus(payoutDec)
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

      await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          availableBalance: newAvailable.toFixed(2),
          reservedBalance: newReserved.toFixed(2),
          version: { increment: 1 },
        },
      });

      const rejected = await tx.settlement.update({
        where: { id: row.id },
        data: {
          status: SettlementStatus.REJECTED,
          notes: dto.reason,
        },
        include: { items: true },
      });

      await this.auditService.record(
        {
          actorUserId: adminUserId,
          merchantId: row.merchant_id,
          action: 'SETTLEMENT_REJECTED',
          entityType: 'Settlement',
          entityId: row.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { reason: dto.reason },
        },
        tx,
      );

      return rejected;
    });
  }
}
