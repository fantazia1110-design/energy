-- ============================================================
-- هجرة 001: فصل بيانات الأقسام الثلاثة
-- تضيف عمود section لجداول التشغيل
-- القيم: detergents | cosmetics | perfumes
-- التشغيل: node scripts/migrate.mjs
-- ============================================================

ALTER TABLE raw_materials       ADD COLUMN IF NOT EXISTS section varchar(20);
ALTER TABLE suppliers           ADD COLUMN IF NOT EXISTS section varchar(20);
ALTER TABLE formulas            ADD COLUMN IF NOT EXISTS section varchar(20);
ALTER TABLE products            ADD COLUMN IF NOT EXISTS section varchar(20);
ALTER TABLE production_batches  ADD COLUMN IF NOT EXISTS section varchar(20);
ALTER TABLE customers           ADD COLUMN IF NOT EXISTS section varchar(20);
ALTER TABLE invoices            ADD COLUMN IF NOT EXISTS section varchar(20);
ALTER TABLE expenses            ADD COLUMN IF NOT EXISTS section varchar(20);
-- categories كان ناقص: src/db/schema.ts:159 بيعرّفه و
-- src/app/api/categories/route.ts:19 بيفلتر بيه، فكان الـendpoint
-- بيرجع 500 بـ column "section" does not exist.
ALTER TABLE categories          ADD COLUMN IF NOT EXISTS section varchar(20);

-- السماح بإنشاء دفعة تصنيع بدون ربط بتركيبة (تخطيط مبدئي)
ALTER TABLE production_batches  ALTER COLUMN formula_version_id DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_raw_materials_section      ON raw_materials(section);
CREATE INDEX IF NOT EXISTS idx_suppliers_section          ON suppliers(section);
CREATE INDEX IF NOT EXISTS idx_formulas_section           ON formulas(section);
CREATE INDEX IF NOT EXISTS idx_products_section           ON products(section);
CREATE INDEX IF NOT EXISTS idx_production_batches_section ON production_batches(section);
CREATE INDEX IF NOT EXISTS idx_customers_section          ON customers(section);
CREATE INDEX IF NOT EXISTS idx_invoices_section           ON invoices(section);
CREATE INDEX IF NOT EXISTS idx_expenses_section           ON expenses(section);
CREATE INDEX IF NOT EXISTS idx_categories_section         ON categories(section);

-- قيد تحقق اختياري: يسمح بقيم الأقسام الثلاثة أو NULL (للبيانات العامة)
ALTER TABLE raw_materials       DROP CONSTRAINT IF EXISTS chk_section_raw_materials;
ALTER TABLE suppliers           DROP CONSTRAINT IF EXISTS chk_section_suppliers;
ALTER TABLE formulas            DROP CONSTRAINT IF EXISTS chk_section_formulas;
ALTER TABLE products            DROP CONSTRAINT IF EXISTS chk_section_products;
ALTER TABLE production_batches  DROP CONSTRAINT IF EXISTS chk_section_production_batches;
ALTER TABLE customers           DROP CONSTRAINT IF EXISTS chk_section_customers;
ALTER TABLE invoices            DROP CONSTRAINT IF EXISTS chk_section_invoices;
ALTER TABLE expenses            DROP CONSTRAINT IF EXISTS chk_section_expenses;
ALTER TABLE categories          DROP CONSTRAINT IF EXISTS chk_section_categories;

ALTER TABLE raw_materials       ADD CONSTRAINT chk_section_raw_materials      CHECK (section IS NULL OR section IN ('detergents','cosmetics','perfumes'));
ALTER TABLE suppliers           ADD CONSTRAINT chk_section_suppliers          CHECK (section IS NULL OR section IN ('detergents','cosmetics','perfumes'));
ALTER TABLE formulas            ADD CONSTRAINT chk_section_formulas           CHECK (section IS NULL OR section IN ('detergents','cosmetics','perfumes'));
ALTER TABLE products            ADD CONSTRAINT chk_section_products           CHECK (section IS NULL OR section IN ('detergents','cosmetics','perfumes'));
ALTER TABLE production_batches  ADD CONSTRAINT chk_section_production_batches CHECK (section IS NULL OR section IN ('detergents','cosmetics','perfumes'));
ALTER TABLE customers           ADD CONSTRAINT chk_section_customers          CHECK (section IS NULL OR section IN ('detergents','cosmetics','perfumes'));
ALTER TABLE invoices            ADD CONSTRAINT chk_section_invoices           CHECK (section IS NULL OR section IN ('detergents','cosmetics','perfumes'));
ALTER TABLE expenses            ADD CONSTRAINT chk_section_expenses           CHECK (section IS NULL OR section IN ('detergents','cosmetics','perfumes'));
ALTER TABLE categories          ADD CONSTRAINT chk_section_categories         CHECK (section IS NULL OR section IN ('detergents','cosmetics','perfumes'));
