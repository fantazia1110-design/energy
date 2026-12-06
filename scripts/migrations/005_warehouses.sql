-- ============================================================
-- 005 - Warehouse system (additive & safe - no data deletion)
-- warehouses + warehouse_stocks + stock_transfers + stocktakes
-- + inventory_movements.warehouse_id
-- ============================================================

-- ---------- المستودعات ----------
CREATE TABLE IF NOT EXISTS warehouses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid,
  code varchar(50),
  name jsonb NOT NULL,
  type varchar(30) NOT NULL DEFAULT 'main', -- main, branch, raw, finished, transit
  section varchar(20),
  address text,
  manager varchar(255),
  phone varchar(50),
  notes text,
  is_default boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_warehouses_code
  ON warehouses(code) WHERE code IS NOT NULL AND code <> '';
CREATE INDEX IF NOT EXISTS idx_warehouses_section ON warehouses(section);

-- ---------- أرصدة الأصناف داخل كل مستودع ----------
CREATE TABLE IF NOT EXISTS warehouse_stocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  warehouse_id uuid NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
  item_type varchar(20) NOT NULL, -- raw_material, product, packaging
  item_id uuid NOT NULL,
  quantity numeric(15, 4) NOT NULL DEFAULT '0',
  reserved_quantity numeric(15, 4) NOT NULL DEFAULT '0',
  min_stock numeric(15, 4) NOT NULL DEFAULT '0',
  location varchar(100),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  CONSTRAINT uq_warehouse_stock UNIQUE (warehouse_id, item_type, item_id)
);

CREATE INDEX IF NOT EXISTS idx_warehouse_stocks_item ON warehouse_stocks(item_type, item_id);
CREATE INDEX IF NOT EXISTS idx_warehouse_stocks_warehouse ON warehouse_stocks(warehouse_id);

-- ---------- التحويلات بين المستودعات ----------
CREATE TABLE IF NOT EXISTS stock_transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid,
  transfer_number varchar(50) NOT NULL,
  section varchar(20),
  from_warehouse_id uuid NOT NULL REFERENCES warehouses(id),
  to_warehouse_id uuid NOT NULL REFERENCES warehouses(id),
  status varchar(20) NOT NULL DEFAULT 'completed', -- draft, completed, cancelled
  notes text,
  transferred_at timestamp NOT NULL DEFAULT now(),
  created_by uuid,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stock_transfer_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transfer_id uuid NOT NULL REFERENCES stock_transfers(id) ON DELETE CASCADE,
  item_type varchar(20) NOT NULL,
  item_id uuid NOT NULL,
  quantity numeric(15, 4) NOT NULL,
  unit_id uuid,
  notes text
);

CREATE INDEX IF NOT EXISTS idx_stock_transfers_from ON stock_transfers(from_warehouse_id);
CREATE INDEX IF NOT EXISTS idx_stock_transfers_to ON stock_transfers(to_warehouse_id);
CREATE INDEX IF NOT EXISTS idx_stock_transfer_lines_transfer ON stock_transfer_lines(transfer_id);

-- ---------- الجرد ----------
CREATE TABLE IF NOT EXISTS stocktakes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid,
  stocktake_number varchar(50) NOT NULL,
  section varchar(20),
  warehouse_id uuid NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
  status varchar(20) NOT NULL DEFAULT 'draft', -- draft, counting, posted, cancelled
  count_date timestamp NOT NULL DEFAULT now(),
  notes text,
  created_by uuid,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stocktake_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stocktake_id uuid NOT NULL REFERENCES stocktakes(id) ON DELETE CASCADE,
  item_type varchar(20) NOT NULL,
  item_id uuid NOT NULL,
  system_quantity numeric(15, 4) NOT NULL DEFAULT '0',
  counted_quantity numeric(15, 4) NOT NULL DEFAULT '0',
  difference numeric(15, 4) NOT NULL DEFAULT '0',
  unit_id uuid,
  notes text
);

CREATE INDEX IF NOT EXISTS idx_stocktakes_warehouse ON stocktakes(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_stocktake_lines_stocktake ON stocktake_lines(stocktake_id);

-- ---------- ربط حركات المخزون بالمستودع (اختياري) ----------
ALTER TABLE inventory_movements ADD COLUMN IF NOT EXISTS warehouse_id uuid;
CREATE INDEX IF NOT EXISTS idx_inventory_movements_warehouse ON inventory_movements(warehouse_id);
