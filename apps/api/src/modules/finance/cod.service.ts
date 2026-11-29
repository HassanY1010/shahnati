import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CodStatus,
  JournalReferenceType,
  PaymentMethod,
  PostingDirection,
  WalletTransactionType,
  type Prisma,
} from '@prisma/client';
import Decimal from 'decimal.js';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';
import type {
  FinanceListQueryDto,
  RecordCodCollectionDto,
  RecordCodRemittanceDto,
} from './dto/finance.dto';
import { LedgerService } from './ledger.service';

@Injectable()
export class CodService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
    private readonly auditService: AuditService,
  ) {}

  async listCodCollections(merchantId: string | undefined, query: FinanceListQueryDto) {
    const skip = (query.page - 1) * query.limit;
    const where: Prisma.CodCollectionWhereInput = {
      ...(merchantId ? { merchantId } : {}),
      ...(query.status ? { status: query.status as CodStatus } : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.codCollection.findMany({
        where,
        skip,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.codCollection.count({ where }),
    ]);

    return { items, total, page: query.page, limit: query.limit };
  }

  async recordCollection(
    merchantId: string,
    actorUserId: string,
    dto: RecordCodCollectionDto,
    idempotencyKey: string | undefined,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const collectedDec = new Decimal(dto.collectedAmount);
    if (!collectedDec.isFinite() || collectedDec.lte(0)) {
      throw new BadRequestException('Collected COD amount must be greater than zero');
    }
    const collectedStr = collectedDec.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2);
    const effectiveKey = idempotencyKey ?? `cod-collect:${dto.shipmentId}`;

    return this.prisma.$transaction(async (tx) => {
      const shipment = await tx.shipment.findFirst({
        where: { id: dto.shipmentId, merchantId },
      });
      if (!shipment) {
        throw new NotFoundException('Shipment not found');
      }
      if (shipment.paymentType !== PaymentMethod.COD) {
        throw new BadRequestException('Shipment is not a COD shipment');
      }

      const order = await tx.order.findUniqueOrThrow({
        where: { id: shipment.orderId },
      });
      const expectedDec = new Decimal(order.totalAmount.toString());

      const existing = await tx.codCollection.findUnique({
        where: { shipmentId: shipment.id },
      });
      if (existing && existing.status !== CodStatus.PENDING) {
        if (existing.idempotencyKey === effectiveKey) {
          return existing;
        }
        throw new ConflictException('COD collection has already been recorded for this shipment');
      }

      if (!collectedDec.eq(expectedDec)) {
        throw new BadRequestException(
          `Collected COD (${collectedStr}) does not match expected order COD (${expectedDec.toFixed(2)})`,
        );
      }

      const globals = await this.ledger.ensureGlobalAccounts(tx);
      const provisioned = await this.ledger.ensureMerchantProvisioned(merchantId, tx);

      const lockedWallets = await tx.$queryRaw<
        Array<{ id: string; available_balance: Prisma.Decimal; pending_cod_balance: Prisma.Decimal }>
      >`SELECT id, available_balance, pending_cod_balance FROM wallets WHERE merchant_id = ${merchantId}::uuid FOR UPDATE`;
      const locked = lockedWallets[0];
      if (!locked) {
        throw new NotFoundException('Wallet not found');
      }

      const newPendingCod = new Decimal(locked.pending_cod_balance.toString())
        .plus(collectedDec)
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

      const entry = await this.ledger.postEntry(
        {
          tenantScopeKey: `MERCHANT:${merchantId}`,
          merchantId,
          referenceType: JournalReferenceType.COD_COLLECTION,
          referenceId: shipment.id,
          idempotencyKey: effectiveKey,
          currency: shipment.currency,
          description: `COD collected for ${shipment.internalShipmentNumber} (${dto.proofReference})`,
          actorUserId,
          postings: [
            {
              accountId: globals['COD_RECEIVABLE:GLOBAL']!,
              direction: PostingDirection.DEBIT,
              amount: collectedStr,
            },
            {
              accountId: provisioned.codPendingAccountId,
              direction: PostingDirection.CREDIT,
              amount: collectedStr,
            },
          ],
        },
        tx,
      );

      await tx.wallet.update({
        where: { id: locked.id },
        data: {
          pendingCodBalance: newPendingCod.toFixed(2),
          version: { increment: 1 },
        },
      });

      await tx.walletTransaction.create({
        data: {
          walletId: locked.id,
          merchantId,
          journalEntryId: entry.id,
          type: WalletTransactionType.COD_PENDING,
          direction: PostingDirection.CREDIT,
          amount: collectedStr,
          balanceAfter: locked.available_balance.toFixed(2),
          currency: shipment.currency,
          idempotencyKey: effectiveKey,
          description: `COD pending remittance for ${shipment.internalShipmentNumber}`,
        },
      });

      const collection = await tx.codCollection.upsert({
        where: { shipmentId: shipment.id },
        update: {
          collectedAmount: collectedStr,
          status: CodStatus.COLLECTED,
          source: dto.source,
          proofReference: dto.proofReference,
          collectedAt: new Date(),
          journalEntryId: entry.id,
          idempotencyKey: effectiveKey,
        },
        create: {
          merchantId,
          shipmentId: shipment.id,
          orderId: shipment.orderId,
          carrierId: shipment.carrierId,
          expectedAmount: expectedDec.toFixed(2),
          collectedAmount: collectedStr,
          remittedAmount: '0.00',
          currency: shipment.currency,
          status: CodStatus.COLLECTED,
          source: dto.source,
          proofReference: dto.proofReference,
          collectedAt: new Date(),
          journalEntryId: entry.id,
          idempotencyKey: effectiveKey,
        },
      });

      await this.auditService.record(
        {
          actorUserId,
          merchantId,
          action: 'COD_COLLECTED',
          entityType: 'CodCollection',
          entityId: collection.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: {
            shipmentId: shipment.id,
            collectedAmount: collectedStr,
            proofReference: dto.proofReference,
          },
        },
        tx,
      );

      return collection;
    });
  }

  async recordRemittance(
    actorUserId: string,
    dto: RecordCodRemittanceDto,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const existingRemittance = await tx.codRemittance.findUnique({
        where: { remittanceReference: dto.remittanceReference },
        include: { items: true },
      });
      if (existingRemittance) {
        return existingRemittance;
      }

      const globals = await this.ledger.ensureGlobalAccounts(tx);
      let totalRemitted = new Decimal(0);
      const processedItems: Array<{ codCollectionId: string; amount: string }> = [];

      for (const item of dto.items) {
        const amt = new Decimal(item.amount);
        if (!amt.isFinite() || amt.lte(0)) {
          throw new BadRequestException('Remittance item amount must be greater than zero');
        }

        const lockedCols = await tx.$queryRaw<
          Array<{
            id: string;
            merchant_id: string;
            carrier_id: string;
            collected_amount: Prisma.Decimal | null;
            remitted_amount: Prisma.Decimal;
            status: CodStatus;
          }>
        >`SELECT id, merchant_id, carrier_id, collected_amount, remitted_amount, status FROM cod_collections WHERE id = ${item.codCollectionId}::uuid FOR UPDATE`;

        const col = lockedCols[0];
        if (!col) {
          throw new NotFoundException(`COD collection ${item.codCollectionId} not found`);
        }
        if (col.carrier_id !== dto.carrierId) {
          throw new BadRequestException('COD collection does not belong to specified carrier');
        }
        if (!col.collected_amount) {
          throw new BadRequestException('Cannot remit COD before collection is confirmed');
        }

        const collected = new Decimal(col.collected_amount.toString());
        const alreadyRemitted = new Decimal(col.remitted_amount.toString());
        const remaining = collected.minus(alreadyRemitted);

        if (amt.gt(remaining)) {
          throw new ConflictException(
            `Remittance amount (${amt.toFixed(2)}) exceeds remaining unremitted COD (${remaining.toFixed(2)})`,
          );
        }

        const newRemitted = alreadyRemitted.plus(amt).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
        const nextStatus = newRemitted.eq(collected)
          ? CodStatus.REMITTED
          : CodStatus.PARTIALLY_REMITTED;

        const provisioned = await this.ledger.ensureMerchantProvisioned(col.merchant_id, tx);
        const lockedWallets = await tx.$queryRaw<
          Array<{ id: string; available_balance: Prisma.Decimal; pending_cod_balance: Prisma.Decimal }>
        >`SELECT id, available_balance, pending_cod_balance FROM wallets WHERE merchant_id = ${col.merchant_id}::uuid FOR UPDATE`;
        const wallet = lockedWallets[0]!;

        const newPending = Decimal.max(
          0,
          new Decimal(wallet.pending_cod_balance.toString()).minus(amt),
        ).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
        const newAvailable = new Decimal(wallet.available_balance.toString())
          .plus(amt)
          .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

        const amtStr = amt.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2);
        const entry = await this.ledger.postEntry(
          {
            tenantScopeKey: `MERCHANT:${col.merchant_id}`,
            merchantId: col.merchant_id,
            referenceType: JournalReferenceType.COD_REMITTANCE,
            referenceId: col.id,
            idempotencyKey: `remit:${dto.remittanceReference}:${col.id}`,
            currency: 'SAR',
            description: `COD remittance ${dto.remittanceReference} for collection ${col.id}`,
            actorUserId,
            postings: [
              {
                accountId: globals['PLATFORM_BANK_CLEARING:GLOBAL']!,
                direction: PostingDirection.DEBIT,
                amount: amtStr,
              },
              {
                accountId: globals['COD_RECEIVABLE:GLOBAL']!,
                direction: PostingDirection.CREDIT,
                amount: amtStr,
              },
              {
                accountId: provisioned.codPendingAccountId,
                direction: PostingDirection.DEBIT,
                amount: amtStr,
              },
              {
                accountId: provisioned.walletLiabilityAccountId,
                direction: PostingDirection.CREDIT,
                amount: amtStr,
              },
            ],
          },
          tx,
        );

        await tx.wallet.update({
          where: { id: wallet.id },
          data: {
            pendingCodBalance: newPending.toFixed(2),
            availableBalance: newAvailable.toFixed(2),
            version: { increment: 1 },
          },
        });

        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            merchantId: col.merchant_id,
            journalEntryId: entry.id,
            type: WalletTransactionType.COD_SETTLED,
            direction: PostingDirection.CREDIT,
            amount: amtStr,
            balanceAfter: newAvailable.toFixed(2),
            currency: 'SAR',
            idempotencyKey: `remit:${dto.remittanceReference}:${col.id}`,
            description: `COD remitted (${dto.remittanceReference})`,
          },
        });

        await tx.codCollection.update({
          where: { id: col.id },
          data: {
            remittedAmount: newRemitted.toFixed(2),
            status: nextStatus,
          },
        });

        totalRemitted = totalRemitted.plus(amt);
        processedItems.push({ codCollectionId: col.id, amount: amtStr });
      }

      const remittance = await tx.codRemittance.create({
        data: {
          carrierId: dto.carrierId,
          remittanceReference: dto.remittanceReference,
          totalAmount: totalRemitted.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2),
          currency: 'SAR',
          recordedByUserId: actorUserId,
          notes: dto.notes ?? null,
          items: { create: processedItems },
        },
        include: { items: true },
      });

      await this.auditService.record(
        {
          actorUserId,
          action: 'COD_REMITTANCE_RECORDED',
          entityType: 'CodRemittance',
          entityId: remittance.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: {
            remittanceReference: dto.remittanceReference,
            totalAmount: remittance.totalAmount.toString(),
          },
        },
        tx,
      );

      return remittance;
    });
  }
}
