-- ============================================================
-- 007 - Purchases & receiving (additive & safe - no data deletion)
-- purchase_orders + lines + goods_receipts + lines
-- + supplier_account_movements + supplier_payments
-- + avg_cost columns (D1: moving weighted average)
-- ============================================================

-- ---------- أوامر الشراء ----------
CREATE TABLE IF NOT EXISTS purchase_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid,
  section varchar(20),
  po_number varchar(50) NOT NULL,
  supplier_id uuid NOT NULL REFERENCES suppliers(id),
  order_date timestamp NOT NULL DEFAULT now(),
  expected_date timestamp,
  status varchar(20) NOT NULL DEFAULT 'draft', -- draft, approved, partial, received, cancelled
  subtotal numeric(15, 2) NOT NULL DEFAULT '0',
  discount_amount numeric(15, 2) NOT NULL DEFAULT '0',
  tax_amount numeric(15, 2) NOT NULL DEFAULT '0',
  total numeric(15, 2) NOT NULL DEFAULT '0',
  paid_amount numeric(15, 2) NOT NULL DEFAULT '0',
  notes text,
  created_by uuid,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_purchase_orders_number ON purchase_orders(po_number);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_supplier ON purchase_orders(supplier_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_status ON purchase_orders(status);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_section ON purchase_orders(section);

-- ---------- بنود أمر الشراء ----------
CREATE TABLE IF NOT EXISTS purchase_order_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  po_id uuid NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  item_type varchar(20) NOT NULL, -- raw_material, packaging
  item_id uuid NOT NULL,
  unit_id uuid,
  quantity numeric(15, 4) NOT NULL DEFAULT '0',
  unit_price numeric(15, 4) NOT NULL DEFAULT '0',
  discount_amount numeric(15, 2) NOT NULL DEFAULT '0',
  line_total numeric(15, 2) NOT NULL DEFAULT '0',
  received_quantity numeric(15, 4) NOT NULL DEFAULT '0',
  notes text,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_purchase_order_lines_po ON purchase_order_lines(po_id);

-- ---------- أذون الاستلام ----------
CREATE TABLE IF NOT EXISTS goods_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid,
  section varchar(20),
  grn_number varchar(50) NOT NULL,
  po_id uuid REFERENCES purchase_orders(id),
  supplier_id uuid NOT NULL REFERENCES suppliers(id),
  receipt_date timestamp NOT NULL DEFAULT now(),
  status varchar(20) NOT NULL DEFAULT 'posted', -- posted, cancelled
  is_credit boolean NOT NULL DEFAULT false, -- آجل: يُضاف لرصيد المورد
  total numeric(15, 2) NOT NULL DEFAULT '0',
  notes text,
  created_by uuid,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_goods_receipts_number ON goods_receipts(grn_number);
CREATE INDEX IF NOT EXISTS idx_goods_receipts_supplier ON goods_receipts(supplier_id);
CREATE INDEX IF NOT EXISTS idx_goods_receipts_po ON goods_receipts(po_id);

-- ---------- بنود إذن الاستلام ----------
CREATE TABLE IF NOT EXISTS goods_receipt_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_id uuid NOT NULL REFERENCES goods_receipts(id) ON DELETE CASCADE,
  po_line_id uuid REFERENCES purchase_order_lines(id),
  item_type varchar(20) NOT NULL,
  item_id uuid NOT NULL,
  unit_id uuid,
  quantity numeric(15, 4) NOT NULL DEFAULT '0',
  unit_price numeric(15, 4) NOT NULL DEFAULT '0',
  line_total numeric(15, 2) NOT NULL DEFAULT '0',
  batch_number varchar(100),
  expiry_date date,
  notes text,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_goods_receipt_lines_receipt ON goods_receipt_lines(receipt_id);
CREATE INDEX IF NOT EXISTS idx_goods_receipt_lines_item ON goods_receipt_lines(item_id);
CREATE INDEX IF NOT EXISTS idx_goods_receipt_lines_expiry ON goods_receipt_lines(expiry_date);

-- ---------- حركات حساب المورد ----------
CREATE TABLE IF NOT EXISTS supplier_account_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id uuid NOT NULL REFERENCES suppliers(id),
  movement_type varchar(20) NOT NULL, -- credit (نزيد ما لنا للمورد), debit (ندفع)
  amount numeric(15, 2) NOT NULL,
  balance_before numeric(15, 2) NOT NULL,
  balance_after numeric(15, 2) NOT NULL,
  reference_type varchar(50) NOT NULL, -- receipt, payment, return
  reference_id uuid NOT NULL,
  description text,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_supplier_account_movements_supplier
  ON supplier_account_movements(supplier_id, created_at DESC);

-- ---------- مدفوعات الموردين ----------
CREATE TABLE IF NOT EXISTS supplier_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid,
  supplier_id uuid NOT NULL REFERENCES suppliers(id),
  amount numeric(15, 2) NOT NULL,
  payment_method varchar(30) NOT NULL DEFAULT 'cash',
  payment_date timestamp NOT NULL DEFAULT now(),
  reference_number varchar(100),
  notes text,
  created_by uuid,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_supplier_payments_supplier ON supplier_payments(supplier_id);

-- ---------- سياسة التكلفة (D1): المتوسط المرجّح المتحرك ----------
ALTER TABLE raw_materials   ADD COLUMN IF NOT EXISTS avg_cost numeric(15, 6) NOT NULL DEFAULT '0';
ALTER TABLE packaging_items ADD COLUMN IF NOT EXISTS avg_cost numeric(15, 6) NOT NULL DEFAULT '0';
ALTER TABLE products        ADD COLUMN IF NOT EXISTS avg_cost numeric(15, 6) NOT NULL DEFAULT '0';
