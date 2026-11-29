import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { AdminFinanceController } from './admin-finance.controller';
import { CodService } from './cod.service';
import { FinanceController } from './finance.controller';
import { LedgerService } from './ledger.service';
import { ReconciliationService } from './reconciliation.service';
import { ReturnsFinanceService } from './returns-finance.service';
import { SettlementService } from './settlement.service';
import { WalletService } from './wallet.service';

@Module({
  imports: [AuditModule],
  controllers: [FinanceController, AdminFinanceController],
  providers: [
    LedgerService,
    WalletService,
    CodService,
    ReturnsFinanceService,
    SettlementService,
    ReconciliationService,
  ],
  exports: [
    LedgerService,
    WalletService,
    CodService,
    ReturnsFinanceService,
    SettlementService,
    ReconciliationService,
  ],
})
export class FinanceModule {}
