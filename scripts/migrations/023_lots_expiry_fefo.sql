-- Phase 1 (audit): lots / expiry / FEFO backend foundation.
-- Additive only: two new tables + nullable columns. Existing stock rows are
-- untouched and keep working as untracked (legacy) quantity; a lot row is
-- created only when an inbound movement carries lot data (batch/expiry), and
-- outbound movements consume lots FEFO (earliest expiry first) when lots
-- exist. Nothing here rewrites balances, costs, or historical movements.
--
-- stock_lots: one row per received/produced lot of an item in a warehouse.
--   quantity          = remaining physical quantity (stock unit, 4dp)
--   reserved_quantity = part of quantity reserved (e.g. production batch)
--   expiry_date       = DATE, inclusive: the lot is usable ON that day and
--                       expired from the next day (same convention as
--                       goods_receipt_lines.expiry_date).
--   status            = active | depleted | quarantined | disposed
--                       (expired is derived from expiry_date, not stored,
--                       so it can never go stale).
CREATE TABLE IF NOT EXISTS stock_lots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id),
  section varchar(20),
  item_type varchar(20) NOT NULL,
  item_id uuid NOT NULL,
  lot_number varchar(100),
  warehouse_id uuid REFERENCES warehouses(id),
  quantity numeric(15,4) NOT NULL DEFAULT 0,
  reserved_quantity numeric(15,4) NOT NULL DEFAULT 0,
  initial_quantity numeric(15,4) NOT NULL DEFAULT 0,
  unit_id uuid REFERENCES units(id),
  unit_cost numeric(15,6) NOT NULL DEFAULT 0,
  manufacture_date date,
  expiry_date date,
  received_at timestamp NOT NULL DEFAULT now(),
  supplier_id uuid REFERENCES suppliers(id),
  source_type varchar(50),
  source_id uuid,
  status varchar(20) NOT NULL DEFAULT 'active',
  notes text,
  created_by uuid REFERENCES users(id),
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  CONSTRAINT stock_lots_item_type_chk CHECK (item_type IN ('raw_material','product','packaging')),
  CONSTRAINT stock_lots_status_chk CHECK (status IN ('active','depleted','quarantined','disposed')),
  CONSTRAINT stock_lots_qty_chk CHECK (quantity >= 0 AND initial_quantity >= 0),
  CONSTRAINT stock_lots_reserved_chk CHECK (reserved_quantity >= 0 AND reserved_quantity <= quantity),
  CONSTRAINT stock_lots_dates_chk CHECK (
    manufacture_date IS NULL OR expiry_date IS NULL OR manufacture_date <= expiry_date
  )
);

-- FEFO scan for one item: earliest expiry first, no-expiry lots last.
CREATE INDEX IF NOT EXISTS stock_lots_item_fefo_idx
  ON stock_lots (item_type, item_id, expiry_date, received_at);
CREATE INDEX IF NOT EXISTS stock_lots_warehouse_item_idx
  ON stock_lots (warehouse_id, item_type, item_id);
-- Expiry alerts: only lots that still hold stock matter.
CREATE INDEX IF NOT EXISTS stock_lots_expiry_open_idx
  ON stock_lots (expiry_date) WHERE quantity > 0 AND expiry_date IS NOT NULL;
CREATE INDEX IF NOT EXISTS stock_lots_org_expiry_idx
  ON stock_lots (organization_id, expiry_date);

-- stock_lot_allocations: append-only ledger of every lot quantity change.
--   direction in      = inbound receipt/production into the lot
--             out     = outbound consumption (sale/production/damage/...)
--             reserve = quantity reserved for a reference (batch/order)
--             release = reservation given back
-- reference_type/reference_id point at the business document
-- (goods_receipt, production_batch, invoice, ...); movement_id links the
-- inventory_movements row that carried the aggregate quantity change.
CREATE TABLE IF NOT EXISTS stock_lot_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id),
  lot_id uuid NOT NULL REFERENCES stock_lots(id),
  item_type varchar(20) NOT NULL,
  item_id uuid NOT NULL,
  warehouse_id uuid REFERENCES warehouses(id),
  quantity numeric(15,4) NOT NULL,
  direction varchar(10) NOT NULL,
  movement_id uuid REFERENCES inventory_movements(id),
  reference_type varchar(50),
  reference_id uuid,
  unit_cost numeric(15,6),
  notes text,
  created_by uuid REFERENCES users(id),
  created_at timestamp NOT NULL DEFAULT now(),
  CONSTRAINT stock_lot_allocations_direction_chk CHECK (direction IN ('in','out','reserve','release')),
  CONSTRAINT stock_lot_allocations_qty_chk CHECK (quantity > 0),
  CONSTRAINT stock_lot_allocations_item_type_chk CHECK (item_type IN ('raw_material','product','packaging'))
);

CREATE INDEX IF NOT EXISTS stock_lot_allocations_lot_idx
  ON stock_lot_allocations (lot_id, created_at);
CREATE INDEX IF NOT EXISTS stock_lot_allocations_reference_idx
  ON stock_lot_allocations (reference_type, reference_id);
CREATE INDEX IF NOT EXISTS stock_lot_allocations_movement_idx
  ON stock_lot_allocations (movement_id);

-- Single-lot shortcut on the movement/receipt line (multi-lot outbound
-- detail lives in stock_lot_allocations). Nullable: old rows stay NULL.
ALTER TABLE inventory_movements ADD COLUMN IF NOT EXISTS lot_id uuid;
ALTER TABLE goods_receipt_lines ADD COLUMN IF NOT EXISTS lot_id uuid;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'inventory_movements_lot_id_fk') THEN
    ALTER TABLE inventory_movements ADD CONSTRAINT inventory_movements_lot_id_fk
      FOREIGN KEY (lot_id) REFERENCES stock_lots(id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'goods_receipt_lines_lot_id_fk') THEN
    ALTER TABLE goods_receipt_lines ADD CONSTRAINT goods_receipt_lines_lot_id_fk
      FOREIGN KEY (lot_id) REFERENCES stock_lots(id);
  END IF;
END $$;

-- Default shelf life per item, so receipt/production can derive expiry_date
-- (manufacture/receipt date + shelf_life_days) when the supplier/batch does
-- not state one explicitly. NULL = no default, expiry stays unknown.
ALTER TABLE raw_materials ADD COLUMN IF NOT EXISTS shelf_life_days integer;
ALTER TABLE products ADD COLUMN IF NOT EXISTS shelf_life_days integer;
ALTER TABLE packaging_items ADD COLUMN IF NOT EXISTS shelf_life_days integer;
