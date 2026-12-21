-- Rollback 023: drop lot tables/columns. Aggregate stock balances and
-- movements are unaffected (lot data is a breakdown layer on top of them).
ALTER TABLE packaging_items DROP COLUMN IF EXISTS shelf_life_days;
ALTER TABLE products DROP COLUMN IF EXISTS shelf_life_days;
ALTER TABLE raw_materials DROP COLUMN IF EXISTS shelf_life_days;
ALTER TABLE goods_receipt_lines DROP CONSTRAINT IF EXISTS goods_receipt_lines_lot_id_fk;
ALTER TABLE goods_receipt_lines DROP COLUMN IF EXISTS lot_id;
ALTER TABLE inventory_movements DROP CONSTRAINT IF EXISTS inventory_movements_lot_id_fk;
ALTER TABLE inventory_movements DROP COLUMN IF EXISTS lot_id;
DROP TABLE IF EXISTS stock_lot_allocations;
DROP TABLE IF EXISTS stock_lots;
