ALTER TABLE invoice_items DROP COLUMN IF EXISTS price_source;
ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_price_type_chk;
ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_price_list_id_fk;
ALTER TABLE invoices DROP COLUMN IF EXISTS price_list_id;
ALTER TABLE invoices DROP COLUMN IF EXISTS price_type;
ALTER TABLE customers DROP CONSTRAINT IF EXISTS customers_price_list_id_fk;
ALTER TABLE customers DROP COLUMN IF EXISTS price_list_id;
DROP TABLE IF EXISTS price_list_items;
DROP TABLE IF EXISTS price_lists;
