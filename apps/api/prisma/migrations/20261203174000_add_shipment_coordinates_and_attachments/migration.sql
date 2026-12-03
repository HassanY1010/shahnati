-- AlterTable: Add delivery coordinates to shipments
ALTER TABLE "shipments" ADD COLUMN IF NOT EXISTS "delivery_latitude" DOUBLE PRECISION;
ALTER TABLE "shipments" ADD COLUMN IF NOT EXISTS "delivery_longitude" DOUBLE PRECISION;

-- CreateTable: shipment_attachments
CREATE TABLE IF NOT EXISTS "shipment_attachments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "shipment_id" UUID NOT NULL,
    "merchant_id" UUID NOT NULL,
    "file_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "file_size" INTEGER NOT NULL,
    "storage_path" TEXT NOT NULL,
    "uploaded_by_user_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shipment_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "shipment_attachments_shipment_id_idx" ON "shipment_attachments"("shipment_id");
CREATE INDEX IF NOT EXISTS "shipment_attachments_merchant_id_shipment_id_idx" ON "shipment_attachments"("merchant_id", "shipment_id");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'shipment_attachments_shipment_id_fkey'
  ) THEN
    ALTER TABLE "shipment_attachments"
      ADD CONSTRAINT "shipment_attachments_shipment_id_fkey"
      FOREIGN KEY ("shipment_id") REFERENCES "shipments"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
