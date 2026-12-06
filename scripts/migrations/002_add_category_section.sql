-- ============================================================
-- هجرة 002: إضافة عمود section لجدول التصنيفات
-- يجعل تصنيفات المواد الخام خاصة بكل قسم
-- الأقسام: detergents | cosmetics | perfumes
-- التشغيل: node scripts/migrate.mjs
-- ============================================================

ALTER TABLE categories ADD COLUMN IF NOT EXISTS section varchar(20);

CREATE INDEX IF NOT EXISTS idx_categories_section ON categories(section);

ALTER TABLE categories DROP CONSTRAINT IF EXISTS chk_section_categories;
ALTER TABLE categories ADD CONSTRAINT chk_section_categories CHECK (section IS NULL OR section IN ('detergents','cosmetics','perfumes'));
