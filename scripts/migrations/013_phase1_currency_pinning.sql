-- Phase 1d — Additive currency pinning (header-level only, NULL for history).
-- IF NOT EXISTS: safe to re-run. No DROP, no DELETE, no backfill, no EGP default.
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS currency_code varchar(3);
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS base_currency_code varchar(10);
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS exchange_rate decimal(20,6);
ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS currency_code varchar(3);
ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS base_currency_code varchar(10);
ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS exchange_rate decimal(20,6);
ALTER TABLE goods_receipts ADD COLUMN IF NOT EXISTS currency_code varchar(3);
ALTER TABLE goods_receipts ADD COLUMN IF NOT EXISTS base_currency_code varchar(10);
ALTER TABLE goods_receipts ADD COLUMN IF NOT EXISTS exchange_rate decimal(20,6);
CREATE INDEX IF NOT EXISTS idx_invoices_currency ON invoices(currency_code);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_currency ON purchase_orders(currency_code);
CREATE INDEX IF NOT EXISTS idx_goods_receipts_currency ON goods_receipts(currency_code);
-- Items keep entering via header exchange (Phase 1d scope = header). Line-level pinning only after 1c B1 audit decision; NOT in this migration.
