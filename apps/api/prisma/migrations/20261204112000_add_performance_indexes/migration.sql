-- CreateIndex
CREATE INDEX IF NOT EXISTS "orders_store_id_idx" ON "orders"("store_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "shipments_merchant_id_created_at_idx" ON "shipments"("merchant_id", "created_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "refresh_sessions_expires_at_idx" ON "refresh_sessions"("expires_at");
