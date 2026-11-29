-- CreateEnum
CREATE TYPE "RateSource" AS ENUM ('CARRIER_API', 'RATE_CARD', 'DEMO_SIMULATED');

-- CreateEnum
CREATE TYPE "QuoteStatus" AS ENUM ('VALID', 'EXPIRED', 'REJECTED', 'FAILED');

-- CreateEnum
CREATE TYPE "MarkupType" AS ENUM ('FLAT', 'PERCENT');

-- CreateEnum
CREATE TYPE "ServiceDeliveryType" AS ENUM ('EXPRESS', 'STANDARD', 'ECONOMY');

-- CreateTable
CREATE TABLE "shipping_zones" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "cities" JSONB NOT NULL,
    "is_remote" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipping_zones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_services" (
    "id" UUID NOT NULL,
    "carrier_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "delivery_type" "ServiceDeliveryType" NOT NULL DEFAULT 'STANDARD',
    "volumetric_divisor" INTEGER NOT NULL DEFAULT 5000,
    "min_chargeable_weight_kg" DECIMAL(10,3) NOT NULL DEFAULT 0.5,
    "estimated_days_min" INTEGER,
    "estimated_days_max" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipping_services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_rates" (
    "id" UUID NOT NULL,
    "merchant_id" UUID,
    "carrier_id" UUID NOT NULL,
    "service_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "source" "RateSource" NOT NULL DEFAULT 'RATE_CARD',
    "currency" TEXT NOT NULL DEFAULT 'SAR',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "valid_from" TIMESTAMP(3),
    "valid_to" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipping_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_rate_rules" (
    "id" UUID NOT NULL,
    "rate_id" UUID NOT NULL,
    "origin_zone_id" UUID,
    "destination_zone_id" UUID,
    "min_weight_kg" DECIMAL(10,3) NOT NULL DEFAULT 0,
    "max_weight_kg" DECIMAL(10,3) NOT NULL DEFAULT 50,
    "base_weight_kg" DECIMAL(10,3) NOT NULL DEFAULT 5,
    "base_price" DECIMAL(12,2) NOT NULL,
    "extra_kg_price" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "remote_area_fee" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "cod_fee_flat" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "cod_fee_percent" DECIMAL(6,4) NOT NULL DEFAULT 0,
    "fuel_surcharge_percent" DECIMAL(6,4) NOT NULL DEFAULT 0,
    "insurance_percent" DECIMAL(6,4) NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipping_rate_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_pricing_configs" (
    "id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "markup_type" "MarkupType" NOT NULL DEFAULT 'FLAT',
    "markup_value" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "vat_percent" DECIMAL(5,2) NOT NULL DEFAULT 15,
    "apply_vat" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipping_pricing_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_quotes" (
    "id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "order_id" UUID,
    "carrier_id" UUID NOT NULL,
    "service_id" UUID,
    "request_hash" TEXT NOT NULL,
    "idempotency_key" TEXT,
    "origin_city" TEXT NOT NULL,
    "destination_city" TEXT NOT NULL,
    "actual_weight_kg" DECIMAL(10,3) NOT NULL,
    "volumetric_weight_kg" DECIMAL(10,3) NOT NULL,
    "chargeable_weight_kg" DECIMAL(10,3) NOT NULL,
    "payment_method" "PaymentMethod" NOT NULL,
    "cod_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "base_price" DECIMAL(12,2) NOT NULL,
    "additional_charges" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "markup_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "subtotal_before_vat" DECIMAL(12,2) NOT NULL,
    "vat_amount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "total_price" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'SAR',
    "estimated_days_min" INTEGER,
    "estimated_days_max" INTEGER,
    "source" "RateSource" NOT NULL,
    "is_demo" BOOLEAN NOT NULL DEFAULT false,
    "status" "QuoteStatus" NOT NULL DEFAULT 'VALID',
    "failure_reason" TEXT,
    "calculation_breakdown" JSONB NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shipping_quotes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_quote_items" (
    "id" UUID NOT NULL,
    "quote_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "label_ar" TEXT NOT NULL,
    "label_en" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "taxable" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "shipping_quote_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "shipping_zones_code_key" ON "shipping_zones"("code");

-- CreateIndex
CREATE INDEX "shipping_zones_is_active_idx" ON "shipping_zones"("is_active");

-- CreateIndex
CREATE INDEX "shipping_services_carrier_id_is_active_idx" ON "shipping_services"("carrier_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "shipping_services_carrier_id_code_key" ON "shipping_services"("carrier_id", "code");

-- CreateIndex
CREATE INDEX "shipping_rates_merchant_id_is_active_idx" ON "shipping_rates"("merchant_id", "is_active");

-- CreateIndex
CREATE INDEX "shipping_rates_carrier_id_service_id_is_active_idx" ON "shipping_rates"("carrier_id", "service_id", "is_active");

-- CreateIndex
CREATE INDEX "shipping_rate_rules_rate_id_is_active_idx" ON "shipping_rate_rules"("rate_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "shipping_pricing_configs_merchant_id_key" ON "shipping_pricing_configs"("merchant_id");

-- CreateIndex
CREATE INDEX "shipping_quotes_merchant_id_created_at_idx" ON "shipping_quotes"("merchant_id", "created_at");

-- CreateIndex
CREATE INDEX "shipping_quotes_merchant_id_order_id_idx" ON "shipping_quotes"("merchant_id", "order_id");

-- CreateIndex
CREATE UNIQUE INDEX "shipping_quotes_merchant_id_idempotency_key_carrier_id_serv_key" ON "shipping_quotes"("merchant_id", "idempotency_key", "carrier_id", "service_id");

-- CreateIndex
CREATE INDEX "shipping_quote_items_quote_id_idx" ON "shipping_quote_items"("quote_id");

-- AddForeignKey
ALTER TABLE "shipping_services" ADD CONSTRAINT "shipping_services_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipping_rates" ADD CONSTRAINT "shipping_rates_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "merchants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipping_rates" ADD CONSTRAINT "shipping_rates_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipping_rates" ADD CONSTRAINT "shipping_rates_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "shipping_services"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipping_rate_rules" ADD CONSTRAINT "shipping_rate_rules_rate_id_fkey" FOREIGN KEY ("rate_id") REFERENCES "shipping_rates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipping_rate_rules" ADD CONSTRAINT "shipping_rate_rules_origin_zone_id_fkey" FOREIGN KEY ("origin_zone_id") REFERENCES "shipping_zones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipping_rate_rules" ADD CONSTRAINT "shipping_rate_rules_destination_zone_id_fkey" FOREIGN KEY ("destination_zone_id") REFERENCES "shipping_zones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipping_pricing_configs" ADD CONSTRAINT "shipping_pricing_configs_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "merchants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipping_quotes" ADD CONSTRAINT "shipping_quotes_merchant_id_fkey" FOREIGN KEY ("merchant_id") REFERENCES "merchants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipping_quotes" ADD CONSTRAINT "shipping_quotes_carrier_id_fkey" FOREIGN KEY ("carrier_id") REFERENCES "carriers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipping_quotes" ADD CONSTRAINT "shipping_quotes_service_id_fkey" FOREIGN KEY ("service_id") REFERENCES "shipping_services"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipping_quote_items" ADD CONSTRAINT "shipping_quote_items_quote_id_fkey" FOREIGN KEY ("quote_id") REFERENCES "shipping_quotes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
