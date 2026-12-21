-- Phase 4 (audit): purchase returns + cheques + ETA e-invoice foundation.
-- Additive only: new tables + nullable tax/ETA columns. No existing rows or
-- flows change; purchase returns post against goods receipts, cheques carry
-- their own lifecycle, and ETA documents store a built/validated payload
-- only (no external submission, no credentials anywhere in this slice).

ALTER TABLE customers ADD COLUMN IF NOT EXISTS tax_number varchar(20);
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS tax_number varchar(20);
ALTER TABLE products ADD COLUMN IF NOT EXISTS eta_item_code varchar(50);
ALTER TABLE products ADD COLUMN IF NOT EXISTS eta_item_type varchar(10);
ALTER TABLE products ADD COLUMN IF NOT EXISTS eta_unit_type varchar(10);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_eta_item_type_chk') THEN
    ALTER TABLE products ADD CONSTRAINT products_eta_item_type_chk
      CHECK (eta_item_type IS NULL OR eta_item_type IN ('GS1', 'EGS'));
  END IF;
END $$;

-- ============================================================
-- مرتجعات المشتريات (ضد إذن استلام مرحَّل)
-- ============================================================
CREATE TABLE IF NOT EXISTS purchase_returns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id),
  section varchar(20),
  return_number varchar(50) NOT NULL,
  receipt_id uuid NOT NULL REFERENCES goods_receipts(id),
  supplier_id uuid NOT NULL REFERENCES suppliers(id),
  return_date timestamp NOT NULL DEFAULT now(),
  status varchar(20) NOT NULL DEFAULT 'posted',
  -- balance: يُخصم من رصيد المورد (والفائض يُسترد نقدًا) | cash: استرداد نقدي كامل
  refund_method varchar(20) NOT NULL DEFAULT 'balance',
  -- هل ردّ المورد الشحن/الجمارك (landed) أم صارت مصروفًا؟
  landed_recovered boolean NOT NULL DEFAULT false,
  -- كل المبالغ بالعملة الأساسية، منقولة من تكلفة إذن الاستلام الأصلي
  subtotal numeric(15,2) NOT NULL DEFAULT 0,
  tax_amount numeric(15,2) NOT NULL DEFAULT 0,
  landed_amount numeric(15,2) NOT NULL DEFAULT 0,
  inventory_amount numeric(15,2) NOT NULL DEFAULT 0,
  total numeric(15,2) NOT NULL DEFAULT 0,
  balance_applied numeric(15,2) NOT NULL DEFAULT 0,
  refund_amount numeric(15,2) NOT NULL DEFAULT 0,
  currency_code varchar(3),
  base_currency_code varchar(10),
  exchange_rate numeric(20,6),
  warehouse_id uuid REFERENCES warehouses(id),
  reason text,
  notes text,
  created_by uuid REFERENCES users(id),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  CONSTRAINT purchase_returns_status_chk CHECK (status IN ('posted', 'cancelled')),
  CONSTRAINT purchase_returns_refund_chk CHECK (refund_method IN ('balance', 'cash')),
  CONSTRAINT purchase_returns_amounts_chk CHECK (
    subtotal >= 0 AND tax_amount >= 0 AND landed_amount >= 0
    AND inventory_amount >= 0 AND total >= 0
    AND balance_applied >= 0 AND refund_amount >= 0
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS purchase_returns_number_uq
  ON purchase_returns (return_number);
CREATE INDEX IF NOT EXISTS purchase_returns_receipt_idx
  ON purchase_returns (receipt_id, status);
CREATE INDEX IF NOT EXISTS purchase_returns_supplier_idx
  ON purchase_returns (supplier_id, return_date);

CREATE TABLE IF NOT EXISTS purchase_return_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  return_id uuid NOT NULL REFERENCES purchase_returns(id) ON DELETE CASCADE,
  receipt_line_id uuid NOT NULL REFERENCES goods_receipt_lines(id),
  item_type varchar(20) NOT NULL,
  item_id uuid NOT NULL,
  unit_id uuid,
  quantity numeric(15,4) NOT NULL,
  stock_quantity numeric(15,4) NOT NULL DEFAULT 0,
  unit_price numeric(15,4) NOT NULL DEFAULT 0,
  -- قيمة المخزون المُخرجة بالأساسية (شاملة landed) ونصيبها من المستحق والضريبة
  line_total numeric(15,2) NOT NULL DEFAULT 0,
  payable_amount numeric(15,2) NOT NULL DEFAULT 0,
  tax_amount numeric(15,2) NOT NULL DEFAULT 0,
  batch_number varchar(100),
  notes text,
  created_at timestamp NOT NULL DEFAULT now(),
  CONSTRAINT purchase_return_lines_item_type_chk
    CHECK (item_type IN ('raw_material', 'packaging', 'product')),
  CONSTRAINT purchase_return_lines_qty_chk CHECK (quantity > 0 AND stock_quantity >= 0),
  CONSTRAINT purchase_return_lines_amounts_chk
    CHECK (line_total >= 0 AND payable_amount >= 0 AND tax_amount >= 0)
);

CREATE INDEX IF NOT EXISTS purchase_return_lines_return_idx
  ON purchase_return_lines (return_id);
CREATE INDEX IF NOT EXISTS purchase_return_lines_receipt_line_idx
  ON purchase_return_lines (receipt_line_id);

-- ============================================================
-- الشيكات: صادرة لمورد / واردة من عميل
-- issued|received (قيد التحصيل) -> cleared | bounced | cancelled
-- ============================================================
CREATE TABLE IF NOT EXISTS cheques (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id),
  section varchar(20),
  direction varchar(20) NOT NULL,
  status varchar(20) NOT NULL,
  cheque_number varchar(50) NOT NULL,
  bank_name varchar(100) NOT NULL,
  branch_name varchar(100),
  amount numeric(15,2) NOT NULL,
  currency_code varchar(3),
  issue_date date NOT NULL DEFAULT CURRENT_DATE,
  due_date date NOT NULL,
  supplier_id uuid REFERENCES suppliers(id),
  customer_id uuid REFERENCES customers(id),
  party_name varchar(255),
  reference_type varchar(50),
  reference_id uuid,
  cleared_date date,
  bounced_date date,
  bounce_reason text,
  cancelled_date date,
  notes text,
  created_by uuid REFERENCES users(id),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  CONSTRAINT cheques_direction_chk CHECK (direction IN ('issued', 'received')),
  CONSTRAINT cheques_status_chk
    CHECK (status IN ('issued', 'received', 'cleared', 'bounced', 'cancelled')),
  CONSTRAINT cheques_status_direction_chk CHECK (
    (direction = 'issued' AND status IN ('issued', 'cleared', 'bounced', 'cancelled'))
    OR (direction = 'received' AND status IN ('received', 'cleared', 'bounced', 'cancelled'))
  ),
  CONSTRAINT cheques_party_chk CHECK (
    (direction = 'issued' AND supplier_id IS NOT NULL AND customer_id IS NULL)
    OR (direction = 'received' AND customer_id IS NOT NULL AND supplier_id IS NULL)
  ),
  CONSTRAINT cheques_amount_chk CHECK (amount > 0),
  CONSTRAINT cheques_dates_chk CHECK (due_date >= issue_date)
);

CREATE UNIQUE INDEX IF NOT EXISTS cheques_number_uq ON cheques (
  COALESCE(organization_id, '00000000-0000-0000-0000-000000000000'::uuid),
  direction, lower(bank_name), cheque_number
);
CREATE INDEX IF NOT EXISTS cheques_status_due_idx ON cheques (status, due_date);
CREATE INDEX IF NOT EXISTS cheques_supplier_idx ON cheques (supplier_id);
CREATE INDEX IF NOT EXISTS cheques_customer_idx ON cheques (customer_id);

CREATE TABLE IF NOT EXISTS cheque_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cheque_id uuid NOT NULL REFERENCES cheques(id) ON DELETE CASCADE,
  from_status varchar(20),
  to_status varchar(20) NOT NULL,
  event_date date NOT NULL DEFAULT CURRENT_DATE,
  reason text,
  created_by uuid REFERENCES users(id),
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS cheque_events_cheque_idx
  ON cheque_events (cheque_id, created_at);

-- ============================================================
-- مستندات الفاتورة الإلكترونية ETA — بناء وتحقق وحفظ فقط.
-- الإرسال الفعلي والتوقيع وبيانات الاعتماد خارج هذه الشريحة؛
-- أعمدة الإرسال موجودة فارغة لمرحلة لاحقة ولا تُملأ من هنا.
-- ============================================================
CREATE TABLE IF NOT EXISTS eta_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id),
  section varchar(20),
  invoice_id uuid REFERENCES invoices(id),
  document_type varchar(5) NOT NULL DEFAULT 'I',
  document_type_version varchar(10) NOT NULL DEFAULT '1.0',
  internal_id varchar(100) NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'draft',
  issuer_tax_id varchar(20),
  receiver_tax_id varchar(20),
  payload jsonb NOT NULL,
  validation_errors jsonb NOT NULL DEFAULT '[]'::jsonb,
  validation_warnings jsonb NOT NULL DEFAULT '[]'::jsonb,
  total_amount numeric(15,2),
  eta_uuid varchar(100),
  eta_long_id varchar(255),
  submitted_at timestamp,
  created_by uuid REFERENCES users(id),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  CONSTRAINT eta_documents_type_chk CHECK (document_type IN ('I', 'C', 'D')),
  CONSTRAINT eta_documents_status_chk
    CHECK (status IN ('draft', 'ready', 'submitted', 'accepted', 'rejected', 'cancelled'))
);

CREATE UNIQUE INDEX IF NOT EXISTS eta_documents_internal_uq ON eta_documents (
  COALESCE(organization_id, '00000000-0000-0000-0000-000000000000'::uuid),
  document_type, internal_id
);
CREATE INDEX IF NOT EXISTS eta_documents_invoice_idx ON eta_documents (invoice_id);
CREATE INDEX IF NOT EXISTS eta_documents_status_idx ON eta_documents (status, created_at);
