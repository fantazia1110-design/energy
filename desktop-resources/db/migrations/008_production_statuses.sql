-- ============================================================
-- S4 — التصنيع الكامل: توسيع حالات أوامر التصنيع (إضافي فقط — لا حذف)
-- ملاحظة: كل ALTER TYPE ADD VALUE يعمل خارج المعاملة (autocommit) لتفادي قيد
-- PostgreSQL القديم «unsafe use of new value of enum type in same transaction».
-- ============================================================

ALTER TYPE production_status ADD VALUE IF NOT EXISTS 'awaiting_stock';
ALTER TYPE production_status ADD VALUE IF NOT EXISTS 'shortage';
ALTER TYPE production_status ADD VALUE IF NOT EXISTS 'ready';
ALTER TYPE production_status ADD VALUE IF NOT EXISTS 'approved';
ALTER TYPE production_status ADD VALUE IF NOT EXISTS 'paused';

-- فهارس إضافية لتسريع لوحة المصنع والفلترة (إضافية وآمنة)
CREATE INDEX IF NOT EXISTS idx_production_batches_status ON production_batches(status);
CREATE INDEX IF NOT EXISTS idx_production_batches_section ON production_batches(section);
CREATE INDEX IF NOT EXISTS idx_production_batches_product ON production_batches(product_id);
CREATE INDEX IF NOT EXISTS idx_production_batches_created ON production_batches(created_at);
