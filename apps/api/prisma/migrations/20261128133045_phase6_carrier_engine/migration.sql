-- CreateEnum
CREATE TYPE "CarrierEnvironment" AS ENUM ('DEMO', 'SANDBOX', 'PRODUCTION');

-- CreateEnum
CREATE TYPE "CarrierStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "CarrierAccountStatus" AS ENUM ('ACTIVE', 'DISABLED');

-- CreateEnum
CREATE TYPE "CarrierConnectionStatus" AS ENUM ('NOT_CONFIGURED', 'SIMULATED_READY', 'CONNECTED', 'ERROR', 'DISABLED');

-- CreateEnum
CREATE TYPE "WebhookEventStatus" AS ENUM ('RECEIVED', 'PROCESSED', 'REJECTED', 'FAILED');

-- CreateTable
CREATE TABLE "carriers" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "description_ar" TEXT,
    "description_en" TEXT,
    "environment" "CarrierEnvironment" NOT NULL DEFAULT 'DEMO',
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "status" "CarrierStatus" NOT NULL DEFAULT 'ACTIVE',
    "adapter_key" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "carriers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carrier_capabilities" (
    "id" UUID NOT NULL,
    "carrier_id" UUID NOT NULL,
    "supports_create_shipment" BOOLEAN NOT NULL DEFAULT false,
    "supports_cancel_shipment" BOOLEAN NOT NULL DEFAULT false,
    "supports_tracking" BOOLEAN NOT NULL DEFAULT false,
    "supports_labels" BOOLEAN NOT NULL DEFAULT false,
    "supports_returns" BOOLEAN NOT NULL DEFAULT false,
    "supports_cod" BOOLEAN NOT NULL DEFAULT false,
    "supports_webhooks" BOOLEAN NOT NULL DEFAULT false,
    "max_weight_kg" DECIMAL(10,3) NOT NULL DEFAULT 30,
    "supported_regions" JSONB,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "carrier_capabilities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carrier_accounts" (
    "id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "carrier_id" UUID NOT NULL,
    "account_label" TEXT NOT NULL,
    "external_account_id" TEXT,
    "status" "CarrierAccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "connection_status" "CarrierConnectionStatus" NOT NULL DEFAULT 'NOT_CONFIGURED',
    "encrypted_credentials" TEXT,
    "settings" JSONB,
    "last_tested_at" TIMESTAMP(3),
    "last_test_message" TEXT,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "carrier_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carrier_webhook_events" (
    "id" UUID NOT NULL,
    "carrier_id" UUID NOT NULL,
    "carrier_code" TEXT NOT NULL,
    "external_event_id" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "signature_valid" BOOLEAN NOT NULL DEFAULT false,
    "status" "WebhookEventStatus" NOT NULL DEFAULT 'RECEIVED',
    "payload" JSONB NOT NULL,
    "error_message" TEXT,
    "received_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMP(3),

    CONSTRAINT "carrier_webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carrier_sync_logs" (
    "id" UUID NOT NULL,
    "carrier_id" UUID NOT NULL,
    "carrier_account_id" UUID,
    "merchant_id" UUID,
    "operation" TEXT NOT NULL,
    "is_success" BOOLEAN NOT NULL,
    "duration_ms" INTEGER NOT NULL,
    "error_category" TEXT,
    "message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "carrier_sync_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "carriers_code_key" ON "carriers"("code");

-- CreateIndex
CREATE INDEX "carriers_status_is_demo_idx" ON "carriers"("status", "is_demo");

-- CreateIndex
CREATE UNIQUE INDEX "carrier_capabilities_carrier_id_key" ON "carrier_capabilities"("carrier_id");

-- CreateIndex
CREATE INDEX "carrier_accounts_merchant_id_status_idx" ON "carrier_accounts"("merchant_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "carrier_accounts_merchant_id_carrier_id_account_label_key" ON "carrier_accounts"("merchant_id", "carrier_id", "account_label");

-- CreateIndex
CREATE INDEX "carrier_webhook_events_carrier_code_received_at_idx" ON "carrier_webhook_events"("carrier_code", "received_at");

-- CreateIndex
CREATE UNIQUE INDEX "carrier_webhook_events_carrier_id_external_event_id_key" ON "carrier_webhook_events"("carrier_id", "external_event_id");

-- CreateIndex
CREATE INDEX "carrier_sync_logs_merchant_id_created_at_idx" ON "carrier_sync_logs"("merchant_id", "created_at");

-- CreateIndex
CREATE INDEX "carrier_sync_logs_carrier_id_created_at_idx" ON "carrier_sync_logs"("carrier_id", "created_at");

-- AddForeignKey
ALTER TABLE "carrier_capabilities" ADD CONSTRAINT "carrier_capabilities_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_accounts" ADD CONSTRAINT "carrier_accounts_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "merchants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_accounts" ADD CONSTRAINT "carrier_accounts_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_webhook_events" ADD CONSTRAINT "carrier_webhook_events_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_sync_logs" ADD CONSTRAINT "carrier_sync_logs_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carrier_sync_logs" ADD CONSTRAINT "carrier_sync_logs_carrier_account_id_fkey" FOREIGN KEY ("carrier_account_id") REFERENCES "carrier_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
