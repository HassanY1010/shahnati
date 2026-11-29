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
  WalletTransactionType,
  type Prisma,
} from '@prisma/client';
import Decimal from 'decimal.js';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import type { FinanceListQueryDto, WalletTopupDto } from './dto/finance.dto';
import { LedgerService } from './ledger.service';

@Injectable()
export class WalletService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly auditService: AuditService,
  ) {}

  async getWalletSummary(merchantId: string) {
    const { wallet } = await this.ledger.ensureMerchantProvisioned(merchantId);
    return wallet;
  }

  async listTransactions(merchantId: string, query: FinanceListQueryDto) {
    const skip = (query.page - 1) * query.limit;
    const where: Prisma.WalletTransactionWhereInput = {
      merchantId,
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: new Date(query.to) } : {}),
            },
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.walletTransaction.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.walletTransaction.count({ where }),
    ]);

    return { items, total, page: query.page, limit: query.limit };
  }

  async topupWallet(
    merchantId: string,
    actorUserId: string,
    dto: WalletTopupDto,
    idempotencyKey: string | undefined,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const amountDec = new Decimal(dto.amount);
    if (!amountDec.isFinite() || amountDec.lte(0)) {
      throw new BadRequestException('Top-up amount must be greater than zero');
    }
    const amountStr = amountDec.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2);
    const effectiveKey = dto.idempotencyKey ?? idempotencyKey ?? `topup:${Date.now()}:${amountStr}`;

    return this.prisma.$transaction(async (tx) => {
      const existingTx = await tx.walletTransaction.findUnique({
        where: { merchantId_idempotencyKey: { merchantId, idempotencyKey: effectiveKey } },
      });
      if (existingTx) {
        return existingTx;
      }

      const globals = await this.ledger.ensureGlobalAccounts(tx);
      const provisioned = await this.ledger.ensureMerchantProvisioned(merchantId, tx);

      const lockedWallets = await tx.$queryRaw<
        Array<{ id: string; available_balance: Prisma.Decimal }>
      >`SELECT id, available_balance FROM wallets WHERE merchant_id = ${merchantId}::uuid FOR UPDATE`;
      const locked = lockedWallets[0];
      if (!locked) {
        throw new NotFoundException('Wallet not found');
      }

      const newBalance = new Decimal(locked.available_balance.toString())
        .plus(amountDec)
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

      const entry = await this.ledger.postEntry(
        {
          tenantScopeKey: `MERCHANT:${merchantId}`,
          merchantId,
          referenceType: JournalReferenceType.WALLET_TOPUP,
          referenceId: locked.id,
          idempotencyKey: effectiveKey,
          currency: 'SAR',
          description: dto.description ?? 'Merchant wallet top-up',
          actorUserId,
          postings: [
            {
              accountId: globals['PLATFORM_BANK_CLEARING:GLOBAL']!,
              direction: PostingDirection.DEBIT,
              amount: amountStr,
            },
            {
              accountId: provisioned.walletLiabilityAccountId,
              direction: PostingDirection.CREDIT,
              amount: amountStr,
            },
          ],
        },
        tx,
      );

      await tx.wallet.update({
        where: { id: locked.id },
        data: {
          availableBalance: newBalance.toFixed(2),
          version: { increment: 1 },
        },
      });

      const walletTx = await tx.walletTransaction.create({
        data: {
          walletId: locked.id,
          merchantId,
          journalEntryId: entry.id,
          type: WalletTransactionType.TOPUP,
          direction: PostingDirection.CREDIT,
          amount: amountStr,
          balanceAfter: newBalance.toFixed(2),
          currency: 'SAR',
          idempotencyKey: effectiveKey,
          description: dto.description ?? 'Merchant wallet top-up',
        },
      });

      await this.auditService.record(
        {
          actorUserId,
          merchantId,
          action: 'WALLET_TOPPED_UP',
          entityType: 'WalletTransaction',
          entityId: walletTx.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { amount: amountStr, balanceAfter: newBalance.toFixed(2) },
        },
        tx,
      );

      return walletTx;
    });
  }

  async chargeShipment(
    merchantId: string,
    shipmentId: string,
    actorUserId: string,
    idempotencyKey: string | undefined,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const effectiveKey = idempotencyKey ?? `ship-charge:${shipmentId}`;

    return this.prisma.$transaction(async (tx) => {
      const existingRecord = await tx.shipmentFinancialRecord.findUnique({
        where: { shipmentId },
      });
      if (existingRecord) {
        if (existingRecord.merchantId !== merchantId) {
          throw new NotFoundException('Shipment not found');
        }
        return existingRecord;
      }

      const shipment = await tx.shipment.findFirst({
        where: { id: shipmentId, merchantId },
        include: { carrier: true },
      });
      if (!shipment) {
        throw new NotFoundException('Shipment not found');
      }

      const quote = await tx.shippingQuote.findUnique({
        where: { id: shipment.shippingQuoteId },
      });
      if (!quote) {
        throw new NotFoundException('Shipping quote not found');
      }

      // Server-side financial breakdown using Decimal (never trust client-submitted fees)
      const quoteEstimate = new Decimal(quote.totalPrice.toString());
      const merchantCharge = new Decimal(shipment.shippingCost.toString());
      const vatLiability = new Decimal(quote.vatAmount.toString());
      const baseCarrierCost = new Decimal(quote.basePrice.toString())
        .mul('0.80')
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
      const netExVat = merchantCharge.minus(vatLiability);
      const platformRevenue = Decimal.max(new Decimal('0.01'), netExVat.minus(baseCarrierCost))
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
      const actualCarrierCost = netExVat
        .minus(platformRevenue)
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

      const globals = await this.ledger.ensureGlobalAccounts(tx);
      const provisioned = await this.ledger.ensureMerchantProvisioned(merchantId, tx);
      const carrierPayable = await this.ledger.ensureCarrierPayableAccount(
        shipment.carrierId,
        shipment.carrier.code,
        tx,
      );

      const lockedWallets = await tx.$queryRaw<
        Array<{ id: string; available_balance: Prisma.Decimal }>
      >`SELECT id, available_balance FROM wallets WHERE merchant_id = ${merchantId}::uuid FOR UPDATE`;
      const locked = lockedWallets[0];
      if (!locked) {
        throw new NotFoundException('Wallet not found');
      }

      const currentAvailable = new Decimal(locked.available_balance.toString());
      if (currentAvailable.lt(merchantCharge)) {
        throw new UnprocessableEntityException({
          code: 'INSUFFICIENT_BALANCE',
          message: `Insufficient wallet balance: available=${currentAvailable.toFixed(2)}, required=${merchantCharge.toFixed(2)}`,
        });
      }

      const newBalance = currentAvailable
        .minus(merchantCharge)
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

      const postings: Array<{
        accountId: string;
        direction: PostingDirection;
        amount: string;
      }> = [
        {
          accountId: provisioned.walletLiabilityAccountId,
          direction: PostingDirection.DEBIT,
          amount: merchantCharge.toFixed(2),
        },
        {
          accountId: platformRevenue.gt(0)
            ? globals['PLATFORM_SHIPPING_REVENUE:GLOBAL']!
            : carrierPayable.id,
          direction: PostingDirection.CREDIT,
          amount: platformRevenue.toFixed(2),
        },
      ];

      if (actualCarrierCost.gt(0)) {
        postings.push({
          accountId: carrierPayable.id,
          direction: PostingDirection.CREDIT,
          amount: actualCarrierCost.toFixed(2),
        });
      }
      if (vatLiability.gt(0)) {
        postings.push({
          accountId: globals['VAT_PAYABLE:GLOBAL']!,
          direction: PostingDirection.CREDIT,
          amount: vatLiability.toFixed(2),
        });
      }

      const entry = await this.ledger.postEntry(
        {
          tenantScopeKey: `MERCHANT:${merchantId}`,
          merchantId,
          referenceType: JournalReferenceType.SHIPMENT_CHARGE,
          referenceId: shipment.id,
          idempotencyKey: effectiveKey,
          currency: shipment.currency,
          description: `Shipping charge for ${shipment.internalShipmentNumber}`,
          actorUserId,
          postings,
        },
        tx,
      );

      await tx.wallet.update({
        where: { id: locked.id },
        data: {
          availableBalance: newBalance.toFixed(2),
          version: { increment: 1 },
        },
      });

      await tx.walletTransaction.create({
        data: {
          walletId: locked.id,
          merchantId,
          journalEntryId: entry.id,
          type: WalletTransactionType.SHIPMENT_CHARGE,
          direction: PostingDirection.DEBIT,
          amount: merchantCharge.toFixed(2),
          balanceAfter: newBalance.toFixed(2),
          currency: shipment.currency,
          idempotencyKey: effectiveKey,
          description: `Shipping charge for ${shipment.internalShipmentNumber}`,
        },
      });

      const record = await tx.shipmentFinancialRecord.create({
        data: {
          shipmentId: shipment.id,
          merchantId,
          quoteEstimate: quoteEstimate.toFixed(2),
          actualCarrierCost: actualCarrierCost.toFixed(2),
          merchantCharge: merchantCharge.toFixed(2),
          platformRevenue: platformRevenue.toFixed(2),
          vatLiability: vatLiability.toFixed(2),
          currency: shipment.currency,
          journalEntryId: entry.id,
        },
      });

      await this.auditService.record(
        {
          actorUserId,
          merchantId,
          action: 'SHIPMENT_CHARGED',
          entityType: 'ShipmentFinancialRecord',
          entityId: record.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: {
            shipmentId: shipment.id,
            merchantCharge: merchantCharge.toFixed(2),
            vatLiability: vatLiability.toFixed(2),
          },
        },
        tx,
      );

      return record;
    });
  }

  async debitAvailableAtomic(
    merchantId: string,
    amount: string,
    idempotencyKey: string,
    description: string,
    actorUserId: string,
    tx: Prisma.TransactionClient,
  ) {
    const amt = new Decimal(amount);
    if (!amt.isFinite() || amt.lte(0)) {
      throw new BadRequestException('Debit amount must be positive');
    }

    const existing = await tx.walletTransaction.findUnique({
      where: { merchantId_idempotencyKey: { merchantId, idempotencyKey } },
    });
    if (existing) {
      throw new ConflictException('Duplicate debit idempotency key');
    }

    const lockedWallets = await tx.$queryRaw<
      Array<{ id: string; available_balance: Prisma.Decimal }>
    >`SELECT id, available_balance FROM wallets WHERE merchant_id = ${merchantId}::uuid FOR UPDATE`;
    const locked = lockedWallets[0];
    if (!locked) {
      throw new NotFoundException('Wallet not found');
    }

    const available = new Decimal(locked.available_balance.toString());
    if (available.lt(amt)) {
      throw new UnprocessableEntityException({
        code: 'INSUFFICIENT_BALANCE',
        message: 'Insufficient wallet available balance',
      });
    }

    const newBalance = available.minus(amt).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    const globals = await this.ledger.ensureGlobalAccounts(tx);
    const provisioned = await this.ledger.ensureMerchantProvisioned(merchantId, tx);

    const entry = await this.ledger.postEntry(
      {
        tenantScopeKey: `MERCHANT:${merchantId}`,
        merchantId,
        referenceType: JournalReferenceType.ADJUSTMENT,
        referenceId: locked.id,
        idempotencyKey,
        currency: 'SAR',
        description,
        actorUserId,
        postings: [
          {
            accountId: provisioned.walletLiabilityAccountId,
            direction: PostingDirection.DEBIT,
            amount: amt.toFixed(2),
          },
          {
            accountId: globals['PLATFORM_BANK_CLEARING:GLOBAL']!,
            direction: PostingDirection.CREDIT,
            amount: amt.toFixed(2),
          },
        ],
      },
      tx,
    );

    await tx.wallet.update({
      where: { id: locked.id },
      data: { availableBalance: newBalance.toFixed(2), version: { increment: 1 } },
    });

    return tx.walletTransaction.create({
      data: {
        walletId: locked.id,
        merchantId,
        journalEntryId: entry.id,
        type: WalletTransactionType.PAYOUT,
        direction: PostingDirection.DEBIT,
        amount: amt.toFixed(2),
        balanceAfter: newBalance.toFixed(2),
        currency: 'SAR',
        idempotencyKey,
        description,
      },
    });
  }
}
