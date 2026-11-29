-- CreateEnum
CREATE TYPE "LedgerAccountCategory" AS ENUM ('ASSET', 'LIABILITY', 'REVENUE', 'EXPENSE');

-- CreateEnum
CREATE TYPE "PostingDirection" AS ENUM ('DEBIT', 'CREDIT');

-- CreateEnum
CREATE TYPE "JournalReferenceType" AS ENUM ('SHIPMENT_CHARGE', 'COD_COLLECTION', 'COD_REMITTANCE', 'WALLET_TOPUP', 'RETURN_REFUND', 'SETTLEMENT_RESERVE', 'SETTLEMENT_PAYOUT', 'SETTLEMENT_RELEASE', 'REVERSAL', 'ADJUSTMENT');

-- CreateEnum
CREATE TYPE "WalletTransactionType" AS ENUM ('TOPUP', 'SHIPMENT_CHARGE', 'COD_PENDING', 'COD_SETTLED', 'RESERVE', 'RELEASE', 'PAYOUT', 'REFUND', 'REVERSAL');

-- CreateEnum
CREATE TYPE "CodStatus" AS ENUM ('PENDING', 'COLLECTED', 'PARTIALLY_REMITTED', 'REMITTED', 'SETTLED', 'FAILED', 'DISPUTED', 'REVERSED');

-- CreateEnum
CREATE TYPE "SettlementStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'PAID', 'REJECTED', 'CANCELLED');

-- CreateTable
CREATE TABLE "ledger_accounts" (
    "id" UUID NOT NULL,
    "account_key" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "category" "LedgerAccountCategory" NOT NULL,
    "normal_balance" "PostingDirection" NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'SAR',
    "merchant_id" UUID,
    "carrier_id" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ledger_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journal_entries" (
    "id" UUID NOT NULL,
    "entry_number" TEXT NOT NULL,
    "tenant_scope_key" TEXT NOT NULL,
    "merchant_id" UUID,
    "reference_type" "JournalReferenceType" NOT NULL,
    "reference_id" TEXT NOT NULL,
    "reverses_entry_id" UUID,
    "idempotency_key" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'SAR',
    "description" TEXT NOT NULL,
    "reason" TEXT,
    "actor_user_id" UUID,
    "posted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "journal_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ledger_postings" (
    "id" UUID NOT NULL,
    "journal_entry_id" UUID NOT NULL,
    "account_id" UUID NOT NULL,
    "direction" "PostingDirection" NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'SAR',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ledger_postings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallets" (
    "id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "available_balance" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "pending_cod_balance" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "reserved_balance" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'SAR',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wallets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallet_transactions" (
    "id" UUID NOT NULL,
    "wallet_id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "journal_entry_id" UUID NOT NULL,
    "type" "WalletTransactionType" NOT NULL,
    "direction" "PostingDirection" NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "balance_after" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'SAR',
    "idempotency_key" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wallet_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipment_financial_records" (
    "id" UUID NOT NULL,
    "shipment_id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "quote_estimate" DECIMAL(12,2) NOT NULL,
    "actual_carrier_cost" DECIMAL(12,2) NOT NULL,
    "merchant_charge" DECIMAL(12,2) NOT NULL,
    "platform_revenue" DECIMAL(12,2) NOT NULL,
    "vat_liability" DECIMAL(12,2) NOT NULL,
    "cod_fee" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "remote_area_fee" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'SAR',
    "journal_entry_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shipment_financial_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cod_collections" (
    "id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "shipment_id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "carrier_id" UUID NOT NULL,
    "expected_amount" DECIMAL(12,2) NOT NULL,
    "collected_amount" DECIMAL(12,2),
    "remitted_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'SAR',
    "status" "CodStatus" NOT NULL DEFAULT 'PENDING',
    "source" TEXT,
    "proof_reference" TEXT,
    "collected_at" TIMESTAMP(3),
    "journal_entry_id" UUID,
    "idempotency_key" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cod_collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cod_remittances" (
    "id" UUID NOT NULL,
    "carrier_id" UUID NOT NULL,
    "remittance_reference" TEXT NOT NULL,
    "total_amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'SAR',
    "remitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "recorded_by_user_id" UUID,
    "journal_entry_id" UUID,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cod_remittances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cod_remittance_items" (
    "id" UUID NOT NULL,
    "remittance_id" UUID NOT NULL,
    "cod_collection_id" UUID NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "cod_remittance_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "return_refunds" (
    "id" UUID NOT NULL,
    "return_request_id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "refund_amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'SAR',
    "journal_entry_id" UUID NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "created_by_user_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "return_refunds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "settlements" (
    "id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "settlement_number" TEXT NOT NULL,
    "period_start" TIMESTAMP(3) NOT NULL,
    "period_end" TIMESTAMP(3) NOT NULL,
    "opening_balance" DECIMAL(12,2) NOT NULL,
    "gross_credits" DECIMAL(12,2) NOT NULL,
    "total_deductions" DECIMAL(12,2) NOT NULL,
    "net_payout_amount" DECIMAL(12,2) NOT NULL,
    "closing_balance" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'SAR',
    "status" "SettlementStatus" NOT NULL DEFAULT 'DRAFT',
    "payment_reference" TEXT,
    "paid_at" TIMESTAMP(3),
    "approved_by_user_id" UUID,
    "approved_at" TIMESTAMP(3),
    "created_by_user_id" UUID,
    "idempotency_key" TEXT,
    "reserve_journal_entry_id" UUID,
    "payout_journal_entry_id" UUID,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "settlements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "settlement_items" (
    "id" UUID NOT NULL,
    "settlement_id" UUID NOT NULL,
    "wallet_transaction_id" UUID NOT NULL,
    "type" "WalletTransactionType" NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "description" TEXT NOT NULL,

    CONSTRAINT "settlement_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ledger_accounts_account_key_key" ON "ledger_accounts"("account_key");

-- CreateIndex
CREATE INDEX "ledger_accounts_merchant_id_idx" ON "ledger_accounts"("merchant_id");

-- CreateIndex
CREATE INDEX "ledger_accounts_carrier_id_idx" ON "ledger_accounts"("carrier_id");

-- CreateIndex
CREATE INDEX "ledger_accounts_category_idx" ON "ledger_accounts"("category");

-- CreateIndex
CREATE UNIQUE INDEX "journal_entries_entry_number_key" ON "journal_entries"("entry_number");

-- CreateIndex
CREATE UNIQUE INDEX "journal_entries_reverses_entry_id_key" ON "journal_entries"("reverses_entry_id");

-- CreateIndex
CREATE INDEX "journal_entries_merchant_id_posted_at_idx" ON "journal_entries"("merchant_id", "posted_at");

-- CreateIndex
CREATE INDEX "journal_entries_reference_type_reference_id_idx" ON "journal_entries"("reference_type", "reference_id");

-- CreateIndex
CREATE UNIQUE INDEX "journal_entries_tenant_scope_key_idempotency_key_key" ON "journal_entries"("tenant_scope_key", "idempotency_key");

-- CreateIndex
CREATE INDEX "ledger_postings_journal_entry_id_idx" ON "ledger_postings"("journal_entry_id");

-- CreateIndex
CREATE INDEX "ledger_postings_account_id_created_at_idx" ON "ledger_postings"("account_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "wallets_merchant_id_key" ON "wallets"("merchant_id");

-- CreateIndex
CREATE UNIQUE INDEX "wallet_transactions_journal_entry_id_key" ON "wallet_transactions"("journal_entry_id");

-- CreateIndex
CREATE INDEX "wallet_transactions_wallet_id_created_at_idx" ON "wallet_transactions"("wallet_id", "created_at");

-- CreateIndex
CREATE INDEX "wallet_transactions_merchant_id_created_at_idx" ON "wallet_transactions"("merchant_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "wallet_transactions_merchant_id_idempotency_key_key" ON "wallet_transactions"("merchant_id", "idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "shipment_financial_records_shipment_id_key" ON "shipment_financial_records"("shipment_id");

-- CreateIndex
CREATE INDEX "shipment_financial_records_merchant_id_created_at_idx" ON "shipment_financial_records"("merchant_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "cod_collections_shipment_id_key" ON "cod_collections"("shipment_id");

-- CreateIndex
CREATE INDEX "cod_collections_merchant_id_status_idx" ON "cod_collections"("merchant_id", "status");

-- CreateIndex
CREATE INDEX "cod_collections_carrier_id_status_idx" ON "cod_collections"("carrier_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "cod_collections_merchant_id_idempotency_key_key" ON "cod_collections"("merchant_id", "idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "cod_remittances_remittance_reference_key" ON "cod_remittances"("remittance_reference");

-- CreateIndex
CREATE INDEX "cod_remittances_carrier_id_remitted_at_idx" ON "cod_remittances"("carrier_id", "remitted_at");

-- CreateIndex
CREATE INDEX "cod_remittance_items_cod_collection_id_idx" ON "cod_remittance_items"("cod_collection_id");

-- CreateIndex
CREATE UNIQUE INDEX "cod_remittance_items_remittance_id_cod_collection_id_key" ON "cod_remittance_items"("remittance_id", "cod_collection_id");

-- CreateIndex
CREATE UNIQUE INDEX "return_refunds_return_request_id_key" ON "return_refunds"("return_request_id");

-- CreateIndex
CREATE INDEX "return_refunds_merchant_id_created_at_idx" ON "return_refunds"("merchant_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "return_refunds_merchant_id_idempotency_key_key" ON "return_refunds"("merchant_id", "idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "settlements_settlement_number_key" ON "settlements"("settlement_number");

-- CreateIndex
CREATE INDEX "settlements_merchant_id_status_created_at_idx" ON "settlements"("merchant_id", "status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "settlements_merchant_id_idempotency_key_key" ON "settlements"("merchant_id", "idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "settlement_items_wallet_transaction_id_key" ON "settlement_items"("wallet_transaction_id");

-- CreateIndex
CREATE INDEX "settlement_items_settlement_id_idx" ON "settlement_items"("settlement_id");

-- AddForeignKey
ALTER TABLE "ledger_accounts" ADD CONSTRAINT "ledger_accounts_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "merchants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_accounts" ADD CONSTRAINT "ledger_accounts_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_reverses_entry_id_fkey" FOREIGN KEY ("reverses_entry_id") REFERENCES "journal_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_postings" ADD CONSTRAINT "ledger_postings_journal_entry_id_fkey" FOREIGN KEY ("journal_entry_id") REFERENCES "journal_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_postings" ADD CONSTRAINT "ledger_postings_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "ledger_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallets" ADD CONSTRAINT "wallets_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "merchants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_wallet_id_fkey" FOREIGN KEY ("wallet_id") REFERENCES "wallets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wallet_transactions" ADD CONSTRAINT "wallet_transactions_journal_entry_id_fkey" FOREIGN KEY ("journal_entry_id") REFERENCES "journal_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cod_collections" ADD CONSTRAINT "cod_collections_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "merchants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cod_collections" ADD CONSTRAINT "cod_collections_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cod_remittances" ADD CONSTRAINT "cod_remittances_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cod_remittance_items" ADD CONSTRAINT "cod_remittance_items_remittance_id_fkey" FOREIGN KEY ("remittance_id") REFERENCES "cod_remittances"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cod_remittance_items" ADD CONSTRAINT "cod_remittance_items_cod_collection_id_fkey" FOREIGN KEY ("cod_collection_id") REFERENCES "cod_collections"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "settlements" ADD CONSTRAINT "settlements_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "merchants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "settlement_items" ADD CONSTRAINT "settlement_items_settlement_id_fkey" FOREIGN KEY ("settlement_id") REFERENCES "settlements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "settlement_items" ADD CONSTRAINT "settlement_items_wallet_transaction_id_fkey" FOREIGN KEY ("wallet_transaction_id") REFERENCES "wallet_transactions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- =====================================================================
-- Phase 10: PostgreSQL Double-Entry Ledger & Wallet Integrity Guards
-- =====================================================================

ALTER TABLE "ledger_postings"
  ADD CONSTRAINT "chk_ledger_postings_amount_positive" CHECK ("amount" > 0);

ALTER TABLE "wallet_transactions"
  ADD CONSTRAINT "chk_wallet_transactions_amount_positive" CHECK ("amount" > 0);

ALTER TABLE "wallets"
  ADD CONSTRAINT "chk_wallets_balances_non_negative"
  CHECK ("available_balance" >= 0 AND "pending_cod_balance" >= 0 AND "reserved_balance" >= 0);

ALTER TABLE "cod_collections"
  ADD CONSTRAINT "chk_cod_collections_amounts_valid"
  CHECK ("expected_amount" > 0 AND ("collected_amount" IS NULL OR "collected_amount" >= 0) AND "remitted_amount" >= 0);

ALTER TABLE "cod_remittance_items"
  ADD CONSTRAINT "chk_cod_remittance_items_amount_positive" CHECK ("amount" > 0);

ALTER TABLE "return_refunds"
  ADD CONSTRAINT "chk_return_refunds_amount_positive" CHECK ("refund_amount" > 0);

-- Immutability Trigger: Posted journal_entries and ledger_postings are append-only
CREATE OR REPLACE FUNCTION prevent_ledger_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Ledger % records are immutable and cannot be updated or deleted; post a reversal entry instead.', TG_TABLE_NAME
    USING ERRCODE = 'P0001';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_journal_entries_immutable
  BEFORE UPDATE OR DELETE ON "journal_entries"
  FOR EACH ROW
  EXECUTE FUNCTION prevent_ledger_mutation();

CREATE TRIGGER trg_ledger_postings_immutable
  BEFORE UPDATE OR DELETE ON "ledger_postings"
  FOR EACH ROW
  EXECUTE FUNCTION prevent_ledger_mutation();

-- Deferred Constraint Trigger: Enforce SUM(DEBIT) = SUM(CREDIT) > 0 and single currency at COMMIT
CREATE OR REPLACE FUNCTION verify_journal_entry_balance()
RETURNS TRIGGER AS $$
DECLARE
  v_entry_id UUID;
  v_debits NUMERIC(14, 2);
  v_credits NUMERIC(14, 2);
  v_currency_count INT;
  v_entry_currency TEXT;
BEGIN
  v_entry_id := COALESCE(NEW.journal_entry_id, OLD.journal_entry_id);

  SELECT
    COALESCE(SUM(CASE WHEN direction = 'DEBIT' THEN amount ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN direction = 'CREDIT' THEN amount ELSE 0 END), 0),
    COUNT(DISTINCT currency)
  INTO v_debits, v_credits, v_currency_count
  FROM "ledger_postings"
  WHERE journal_entry_id = v_entry_id;

  IF v_debits <= 0 OR v_debits <> v_credits THEN
    RAISE EXCEPTION 'Unbalanced journal entry %: debits=% credits=%', v_entry_id, v_debits, v_credits
      USING ERRCODE = 'P0001';
  END IF;

  IF v_currency_count <> 1 THEN
    RAISE EXCEPTION 'Journal entry % has mixed currencies in postings', v_entry_id
      USING ERRCODE = 'P0001';
  END IF;

  SELECT currency INTO v_entry_currency FROM "journal_entries" WHERE id = v_entry_id;
  IF EXISTS (
    SELECT 1 FROM "ledger_postings"
    WHERE journal_entry_id = v_entry_id AND currency <> v_entry_currency
  ) THEN
    RAISE EXCEPTION 'Posting currency does not match journal entry % currency (%)', v_entry_id, v_entry_currency
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE CONSTRAINT TRIGGER trg_verify_journal_entry_balance
  AFTER INSERT OR UPDATE OR DELETE ON "ledger_postings"
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION verify_journal_entry_balance();
