-- Rollback 025: drops only what the up migration added.
DROP TABLE IF EXISTS eta_documents;
DROP TABLE IF EXISTS cheque_events;
DROP TABLE IF EXISTS cheques;
DROP TABLE IF EXISTS purchase_return_lines;
DROP TABLE IF EXISTS purchase_returns;
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_eta_item_type_chk;
ALTER TABLE products DROP COLUMN IF EXISTS eta_unit_type;
ALTER TABLE products DROP COLUMN IF EXISTS eta_item_type;
ALTER TABLE products DROP COLUMN IF EXISTS eta_item_code;
ALTER TABLE suppliers DROP COLUMN IF EXISTS tax_number;
ALTER TABLE customers DROP COLUMN IF EXISTS tax_number;
