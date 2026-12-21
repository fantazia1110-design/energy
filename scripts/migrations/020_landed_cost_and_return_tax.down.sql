ALTER TABLE purchase_orders DROP COLUMN IF EXISTS shipping_amount;
ALTER TABLE purchase_orders DROP COLUMN IF EXISTS customs_amount;
ALTER TABLE goods_receipts DROP COLUMN IF EXISTS discount_amount;
ALTER TABLE goods_receipts DROP COLUMN IF EXISTS tax_amount;
ALTER TABLE goods_receipts DROP COLUMN IF EXISTS shipping_amount;
ALTER TABLE goods_receipts DROP COLUMN IF EXISTS customs_amount;
ALTER TABLE sales_returns DROP COLUMN IF EXISTS tax_amount;
