-- 016: اختيار المستودع — مستودع افتراضي للأصناف + مستودع الاستلام + مستودعات أوامر التصنيع
-- الأعمدة كلها اختيارية (NULL = السلوك القديم: المستودع الافتراضي/الرئيسي).

ALTER TABLE goods_receipts
  ADD COLUMN IF NOT EXISTS warehouse_id uuid REFERENCES warehouses(id);

ALTER TABLE production_batches
  ADD COLUMN IF NOT EXISTS consumption_warehouse_id uuid REFERENCES warehouses(id),
  ADD COLUMN IF NOT EXISTS output_warehouse_id uuid REFERENCES warehouses(id);

ALTER TABLE raw_materials
  ADD COLUMN IF NOT EXISTS warehouse_id uuid REFERENCES warehouses(id);

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS warehouse_id uuid REFERENCES warehouses(id);

ALTER TABLE packaging_items
  ADD COLUMN IF NOT EXISTS warehouse_id uuid REFERENCES warehouses(id);
