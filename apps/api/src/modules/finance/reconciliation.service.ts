import { Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';
import { PrismaService } from '../../prisma/prisma.service';
import { LedgerService } from './ledger.service';

export interface ReconciliationDiscrepancy {
  type:
    | 'WALLET_LEDGER_MISMATCH'
    | 'COD_COLLECTION_VARIANCE'
    | 'COD_UNREMITTED'
    | 'UNBALANCED_JOURNAL_ENTRY';
  entityId: string;
  merchantId?: string;
  expected: string;
  actual: string;
  details: string;
}

@Injectable()
export class ReconciliationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ledger: LedgerService,
  ) {}

  async runReconciliation(merchantId?: string) {
    const discrepancies: ReconciliationDiscrepancy[] = [];

    // 1. Wallet vs Ledger Net Balance check
    const wallets = await this.prisma.wallet.findMany({
      where: merchantId ? { merchantId } : undefined,
    });

    for (const wallet of wallets) {
      const ledgerNet = await this.ledger.computeAccountNetBalance(
        `MERCHANT_WALLET_LIABILITY:${wallet.merchantId}`,
      );
      const walletTotal = new Decimal(wallet.availableBalance.toString())
        .plus(wallet.reservedBalance.toString())
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
        .toFixed(2);

      if (ledgerNet !== walletTotal) {
        discrepancies.push({
          type: 'WALLET_LEDGER_MISMATCH',
          entityId: wallet.id,
          merchantId: wallet.merchantId,
          expected: ledgerNet,
          actual: walletTotal,
          details: `Wallet (available + reserved = ${walletTotal}) differs from Ledger MERCHANT_WALLET_LIABILITY (${ledgerNet})`,
        });
      }
    }

    // 2. COD expected vs collected & collected vs remitted
    const cods = await this.prisma.codCollection.findMany({
      where: merchantId ? { merchantId } : undefined,
    });

    for (const cod of cods) {
      if (cod.collectedAmount) {
        const exp = new Decimal(cod.expectedAmount.toString()).toFixed(2);
        const col = new Decimal(cod.collectedAmount.toString()).toFixed(2);
        if (exp !== col) {
          discrepancies.push({
            type: 'COD_COLLECTION_VARIANCE',
            entityId: cod.id,
            merchantId: cod.merchantId,
            expected: exp,
            actual: col,
            details: `COD expected ${exp} SAR but collected ${col} SAR`,
          });
        }

        const rem = new Decimal(cod.remittedAmount.toString()).toFixed(2);
        if (col !== rem) {
          discrepancies.push({
            type: 'COD_UNREMITTED',
            entityId: cod.id,
            merchantId: cod.merchantId,
            expected: col,
            actual: rem,
            details: `COD collected ${col} SAR, remitted ${rem} SAR`,
          });
        }
      }
    }

    // 3. JournalEntry balance check at SQL level
    const unbalanced = await this.prisma.$queryRaw<
      Array<{ id: string; debits: string; credits: string }>
    >`
      SELECT
        je.id,
        COALESCE(SUM(CASE WHEN lp.direction = 'DEBIT' THEN lp.amount ELSE 0 END), 0)::text AS debits,
        COALESCE(SUM(CASE WHEN lp.direction = 'CREDIT' THEN lp.amount ELSE 0 END), 0)::text AS credits
      FROM journal_entries je
      LEFT JOIN ledger_postings lp ON lp.journal_entry_id = je.id
      GROUP BY je.id
      HAVING COALESCE(SUM(CASE WHEN lp.direction = 'DEBIT' THEN lp.amount ELSE 0 END), 0)
          <> COALESCE(SUM(CASE WHEN lp.direction = 'CREDIT' THEN lp.amount ELSE 0 END), 0)
    `;

    for (const row of unbalanced) {
      discrepancies.push({
        type: 'UNBALANCED_JOURNAL_ENTRY',
        entityId: row.id,
        expected: row.debits,
        actual: row.credits,
        details: `JournalEntry ${row.id} debits=${row.debits} != credits=${row.credits}`,
      });
    }

    return {
      checkedAt: new Date().toISOString(),
      walletsChecked: wallets.length,
      codCollectionsChecked: cods.length,
      discrepancyCount: discrepancies.length,
      discrepancies,
    };
  }
}
