-- CreateEnum
CREATE TYPE "ShipmentStatus" AS ENUM ('DRAFT', 'PENDING_BOOKING', 'BOOKING', 'BOOKED', 'BOOKING_UNKNOWN', 'LABEL_PENDING', 'LABEL_READY', 'FAILED', 'CANCEL_PENDING', 'CANCELLED');

-- CreateEnum
CREATE TYPE "LabelFormat" AS ENUM ('PDF', 'ZPL');

-- CreateEnum
CREATE TYPE "LabelStatus" AS ENUM ('PENDING', 'READY', 'FAILED');

-- CreateEnum
CREATE TYPE "ShipmentOperationType" AS ENUM ('CREATE_REQUESTED', 'CARRIER_BOOKING_REQUESTED', 'CARRIER_BOOKING_CONFIRMED', 'CARRIER_BOOKING_UNKNOWN', 'LABEL_REQUESTED', 'LABEL_STORED', 'CANCEL_REQUESTED', 'CANCEL_CONFIRMED', 'FAILED');

-- CreateTable
CREATE TABLE "shipments" (
    "id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "carrier_id" UUID NOT NULL,
    "carrier_account_id" UUID,
    "shipping_quote_id" UUID NOT NULL,
    "service_id" UUID,
    "internal_shipment_number" TEXT NOT NULL,
    "carrier_reference" TEXT,
    "tracking_number" TEXT,
    "shipment_status" "ShipmentStatus" NOT NULL DEFAULT 'DRAFT',
    "payment_type" "PaymentMethod" NOT NULL,
    "declared_value" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "shipping_cost" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'SAR',
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "pickup_address" JSONB NOT NULL,
    "delivery_address" JSONB NOT NULL,
    "package_snapshot" JSONB NOT NULL,
    "idempotency_key" TEXT,
    "booking_idempotency_key" TEXT,
    "booked_at" TIMESTAMP(3),
    "cancelled_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipment_items" (
    "id" UUID NOT NULL,
    "shipment_id" UUID NOT NULL,
    "order_item_id" UUID,
    "name" TEXT NOT NULL,
    "sku" TEXT,
    "quantity" INTEGER NOT NULL,
    "unit_price" DECIMAL(12,2) NOT NULL,
    "total_amount" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "shipment_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipment_labels" (
    "id" UUID NOT NULL,
    "shipment_id" UUID NOT NULL,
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

    CONSTRAINT "shipment_labels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipment_operations" (
    "id" UUID NOT NULL,
    "shipment_id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "operation_type" "ShipmentOperationType" NOT NULL,
    "idempotency_key" TEXT,
    "is_success" BOOLEAN NOT NULL,
    "request_meta" JSONB,
    "response_meta" JSONB,
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shipment_operations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipment_status_history" (
    "id" UUID NOT NULL,
    "shipment_id" UUID NOT NULL,
    "from_status" "ShipmentStatus",
    "to_status" "ShipmentStatus" NOT NULL,
    "actor_user_id" UUID,
    "source" TEXT NOT NULL,
    "reason" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shipment_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "shipments_internal_shipment_number_key" ON "shipments"("internal_shipment_number");

-- CreateIndex
CREATE INDEX "shipments_merchant_id_shipment_status_idx" ON "shipments"("merchant_id", "shipment_status");

-- CreateIndex
CREATE INDEX "shipments_merchant_id_order_id_idx" ON "shipments"("merchant_id", "order_id");

-- CreateIndex
CREATE INDEX "shipments_carrier_id_carrier_reference_idx" ON "shipments"("carrier_id", "carrier_reference");

-- CreateIndex
CREATE UNIQUE INDEX "shipments_merchant_id_idempotency_key_key" ON "shipments"("merchant_id", "idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "shipments_carrier_id_tracking_number_key" ON "shipments"("carrier_id", "tracking_number");

-- CreateIndex
CREATE INDEX "shipment_items_shipment_id_idx" ON "shipment_items"("shipment_id");

-- CreateIndex
CREATE UNIQUE INDEX "shipment_labels_shipment_id_key" ON "shipment_labels"("shipment_id");

-- CreateIndex
CREATE INDEX "shipment_labels_merchant_id_shipment_id_idx" ON "shipment_labels"("merchant_id", "shipment_id");

-- CreateIndex
CREATE INDEX "shipment_operations_shipment_id_created_at_idx" ON "shipment_operations"("shipment_id", "created_at");

-- CreateIndex
CREATE INDEX "shipment_operations_merchant_id_created_at_idx" ON "shipment_operations"("merchant_id", "created_at");

-- CreateIndex
CREATE INDEX "shipment_status_history_shipment_id_created_at_idx" ON "shipment_status_history"("shipment_id", "created_at");

-- AddForeignKey
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "merchants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipments" ADD CONSTRAINT "shipments_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_items" ADD CONSTRAINT "shipment_items_shipment_id_fkey" FOREIGN KEY ("shipment_id") REFERENCES "shipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_labels" ADD CONSTRAINT "shipment_labels_shipment_id_fkey" FOREIGN KEY ("shipment_id") REFERENCES "shipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_operations" ADD CONSTRAINT "shipment_operations_shipment_id_fkey" FOREIGN KEY ("shipment_id") REFERENCES "shipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_status_history" ADD CONSTRAINT "shipment_status_history_shipment_id_fkey" FOREIGN KEY ("shipment_id") REFERENCES "shipments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
