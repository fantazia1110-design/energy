-- ============================================================
-- 009 — نقطة البيع POS (إضافي وآمن — بلا حذف بيانات)
-- pos_shifts + pos_held_sales + invoice_payments
-- + invoices.pos_shift_id (ربط الفاتورة بالوردية)
-- ============================================================

-- ---------- ورديات الكاشير ----------
CREATE TABLE IF NOT EXISTS pos_shifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid,
  user_id uuid,
  section varchar(20),
  opened_at timestamp NOT NULL DEFAULT now(),
  closed_at timestamp,
  opening_cash numeric(15, 2) NOT NULL DEFAULT '0',
  expected_cash numeric(15, 2) NOT NULL DEFAULT '0',
  counted_cash numeric(15, 2),
  difference numeric(15, 2),
  status varchar(20) NOT NULL DEFAULT 'open', -- open, closed
  notes text,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pos_shifts_status ON pos_shifts(status);
CREATE INDEX IF NOT EXISTS idx_pos_shifts_section ON pos_shifts(section);
CREATE INDEX IF NOT EXISTS idx_pos_shifts_opened ON pos_shifts(opened_at);

-- وردية مفتوحة واحدة كحد أقصى لكل قسم (قيد جزئي إضافي)
CREATE UNIQUE INDEX IF NOT EXISTS uq_pos_shifts_open_section
  ON pos_shifts(section)
  WHERE status = 'open';

-- ---------- الفواتير المعلّقة ----------
CREATE TABLE IF NOT EXISTS pos_held_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid,
  shift_id uuid REFERENCES pos_shifts(id),
  section varchar(20),
  label varchar(255),
  payload jsonb NOT NULL,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pos_held_sales_shift ON pos_held_sales(shift_id);
CREATE INDEX IF NOT EXISTS idx_pos_held_sales_section ON pos_held_sales(section);

-- ---------- دفعات الفاتورة (الدفع المختلط) ----------
CREATE TABLE IF NOT EXISTS invoice_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid,
  invoice_id uuid NOT NULL REFERENCES invoices(id),
  method payment_method NOT NULL,
  amount numeric(15, 2) NOT NULL DEFAULT '0',
  reference_number varchar(100),
  notes text,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_invoice_payments_invoice ON invoice_payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_payments_method ON invoice_payments(method);

-- ---------- ربط الفاتورة بالوردية (اختياري للفواتير غير الكاشيرية) ----------
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS pos_shift_id uuid REFERENCES pos_shifts(id);
CREATE INDEX IF NOT EXISTS idx_invoices_pos_shift ON invoices(pos_shift_id);
