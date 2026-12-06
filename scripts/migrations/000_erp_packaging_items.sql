-- 000: إنشاء جدول packaging_items (مطابق لـ src/db/schema.ts)
-- هذا الجدول كان مفقودًا في desktop-resources/db/schema.sql ويُشار إليه في 004/007 ALTER
-- يجب تنفيذه قبل 004. آمن: IF NOT EXISTS ولا يحذف بيانات.

CREATE TABLE IF NOT EXISTS packaging_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id),
  code varchar(50),
  name jsonb NOT NULL,
  type varchar(50),
  category varchar(50),
  material varchar(50),
  dimensions jsonb,
  capacity numeric(15, 4),
  capacity_unit_id uuid REFERENCES units(id),
  current_price numeric(15, 4) DEFAULT '0',
  avg_cost numeric(15, 6) NOT NULL DEFAULT '0',
  current_quantity numeric(15, 4) DEFAULT '0',
  reserved_quantity numeric(15, 4) DEFAULT '0',
  min_stock numeric(15, 4) DEFAULT '0',
  max_stock numeric(15, 4),
  supplier_id uuid REFERENCES suppliers(id),
  is_sterile boolean NOT NULL DEFAULT false,
  is_printable boolean NOT NULL DEFAULT false,
  artwork_file text,
  print_status varchar(20) DEFAULT 'pending',
  notes text,
  barcode varchar(100),
  images jsonb DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_packaging_items_code ON packaging_items(code);
