-- CreateEnum
CREATE TYPE "TrackingEventType" AS ENUM ('SHIPMENT_CREATED', 'PICKED_UP', 'IN_TRANSIT', 'ARRIVED_AT_FACILITY', 'OUT_FOR_DELIVERY', 'DELIVERY_ATTEMPT_FAILED', 'DELIVERED', 'RETURN_INITIATED', 'RETURNED_TO_SENDER', 'EXCEPTION', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "TrackingEventSource" AS ENUM ('WEBHOOK', 'POLLING', 'MANUAL', 'DEMO');

-- CreateEnum
CREATE TYPE "TrackingSyncStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "ReturnStatus" AS ENUM ('REQUESTED', 'APPROVED', 'REJECTED', 'LABEL_PENDING', 'LABEL_READY', 'PICKUP_SCHEDULED', 'IN_TRANSIT', 'RECEIVED', 'INSPECTED', 'COMPLETED', 'CANCELLED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ShipmentStatus" ADD VALUE 'PICKED_UP';
ALTER TYPE "ShipmentStatus" ADD VALUE 'IN_TRANSIT';
ALTER TYPE "ShipmentStatus" ADD VALUE 'OUT_FOR_DELIVERY';
ALTER TYPE "ShipmentStatus" ADD VALUE 'DELIVERY_FAILED';
ALTER TYPE "ShipmentStatus" ADD VALUE 'DELIVERED';
ALTER TYPE "ShipmentStatus" ADD VALUE 'RETURNED';

-- AlterTable
ALTER TABLE "shipments" ADD COLUMN     "delivered_at" TIMESTAMP(3),
ADD COLUMN     "last_tracking_event_at" TIMESTAMP(3),
ADD COLUMN     "last_tracking_sync_at" TIMESTAMP(3),
ADD COLUMN     "last_tracking_sync_error" TEXT,
ADD COLUMN     "last_tracking_sync_status" TEXT;

-- CreateTable
CREATE TABLE "tracking_events" (
    "id" UUID NOT NULL,
    "shipment_id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "carrier_id" UUID NOT NULL,
    "tracking_number" TEXT NOT NULL,
    "event_type" "TrackingEventType" NOT NULL,
    "original_status" TEXT NOT NULL,
    "description_ar" TEXT,
    "description_en" TEXT,
    "location" TEXT,
    "event_timestamp" TIMESTAMP(3) NOT NULL,
    "source" "TrackingEventSource" NOT NULL,
    "raw_payload" JSONB,
    "idempotency_key" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tracking_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tracking_sync_jobs" (
    "id" UUID NOT NULL,
    "shipment_id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "carrier_id" UUID NOT NULL,
    "status" "TrackingSyncStatus" NOT NULL DEFAULT 'PENDING',
    "idempotency_key" TEXT,
    "events_ingested" INTEGER NOT NULL DEFAULT 0,
    "error_message" TEXT,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tracking_sync_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "return_requests" (
    "id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "original_shipment_id" UUID NOT NULL,
    "original_order_id" UUID NOT NULL,
    "return_number" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "customer_notes" TEXT,
    "status" "ReturnStatus" NOT NULL DEFAULT 'REQUESTED',
    "rejection_reason" TEXT,
    "cancellation_reason" TEXT,
    "inspection_notes" TEXT,
    "return_tracking_number" TEXT,
    "return_carrier_reference" TEXT,
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "idempotency_key" TEXT,
    "requested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approved_at" TIMESTAMP(3),
    "rejected_at" TIMESTAMP(3),
    "received_at" TIMESTAMP(3),
    "inspected_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "cancelled_at" TIMESTAMP(3),
    "created_by_user_id" UUID,
    "updated_by_user_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "return_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "return_items" (
    "id" UUID NOT NULL,
    "return_request_id" UUID NOT NULL,
    "shipment_item_id" UUID NOT NULL,
    "order_item_id" UUID,
    "name" TEXT NOT NULL,
    "sku" TEXT,
    "quantity" INTEGER NOT NULL,
    "condition" TEXT,

    CONSTRAINT "return_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "return_labels" (
    "id" UUID NOT NULL,
    "return_request_id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "storage_bucket" TEXT NOT NULL,
    "storage_path" TEXT NOT NULL,
    "file_type" TEXT NOT NULL,
    "file_size" INTEGER NOT NULL,
    "label_format" "LabelFormat" NOT NULL DEFAULT 'PDF',
    "checksum_sha256" TEXT NOT NULL,
    "source" "RateSource" NOT NULL,
    "status" "LabelStatus" NOT NULL DEFAULT 'PENDING',
    "generated_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "return_labels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "return_status_history" (
    "id" UUID NOT NULL,
    "return_request_id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "from_status" "ReturnStatus",
    "to_status" "ReturnStatus" NOT NULL,
    "actor_user_id" UUID,
    "source" TEXT NOT NULL,
    "reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "return_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tracking_events_merchant_id_shipment_id_event_timestamp_idx" ON "tracking_events"("merchant_id", "shipment_id", "event_timestamp");

-- CreateIndex
CREATE INDEX "tracking_events_carrier_id_tracking_number_idx" ON "tracking_events"("carrier_id", "tracking_number");

-- CreateIndex
CREATE UNIQUE INDEX "tracking_events_shipment_id_idempotency_key_key" ON "tracking_events"("shipment_id", "idempotency_key");

-- CreateIndex
CREATE INDEX "tracking_sync_jobs_merchant_id_shipment_id_created_at_idx" ON "tracking_sync_jobs"("merchant_id", "shipment_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "tracking_sync_jobs_merchant_id_idempotency_key_key" ON "tracking_sync_jobs"("merchant_id", "idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "return_requests_return_number_key" ON "return_requests"("return_number");

-- CreateIndex
CREATE INDEX "return_requests_merchant_id_status_created_at_idx" ON "return_requests"("merchant_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "return_requests_merchant_id_original_shipment_id_idx" ON "return_requests"("merchant_id", "original_shipment_id");

-- CreateIndex
CREATE UNIQUE INDEX "return_requests_merchant_id_idempotency_key_key" ON "return_requests"("merchant_id", "idempotency_key");

-- CreateIndex
CREATE INDEX "return_items_return_request_id_idx" ON "return_items"("return_request_id");

-- CreateIndex
CREATE UNIQUE INDEX "return_labels_return_request_id_key" ON "return_labels"("return_request_id");

-- CreateIndex
CREATE INDEX "return_labels_merchant_id_return_request_id_idx" ON "return_labels"("merchant_id", "return_request_id");

-- CreateIndex
CREATE INDEX "return_status_history_return_request_id_created_at_idx" ON "return_status_history"("return_request_id", "created_at");

-- AddForeignKey
ALTER TABLE "tracking_events" ADD CONSTRAINT "tracking_events_shipment_id_fkey" FOREIGN KEY ("shipment_id") REFERENCES "shipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tracking_events" ADD CONSTRAINT "tracking_events_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tracking_sync_jobs" ADD CONSTRAINT "tracking_sync_jobs_shipment_id_fkey" FOREIGN KEY ("shipment_id") REFERENCES "shipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tracking_sync_jobs" ADD CONSTRAINT "tracking_sync_jobs_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "return_requests" ADD CONSTRAINT "return_requests_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "merchants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "return_requests" ADD CONSTRAINT "return_requests_original_shipment_id_fkey" FOREIGN KEY ("original_shipment_id") REFERENCES "shipments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "return_items" ADD CONSTRAINT "return_items_return_request_id_fkey" FOREIGN KEY ("return_request_id") REFERENCES "return_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "return_labels" ADD CONSTRAINT "return_labels_return_request_id_fkey" FOREIGN KEY ("return_request_id") REFERENCES "return_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "return_status_history" ADD CONSTRAINT "return_status_history_return_request_id_fkey" FOREIGN KEY ("return_request_id") REFERENCES "return_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
