-- Production improvement: WIP/bulk stage, actual consumption variance,
-- structured quality check / COA fields.
-- Additive only: nullable/defaulted columns on production tables.
-- Existing batches keep working: wip_stage defaults to 'bulk', quality
-- fields stay NULL (free-text quality_notes remains valid), variance
-- columns stay NULL/0 for batches completed before this migration.

ALTER TABLE production_batches ADD COLUMN IF NOT EXISTS wip_stage varchar(20) NOT NULL DEFAULT 'bulk';
ALTER TABLE production_batches ADD COLUMN IF NOT EXISTS bulk_quantity numeric(15,4);
ALTER TABLE production_batches ADD COLUMN IF NOT EXISTS quality_result varchar(20);
ALTER TABLE production_batches ADD COLUMN IF NOT EXISTS coa_number varchar(80);
ALTER TABLE production_batches ADD COLUMN IF NOT EXISTS quality_checked_by varchar(120);
ALTER TABLE production_batches ADD COLUMN IF NOT EXISTS quality_checked_at timestamp;
ALTER TABLE production_batches ADD COLUMN IF NOT EXISTS consumption_variance_cost numeric(15,4);

-- Actual vs planned per raw-material line (planned/actual already exist,
-- both in the stock unit; variance = actual - planned at price_at_time).
ALTER TABLE production_consumption ADD COLUMN IF NOT EXISTS variance_quantity numeric(15,6);
ALTER TABLE production_consumption ADD COLUMN IF NOT EXISTS variance_cost numeric(15,4);

-- Packaging lines only stored the consumed quantity; add the planned side
-- and variance so packaging deviation is visible like raw materials.
ALTER TABLE production_packaging_consumption ADD COLUMN IF NOT EXISTS planned_quantity numeric(15,4);
ALTER TABLE production_packaging_consumption ADD COLUMN IF NOT EXISTS actual_quantity numeric(15,4);
ALTER TABLE production_packaging_consumption ADD COLUMN IF NOT EXISTS variance_quantity numeric(15,4);
ALTER TABLE production_packaging_consumption ADD COLUMN IF NOT EXISTS variance_cost numeric(15,4);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'production_batches_wip_stage_chk') THEN
    ALTER TABLE production_batches ADD CONSTRAINT production_batches_wip_stage_chk
      CHECK (wip_stage IN ('bulk','filling','quality_check','finished'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'production_batches_quality_result_chk') THEN
    ALTER TABLE production_batches ADD CONSTRAINT production_batches_quality_result_chk
      CHECK (quality_result IS NULL OR quality_result IN ('passed','conditional','failed'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'production_batches_bulk_quantity_chk') THEN
    ALTER TABLE production_batches ADD CONSTRAINT production_batches_bulk_quantity_chk
      CHECK (bulk_quantity IS NULL OR bulk_quantity >= 0);
  END IF;
END $$;

-- Backfill stage from status for batches that predate the column.
UPDATE production_batches SET wip_stage = 'finished'
  WHERE status = 'completed' AND wip_stage = 'bulk';
UPDATE production_batches SET wip_stage = 'quality_check'
  WHERE status = 'quality_check' AND wip_stage = 'bulk';

CREATE INDEX IF NOT EXISTS idx_production_batches_wip_stage
  ON production_batches(wip_stage);
CREATE INDEX IF NOT EXISTS idx_production_batches_quality_result
  ON production_batches(quality_result);

-- COA lookup / duplicate guard (service enforces one COA per batch per org;
-- a unique index is intentionally not added so legacy duplicates cannot
-- block the migration — the service rejects new duplicates).
CREATE INDEX IF NOT EXISTS idx_production_batches_coa_number
  ON production_batches (lower(trim(coa_number)))
  WHERE coa_number IS NOT NULL;
