-- CreateEnum
CREATE TYPE "ReportType" AS ENUM ('ORDERS', 'SHIPMENTS', 'CARRIER_PERFORMANCE', 'RETURNS', 'COD', 'FINANCIAL_TRANSACTIONS', 'INVOICES_PAYMENTS', 'SUBSCRIPTIONS', 'MERCHANT_PERFORMANCE', 'PLATFORM_OVERVIEW');

-- CreateEnum
CREATE TYPE "ReportExportFormat" AS ENUM ('CSV', 'XLSX', 'PDF');

-- CreateEnum
CREATE TYPE "ReportJobStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "report_export_jobs" (
    "id" UUID NOT NULL,
    "merchant_id" UUID,
    "requested_by_user_id" UUID NOT NULL,
    "scope" TEXT NOT NULL DEFAULT 'MERCHANT',
    "report_type" "ReportType" NOT NULL,
    "format" "ReportExportFormat" NOT NULL,
    "status" "ReportJobStatus" NOT NULL DEFAULT 'PENDING',
    "filters" JSONB NOT NULL DEFAULT '{}',
    "row_count" INTEGER,
    "file_size_bytes" INTEGER,
    "storage_bucket" TEXT,
    "storage_path" TEXT,
    "checksum_sha256" TEXT,
    "error_message" TEXT,
    "idempotency_key" TEXT,
    "expires_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_export_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "report_export_jobs_merchant_id_idempotency_key_key" ON "report_export_jobs"("merchant_id", "idempotency_key");

-- CreateIndex
CREATE INDEX "report_export_jobs_merchant_id_created_at_idx" ON "report_export_jobs"("merchant_id", "created_at");

-- CreateIndex
CREATE INDEX "report_export_jobs_status_created_at_idx" ON "report_export_jobs"("status", "created_at");
