-- CreateEnum
CREATE TYPE "MonthlyShipmentVolume" AS ENUM ('UNDER_50', 'FROM_50_TO_200', 'FROM_201_TO_500', 'FROM_501_TO_1000', 'OVER_1000');

-- AlterTable
ALTER TABLE "merchants" ADD COLUMN "business_type_other" TEXT,
ADD COLUMN "monthly_shipment_volume" "MonthlyShipmentVolume",
ADD COLUMN "has_online_store" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "store_website_url" TEXT;
