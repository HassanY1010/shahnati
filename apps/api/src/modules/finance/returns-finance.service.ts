import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  JournalReferenceType,
  PostingDirection,
  ReturnStatus,
  WalletTransactionType,
  type Prisma,
} from '@prisma/client';
import Decimal from 'decimal.js';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import type { ProcessReturnRefundDto } from './dto/finance.dto';
import { LedgerService } from './ledger.service';

@Injectable()
export class ReturnsFinanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly auditService: AuditService,
  ) {}

  async processReturnRefund(
    merchantId: string,
    actorUserId: string,
    dto: ProcessReturnRefundDto,
    idempotencyKey: string | undefined,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const effectiveKey = idempotencyKey ?? `ret-refund:${dto.returnRequestId}`;

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.returnRefund.findUnique({
        where: { returnRequestId: dto.returnRequestId },
      });
      if (existing) {
        if (existing.merchantId !== merchantId) {
          throw new NotFoundException('Return request not found');
        }
        throw new ConflictException('Refund already processed for this return request');
      }

      const ret = await tx.returnRequest.findFirst({
        where: { id: dto.returnRequestId, merchantId },
        include: { originalShipment: true },
      });
      if (!ret) {
        throw new NotFoundException('Return request not found');
      }

      if (ret.status !== ReturnStatus.INSPECTED && ret.status !== ReturnStatus.COMPLETED) {
        throw new BadRequestException(
          `Return refund is only allowed after inspection (status=${ret.status})`,
        );
      }

      const shipFin = await tx.shipmentFinancialRecord.findUnique({
        where: { shipmentId: ret.originalShipmentId },
      });
      const maxRefundable = shipFin
        ? new Decimal(shipFin.merchantCharge.toString())
        : new Decimal(ret.originalShipment.shippingCost.toString());

      const refundDec = dto.refundAmount ? new Decimal(dto.refundAmount) : maxRefundable;
      if (!refundDec.isFinite() || refundDec.lte(0)) {
        throw new BadRequestException('Refund amount must be positive');
      }
      if (refundDec.gt(maxRefundable)) {
        throw new BadRequestException(
          `Refund amount (${refundDec.toFixed(2)}) exceeds maximum refundable (${maxRefundable.toFixed(2)})`,
        );
      }

      const refundStr = refundDec.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2);
      const globals = await this.ledger.ensureGlobalAccounts(tx);
      const provisioned = await this.ledger.ensureMerchantProvisioned(merchantId, tx);

      const lockedWallets = await tx.$queryRaw<
        Array<{ id: string; available_balance: Prisma.Decimal }>
      >`SELECT id, available_balance FROM wallets WHERE merchant_id = ${merchantId}::uuid FOR UPDATE`;
      const wallet = lockedWallets[0]!;
      const newBalance = new Decimal(wallet.available_balance.toString())
        .plus(refundDec)
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

      const entry = await this.ledger.postEntry(
        {
          tenantScopeKey: `MERCHANT:${merchantId}`,
          merchantId,
          referenceType: JournalReferenceType.RETURN_REFUND,
          referenceId: ret.id,
          idempotencyKey: effectiveKey,
          currency: 'SAR',
          description: `Return refund for ${ret.returnNumber}`,
          actorUserId,
          postings: [
            {
              accountId: globals['RETURNS_CLEARING:GLOBAL']!,
              direction: PostingDirection.DEBIT,
              amount: refundStr,
            },
            {
              accountId: provisioned.walletLiabilityAccountId,
              direction: PostingDirection.CREDIT,
              amount: refundStr,
            },
          ],
        },
        tx,
      );

      await tx.wallet.update({
        where: { id: wallet.id },
        data: { availableBalance: newBalance.toFixed(2), version: { increment: 1 } },
      });

      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          merchantId,
          journalEntryId: entry.id,
          type: WalletTransactionType.REFUND,
          direction: PostingDirection.CREDIT,
          amount: refundStr,
          balanceAfter: newBalance.toFixed(2),
          currency: 'SAR',
          idempotencyKey: effectiveKey,
          description: `Refund for return ${ret.returnNumber}`,
        },
      });

      const refund = await tx.returnRefund.create({
        data: {
          returnRequestId: ret.id,
          merchantId,
          refundAmount: refundStr,
          currency: 'SAR',
          journalEntryId: entry.id,
          idempotencyKey: effectiveKey,
          createdByUserId: actorUserId,
        },
      });

      await this.auditService.record(
        {
          actorUserId,
          merchantId,
          action: 'RETURN_REFUND_PROCESSED',
          entityType: 'ReturnRefund',
          entityId: refund.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { returnRequestId: ret.id, refundAmount: refundStr },
        },
        tx,
      );

      return refund;
    });
  }
}
