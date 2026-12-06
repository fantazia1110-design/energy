-- Seed الأساسي: وحدات، تصنيفات، موردون
-- متوافق مع scripts/seed.mjs (لا يُدرج المكرر)

INSERT INTO units (name, symbol, type, conversion_factor, is_base)
SELECT '{"ar":"كيلوجرام","en":"Kilogram"}'::jsonb, 'كجم', 'weight'::unit_type, '1', true
WHERE NOT EXISTS (SELECT 1 FROM units WHERE symbol = 'كجم');

INSERT INTO units (name, symbol, type, conversion_factor, is_base)
SELECT '{"ar":"جرام","en":"Gram"}'::jsonb, 'جم', 'weight'::unit_type, '0.001', false
WHERE NOT EXISTS (SELECT 1 FROM units WHERE symbol = 'جم');

INSERT INTO units (name, symbol, type, conversion_factor, is_base)
SELECT '{"ar":"لتر","en":"Liter"}'::jsonb, 'لتر', 'volume'::unit_type, '1', true
WHERE NOT EXISTS (SELECT 1 FROM units WHERE symbol = 'لتر');

INSERT INTO units (name, symbol, type, conversion_factor, is_base)
SELECT '{"ar":"ميليلتر","en":"Milliliter"}'::jsonb, 'مل', 'volume'::unit_type, '0.001', false
WHERE NOT EXISTS (SELECT 1 FROM units WHERE symbol = 'مل');

INSERT INTO units (name, symbol, type, conversion_factor, is_base)
SELECT '{"ar":"قطعة","en":"Piece"}'::jsonb, 'قطعة', 'piece'::unit_type, '1', true
WHERE NOT EXISTS (SELECT 1 FROM units WHERE symbol = 'قطعة');

INSERT INTO categories (name, type, icon, color, is_active)
SELECT '{"ar":"زيوت","en":"Oils"}'::jsonb, 'raw_material', 'oil', '#f59e0b', true
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name->>'ar' = 'زيوت' AND type = 'raw_material');

INSERT INTO categories (name, type, icon, color, is_active)
SELECT '{"ar":"عطور","en":"Fragrances"}'::jsonb, 'raw_material', 'fragrance', '#8b5cf6', true
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name->>'ar' = 'عطور' AND type = 'raw_material');

INSERT INTO categories (name, type, icon, color, is_active)
SELECT '{"ar":"مواد كيميائية","en":"Chemicals"}'::jsonb, 'raw_material', 'chemical', '#06b6d4', true
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name->>'ar' = 'مواد كيميائية' AND type = 'raw_material');

INSERT INTO categories (name, type, icon, color, is_active)
SELECT '{"ar":"مرطبات","en":"Moisturizers"}'::jsonb, 'raw_material', 'moisturizer', '#10b981', true
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name->>'ar' = 'مرطبات' AND type = 'raw_material');

INSERT INTO categories (name, type, icon, color, is_active)
SELECT '{"ar":"فيتامينات","en":"Vitamins"}'::jsonb, 'raw_material', 'vitamin', '#ef4444', true
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name->>'ar' = 'فيتامينات' AND type = 'raw_material');

INSERT INTO categories (name, type, icon, color, is_active)
SELECT '{"ar":"مواد تغليف","en":"Packaging"}'::jsonb, 'raw_material', 'package', '#64748b', true
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name->>'ar' = 'مواد تغليف' AND type = 'raw_material');

INSERT INTO suppliers (section, code, name, phone, is_active)
SELECT 'perfumes', 'SUP-001', '{"ar":"شركة العطور المصرية"}'::jsonb, '01000000001', true
WHERE NOT EXISTS (SELECT 1 FROM suppliers WHERE code = 'SUP-001');

INSERT INTO suppliers (section, code, name, phone, is_active)
SELECT 'perfumes', 'SUP-002', '{"ar":"الشركة العالمية للكيماويات"}'::jsonb, '01000000002', true
WHERE NOT EXISTS (SELECT 1 FROM suppliers WHERE code = 'SUP-002');

INSERT INTO suppliers (section, code, name, phone, is_active)
SELECT 'cosmetics', 'SUP-003', '{"ar":"بيوتي كيم للاستيراد"}'::jsonb, '01000000003', true
WHERE NOT EXISTS (SELECT 1 FROM suppliers WHERE code = 'SUP-003');

INSERT INTO suppliers (section, code, name, phone, is_active)
SELECT 'detergents', 'SUP-004', '{"ar":"الشرق لمواد التنظيف"}'::jsonb, '01000000004', true
WHERE NOT EXISTS (SELECT 1 FROM suppliers WHERE code = 'SUP-004');