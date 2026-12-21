-- Phase 2 (audit): price lists / effective wholesale price in sales.
-- Additive only: new tables + nullable columns. Existing rows keep NULL
-- price_type/price_list_id and sales keep defaulting to retail product price.
CREATE TABLE IF NOT EXISTS price_lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id),
  section varchar(20),
  name jsonb NOT NULL,
  kind varchar(20) NOT NULL DEFAULT 'custom',
  is_default boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  effective_from timestamp,
  effective_to timestamp,
  notes text,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  CONSTRAINT price_lists_kind_chk CHECK (kind IN ('retail','wholesale','custom')),
  CONSTRAINT price_lists_window_chk CHECK (
    effective_from IS NULL OR effective_to IS NULL OR effective_from <= effective_to
  )
);

CREATE INDEX IF NOT EXISTS price_lists_kind_section_idx
  ON price_lists (kind, section, is_active);

CREATE TABLE IF NOT EXISTS price_list_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  price_list_id uuid NOT NULL REFERENCES price_lists(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id),
  min_quantity numeric(15,4) NOT NULL DEFAULT 1,
  unit_price numeric(15,4) NOT NULL,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  CONSTRAINT price_list_items_price_chk CHECK (unit_price > 0),
  CONSTRAINT price_list_items_min_qty_chk CHECK (min_quantity >= 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS price_list_items_list_product_min_uq
  ON price_list_items (price_list_id, product_id, min_quantity);

ALTER TABLE customers ADD COLUMN IF NOT EXISTS price_list_id uuid;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS price_type varchar(20);
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS price_list_id uuid;
ALTER TABLE invoice_items ADD COLUMN IF NOT EXISTS price_source varchar(30);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'customers_price_list_id_fk') THEN
    ALTER TABLE customers ADD CONSTRAINT customers_price_list_id_fk
      FOREIGN KEY (price_list_id) REFERENCES price_lists(id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'invoices_price_list_id_fk') THEN
    ALTER TABLE invoices ADD CONSTRAINT invoices_price_list_id_fk
      FOREIGN KEY (price_list_id) REFERENCES price_lists(id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'invoices_price_type_chk') THEN
    ALTER TABLE invoices ADD CONSTRAINT invoices_price_type_chk
      CHECK (price_type IS NULL OR price_type IN ('retail','wholesale'));
  END IF;
END $$;
