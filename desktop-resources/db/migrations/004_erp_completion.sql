-- ============================================================
-- 004 — استكمال دورة ERP/MRP (إضافي وآمن — لا حذف بيانات)
-- ============================================================

-- ---------- قيم التعداد المطلوبة ----------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'movement_type' AND e.enumlabel = 'production_output'
  ) THEN
    ALTER TYPE movement_type ADD VALUE 'production_output';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'movement_type' AND e.enumlabel = 'reservation'
  ) THEN
    ALTER TYPE movement_type ADD VALUE 'reservation';
  END IF;
END $$;

-- ---------- المواد الخام: كثافة + باركود ----------
ALTER TABLE raw_materials ADD COLUMN IF NOT EXISTS density numeric(15, 6);
ALTER TABLE raw_materials ADD COLUMN IF NOT EXISTS barcode varchar(100);

-- ---------- المنتجات: فصل المصنّع عن المشترى + باركود + وحدة ----------
ALTER TABLE products ADD COLUMN IF NOT EXISTS product_type varchar(20) DEFAULT 'manufactured';
ALTER TABLE products ADD COLUMN IF NOT EXISTS barcode varchar(100);
ALTER TABLE products ADD COLUMN IF NOT EXISTS unit_id uuid;
ALTER TABLE products ADD COLUMN IF NOT EXISTS source_batch_id uuid;
ALTER TABLE products ADD COLUMN IF NOT EXISTS expiry_date timestamp;
ALTER TABLE products ADD COLUMN IF NOT EXISTS density numeric(15, 6);
ALTER TABLE products ADD COLUMN IF NOT EXISTS emoji varchar(16);
ALTER TABLE products ADD COLUMN IF NOT EXISTS purchase_price numeric(15, 4) DEFAULT '0';

-- ---------- التعبئة: مخزون محجوز + باركود ----------
ALTER TABLE packaging_items ADD COLUMN IF NOT EXISTS reserved_quantity numeric(15, 4) DEFAULT '0';
ALTER TABLE packaging_items ADD COLUMN IF NOT EXISTS barcode varchar(100);

-- ---------- دفعات التصنيع: لقطة التركيبة ----------
ALTER TABLE production_batches ADD COLUMN IF NOT EXISTS formula_snapshot jsonb;
ALTER TABLE production_batches ADD COLUMN IF NOT EXISTS reservation_status varchar(20) DEFAULT 'none';

-- ---------- الفواتير: التكلفة والربح وطريقة الدفع ----------
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS cost_total numeric(15, 2) DEFAULT '0';
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS profit numeric(15, 2) DEFAULT '0';
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS payment_method payment_method;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS return_amount numeric(15, 2) DEFAULT '0';

-- ============================================================
-- ربط المنتج بأنواع التعبئة (متعدد لكل منتج)
-- ============================================================
CREATE TABLE IF NOT EXISTS product_packaging (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL,
  packaging_item_id uuid NOT NULL,
  quantity numeric(15, 4) NOT NULL DEFAULT '1',
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_packaging_product ON product_packaging(product_id);

-- ============================================================
-- حجوزات المخزون
-- ============================================================
CREATE TABLE IF NOT EXISTS stock_reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid,
  item_type varchar(20) NOT NULL,
  item_id uuid NOT NULL,
  quantity numeric(15, 4) NOT NULL,
  reference_type varchar(50) NOT NULL,
  reference_id uuid NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'active',
  created_at timestamp NOT NULL DEFAULT now(),
  released_at timestamp,
  consumed_at timestamp
);

CREATE INDEX IF NOT EXISTS idx_stock_reservations_item ON stock_reservations(item_type, item_id, status);
CREATE INDEX IF NOT EXISTS idx_stock_reservations_reference ON stock_reservations(reference_type, reference_id, status);

-- ============================================================
-- استهلاك التعبئة في التصنيع
-- ============================================================
CREATE TABLE IF NOT EXISTS production_packaging_consumption (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL,
  packaging_item_id uuid NOT NULL,
  quantity numeric(15, 4) NOT NULL,
  price_at_time numeric(15, 4) NOT NULL DEFAULT '0',
  total_cost numeric(15, 4) DEFAULT '0',
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_production_packaging_batch ON production_packaging_consumption(batch_id);

-- ============================================================
-- مرتجعات المبيعات
-- ============================================================
CREATE TABLE IF NOT EXISTS sales_returns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid,
  section varchar(20),
  return_number varchar(50) NOT NULL,
  invoice_id uuid NOT NULL,
  customer_id uuid NOT NULL,
  return_date timestamp NOT NULL DEFAULT now(),
  subtotal numeric(15, 2) NOT NULL DEFAULT '0',
  total numeric(15, 2) NOT NULL DEFAULT '0',
  refund_amount numeric(15, 2) NOT NULL DEFAULT '0',
  reason text,
  status varchar(20) NOT NULL DEFAULT 'confirmed',
  created_by uuid,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sales_return_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  return_id uuid NOT NULL,
  invoice_item_id uuid,
  product_id uuid NOT NULL,
  quantity numeric(15, 4) NOT NULL,
  unit_price numeric(15, 4) NOT NULL,
  total numeric(15, 2) NOT NULL,
  cost_at_time numeric(15, 4) DEFAULT '0'
);

CREATE INDEX IF NOT EXISTS idx_sales_returns_invoice ON sales_returns(invoice_id);
CREATE INDEX IF NOT EXISTS idx_sales_return_items_return ON sales_return_items(return_id);

-- ============================================================
-- فهارس مساعدة
-- ============================================================
CREATE UNIQUE INDEX IF NOT EXISTS uq_products_barcode ON products(barcode) WHERE barcode IS NOT NULL AND barcode <> '';
CREATE UNIQUE INDEX IF NOT EXISTS uq_packaging_items_barcode ON packaging_items(barcode) WHERE barcode IS NOT NULL AND barcode <> '';
CREATE INDEX IF NOT EXISTS idx_products_formula ON products(formula_id);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_ref ON inventory_movements(reference_type, reference_id);
CREATE INDEX IF NOT EXISTS idx_production_consumption_batch ON production_consumption(batch_id);
