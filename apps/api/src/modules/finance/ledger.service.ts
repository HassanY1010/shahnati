import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  JournalReferenceType,
  LedgerAccountCategory,
  PostingDirection,
  type Prisma,
} from '@prisma/client';
import Decimal from 'decimal.js';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.module';

export interface PostingLineInput {
  accountId: string;
  direction: PostingDirection;
  amount: string;
  currency?: string;
}

@Injectable()
export class LedgerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async ensureGlobalAccounts(tx: Prisma.TransactionClient | PrismaService = this.prisma) {
    const globals: Array<{
      accountKey: string;
      code: string;
      nameAr: string;
      nameEn: string;
      category: LedgerAccountCategory;
      normalBalance: PostingDirection;
    }> = [
      {
        accountKey: 'PLATFORM_SHIPPING_REVENUE:GLOBAL',
        code: '4001',
        nameAr: 'إيرادات الشحن والمنصة',
        nameEn: 'Platform Shipping & Commission Revenue',
        category: LedgerAccountCategory.REVENUE,
        normalBalance: PostingDirection.CREDIT,
      },
      {
        accountKey: 'COD_RECEIVABLE:GLOBAL',
        code: '1101',
        nameAr: 'ذمم تحصيل الدفع عند الاستلام',
        nameEn: 'Carrier COD Receivable',
        category: LedgerAccountCategory.ASSET,
        normalBalance: PostingDirection.DEBIT,
      },
      {
        accountKey: 'PLATFORM_BANK_CLEARING:GLOBAL',
        code: '1001',
        nameAr: 'حساب المقاصة البنكية للمنصة',
        nameEn: 'Platform Bank Clearing',
        category: LedgerAccountCategory.ASSET,
        normalBalance: PostingDirection.DEBIT,
      },
      {
        accountKey: 'VAT_PAYABLE:GLOBAL',
        code: '2101',
        nameAr: 'ضريبة القيمة المضافة المستحقة',
        nameEn: 'VAT Payable',
        category: LedgerAccountCategory.LIABILITY,
        normalBalance: PostingDirection.CREDIT,
      },
      {
        accountKey: 'RETURNS_CLEARING:GLOBAL',
        code: '5101',
        nameAr: 'حساب مقاصة المرتجعات والاسترداد',
        nameEn: 'Returns & Refunds Clearing',
        category: LedgerAccountCategory.EXPENSE,
        normalBalance: PostingDirection.DEBIT,
      },
    ];

    const result: Record<string, string> = {};
    for (const acc of globals) {
      const row = await tx.ledgerAccount.upsert({
        where: { accountKey: acc.accountKey },
        update: {},
        create: { ...acc, currency: 'SAR' },
      });
      result[acc.accountKey] = row.id;
    }
    return result;
  }

  async ensureMerchantProvisioned(
    merchantId: string,
    tx: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    const walletLiability = await tx.ledgerAccount.upsert({
      where: { accountKey: `MERCHANT_WALLET_LIABILITY:${merchantId}` },
      update: {},
      create: {
        accountKey: `MERCHANT_WALLET_LIABILITY:${merchantId}`,
        code: '2001',
        nameAr: 'التزام محفظة التاجر',
        nameEn: 'Merchant Wallet Liability',
        category: LedgerAccountCategory.LIABILITY,
        normalBalance: PostingDirection.CREDIT,
        currency: 'SAR',
        merchantId,
      },
    });

    const codPending = await tx.ledgerAccount.upsert({
      where: { accountKey: `MERCHANT_COD_PENDING:${merchantId}` },
      update: {},
      create: {
        accountKey: `MERCHANT_COD_PENDING:${merchantId}`,
        code: '2002',
        nameAr: 'ذمم الدفع عند الاستلام المعلقة للتاجر',
        nameEn: 'Merchant Pending COD Liability',
        category: LedgerAccountCategory.LIABILITY,
        normalBalance: PostingDirection.CREDIT,
        currency: 'SAR',
        merchantId,
      },
    });

    const wallet = await tx.wallet.upsert({
      where: { merchantId },
      update: {},
      create: {
        merchantId,
        availableBalance: '0.00',
        pendingCodBalance: '0.00',
        reservedBalance: '0.00',
        currency: 'SAR',
      },
    });

    return {
      walletLiabilityAccountId: walletLiability.id,
      codPendingAccountId: codPending.id,
      wallet,
    };
  }

  async ensureCarrierPayableAccount(
    carrierId: string,
    carrierCode: string,
    tx: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    return tx.ledgerAccount.upsert({
      where: { accountKey: `CARRIER_PAYABLE:${carrierId}` },
      update: {},
      create: {
        accountKey: `CARRIER_PAYABLE:${carrierId}`,
        code: `2200-${carrierCode}`,
        nameAr: `مستحقات شركة الشحن (${carrierCode})`,
        nameEn: `Carrier Payable (${carrierCode})`,
        category: LedgerAccountCategory.LIABILITY,
        normalBalance: PostingDirection.CREDIT,
        currency: 'SAR',
        carrierId,
      },
    });
  }

  async postEntry(
    params: {
      tenantScopeKey: string;
      merchantId?: string | null;
      referenceType: JournalReferenceType;
      referenceId: string;
      reversesEntryId?: string | null;
      idempotencyKey: string;
      currency?: string;
      description: string;
      reason?: string;
      actorUserId?: string;
      postings: PostingLineInput[];
    },
    tx: Prisma.TransactionClient,
  ) {
    const currency = params.currency ?? 'SAR';
    if (params.postings.length < 2) {
      throw new BadRequestException('Journal entry requires at least 2 postings');
    }

    const existing = await tx.journalEntry.findUnique({
      where: {
        tenantScopeKey_idempotencyKey: {
          tenantScopeKey: params.tenantScopeKey,
          idempotencyKey: params.idempotencyKey,
        },
      },
      include: { postings: true },
    });
    if (existing) {
      return existing;
    }

    let totalDebits = new Decimal(0);
    let totalCredits = new Decimal(0);

    for (const line of params.postings) {
      const amt = new Decimal(line.amount);
      if (!amt.isFinite() || amt.lte(0)) {
        throw new BadRequestException('Posting amount must be greater than zero');
      }
      if ((line.currency ?? currency) !== currency) {
        throw new BadRequestException('All postings in a journal entry must share the same currency');
      }
      if (line.direction === PostingDirection.DEBIT) {
        totalDebits = totalDebits.plus(amt);
      } else {
        totalCredits = totalCredits.plus(amt);
      }
    }

    if (!totalDebits.eq(totalCredits) || totalDebits.lte(0)) {
      throw new BadRequestException(
        `Unbalanced journal entry: debits=${totalDebits.toFixed(2)}, credits=${totalCredits.toFixed(2)}`,
      );
    }

    const entryNumber = `JE-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString('hex').toUpperCase()}`;

    return tx.journalEntry.create({
      data: {
        entryNumber,
        tenantScopeKey: params.tenantScopeKey,
        merchantId: params.merchantId ?? null,
        referenceType: params.referenceType,
        referenceId: params.referenceId,
        reversesEntryId: params.reversesEntryId ?? null,
        idempotencyKey: params.idempotencyKey,
        currency,
        description: params.description,
        reason: params.reason ?? null,
        actorUserId: params.actorUserId ?? null,
        postings: {
          create: params.postings.map((p) => ({
            accountId: p.accountId,
            direction: p.direction,
            amount: new Decimal(p.amount).toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2),
            currency,
          })),
        },
      },
      include: { postings: true },
    });
  }

  async reverseEntry(
    entryId: string,
    actorUserId: string,
    reason: string,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const original = await tx.journalEntry.findUnique({
        where: { id: entryId },
        include: { postings: true, reversedBy: true },
      });
      if (!original) {
        throw new NotFoundException('Journal entry not found');
      }
      if (original.reversedBy) {
        throw new ConflictException('Journal entry has already been reversed');
      }

      const reversal = await this.postEntry(
        {
          tenantScopeKey: original.tenantScopeKey,
          merchantId: original.merchantId,
          referenceType: JournalReferenceType.REVERSAL,
          referenceId: original.id,
          reversesEntryId: original.id,
          idempotencyKey: `rev:${original.id}`,
          currency: original.currency,
          description: `Reversal of ${original.entryNumber}: ${reason}`,
          reason,
          actorUserId,
          postings: original.postings.map((p) => ({
            accountId: p.accountId,
            direction:
              p.direction === PostingDirection.DEBIT
                ? PostingDirection.CREDIT
                : PostingDirection.DEBIT,
            amount: p.amount.toString(),
            currency: p.currency,
          })),
        },
        tx,
      );

      await this.auditService.record(
        {
          actorUserId,
          merchantId: original.merchantId,
          action: 'LEDGER_ENTRY_REVERSED',
          entityType: 'JournalEntry',
          entityId: reversal.id,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
          metadata: { originalEntryId: original.id, reason },
        },
        tx,
      );

      return reversal;
    });
  }

  async computeAccountNetBalance(accountKey: string): Promise<string> {
    const account = await this.prisma.ledgerAccount.findUnique({
      where: { accountKey },
      include: { postings: true },
    });
    if (!account) return '0.00';

    let debits = new Decimal(0);
    let credits = new Decimal(0);
    for (const p of account.postings) {
      if (p.direction === PostingDirection.DEBIT) {
        debits = debits.plus(p.amount.toString());
      } else {
        credits = credits.plus(p.amount.toString());
      }
    }

    const net =
      account.normalBalance === PostingDirection.CREDIT
        ? credits.minus(debits)
        : debits.minus(credits);
    return net.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2);
  }
}
