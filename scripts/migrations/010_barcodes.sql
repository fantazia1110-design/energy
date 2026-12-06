-- ============================================================
-- 010 — باركودات المنتجات والملصقات (إضافي وآمن — بلا حذف بيانات)
-- product_barcodes: دعم أكثر من باركود لكل منتج (Code128 / EAN-13)
-- + ترحيل الباركود الحالي من products.barcode كباركود أساسي
-- ============================================================

CREATE TABLE IF NOT EXISTS product_barcodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid,
  product_id uuid NOT NULL REFERENCES products(id),
  barcode varchar(100) NOT NULL,
  type varchar(20) NOT NULL DEFAULT 'code128', -- code128, ean13
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamp NOT NULL DEFAULT now()
);

-- منع تكرار نفس الباركود بين كل المنتجات
CREATE UNIQUE INDEX IF NOT EXISTS uq_product_barcodes_barcode
  ON product_barcodes (barcode);

-- باركود أساسي واحد كحد أقصى لكل منتج
CREATE UNIQUE INDEX IF NOT EXISTS uq_product_barcodes_primary
  ON product_barcodes (product_id)
  WHERE is_primary = true;

CREATE INDEX IF NOT EXISTS idx_product_barcodes_product
  ON product_barcodes (product_id);

-- تسريع بحث نقاط البيع عن الباركود القديم
CREATE INDEX IF NOT EXISTS idx_products_barcode
  ON products (barcode);

-- ترحيل الباركود الحالي (إن وجد) كباركود أساسي، دون حذف أو تغيير أي بيانات
INSERT INTO product_barcodes (id, organization_id, product_id, barcode, type, is_primary)
SELECT gen_random_uuid(), p.organization_id, p.id, btrim(p.barcode), 'code128', true
FROM products p
WHERE p.barcode IS NOT NULL AND btrim(p.barcode) <> ''
ON CONFLICT DO NOTHING;
