-- P0 warehouse sync: one balance row per (warehouse, item). Merge any
-- duplicates first (sum quantities/reserved) so the unique index can build.
WITH dup AS (
  SELECT warehouse_id, item_type, item_id,
         (array_agg(id ORDER BY created_at))[1] AS keep_id,
         sum(quantity) AS qty, sum(reserved_quantity) AS reserved
  FROM warehouse_stocks
  GROUP BY warehouse_id, item_type, item_id
  HAVING count(*) > 1
)
UPDATE warehouse_stocks w
SET quantity = d.qty, reserved_quantity = d.reserved, updated_at = now()
FROM dup d
WHERE w.id = d.keep_id;

DELETE FROM warehouse_stocks w
USING (
  SELECT id, row_number() OVER (
    PARTITION BY warehouse_id, item_type, item_id ORDER BY created_at
  ) AS rn
  FROM warehouse_stocks
) ranked
WHERE w.id = ranked.id AND ranked.rn > 1;

CREATE UNIQUE INDEX IF NOT EXISTS warehouse_stocks_wh_item_uq
  ON warehouse_stocks (warehouse_id, item_type, item_id);
