ALTER TABLE goods_receipts DROP COLUMN IF EXISTS warehouse_id;
ALTER TABLE production_batches DROP COLUMN IF EXISTS consumption_warehouse_id;
ALTER TABLE production_batches DROP COLUMN IF EXISTS output_warehouse_id;
ALTER TABLE raw_materials DROP COLUMN IF EXISTS warehouse_id;
ALTER TABLE products DROP COLUMN IF EXISTS warehouse_id;
ALTER TABLE packaging_items DROP COLUMN IF EXISTS warehouse_id;
