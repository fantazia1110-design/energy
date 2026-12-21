-- P0 number integrity: landed cost (shipping/customs) on purchase orders and
-- goods receipts, receipt discount/tax breakdown, sales-return tax reversal.
ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS shipping_amount numeric(15,2) NOT NULL DEFAULT 0;
ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS customs_amount numeric(15,2) NOT NULL DEFAULT 0;
ALTER TABLE goods_receipts ADD COLUMN IF NOT EXISTS discount_amount numeric(15,2) NOT NULL DEFAULT 0;
ALTER TABLE goods_receipts ADD COLUMN IF NOT EXISTS tax_amount numeric(15,2) NOT NULL DEFAULT 0;
ALTER TABLE goods_receipts ADD COLUMN IF NOT EXISTS shipping_amount numeric(15,2) NOT NULL DEFAULT 0;
ALTER TABLE goods_receipts ADD COLUMN IF NOT EXISTS customs_amount numeric(15,2) NOT NULL DEFAULT 0;
ALTER TABLE sales_returns ADD COLUMN IF NOT EXISTS tax_amount numeric(15,2) NOT NULL DEFAULT 0;
