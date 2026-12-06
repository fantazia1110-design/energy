import pg from 'pg';

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:5432/app_db',
});

const units = [
  { name: { ar: 'كيلوجرام', en: 'Kilogram' }, symbol: 'كجم', type: 'weight', isBase: true },
  { name: { ar: 'جرام', en: 'Gram' }, symbol: 'جم', type: 'weight' },
  { name: { ar: 'لتر', en: 'Liter' }, symbol: 'لتر', type: 'volume', isBase: true },
  { name: { ar: 'ميليلتر', en: 'Milliliter' }, symbol: 'مل', type: 'volume' },
  { name: { ar: 'قطعة', en: 'Piece' }, symbol: 'قطعة', type: 'piece', isBase: true },
];

const categories = [
  { name: { ar: 'زيوت', en: 'Oils' }, icon: 'oil', color: '#f59e0b' },
  { name: { ar: 'عطور', en: 'Fragrances' }, icon: 'fragrance', color: '#8b5cf6' },
  { name: { ar: 'مواد كيميائية', en: 'Chemicals' }, icon: 'chemical', color: '#06b6d4' },
  { name: { ar: 'مرطبات', en: 'Moisturizers' }, icon: 'moisturizer', color: '#10b981' },
  { name: { ar: 'فيتامينات', en: 'Vitamins' }, icon: 'vitamin', color: '#ef4444' },
  { name: { ar: 'مواد تغليف', en: 'Packaging' }, icon: 'package', color: '#64748b' },
];

const suppliers = [
  { section: 'perfumes', code: 'SUP-001', name: { ar: 'شركة العطور المصرية' }, phone: '01000000001' },
  { section: 'perfumes', code: 'SUP-002', name: { ar: 'الشركة العالمية للكيماويات' }, phone: '01000000002' },
  { section: 'cosmetics', code: 'SUP-003', name: { ar: 'بيوتي كيم للاستيراد' }, phone: '01000000003' },
  { section: 'detergents', code: 'SUP-004', name: { ar: 'الشرق لمواد التنظيف' }, phone: '01000000004' },
];

async function main() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const u of units) {
      await client.query(
        `INSERT INTO units (name, symbol, type, conversion_factor, is_base)
         SELECT $1::jsonb, $2::varchar, $3::text::unit_type, '1', $4::boolean
         WHERE NOT EXISTS (SELECT 1 FROM units WHERE symbol = $2::varchar)`,
        [JSON.stringify(u.name), u.symbol, u.type, !!u.isBase]
      );
    }

    for (const c of categories) {
      await client.query(
        `INSERT INTO categories (name, type, icon, color, is_active)
         SELECT $1::jsonb, 'raw_material', $2::varchar, $3::varchar, true
         WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name->>'ar' = $4::text AND type = 'raw_material')`,
        [JSON.stringify(c.name), c.icon, c.color, c.name.ar]
      );
    }

    for (const s of suppliers) {
      await client.query(
        `INSERT INTO suppliers (section, code, name, phone, is_active)
         SELECT $1::varchar, $2::varchar, $3::jsonb, $4::varchar, true
         WHERE NOT EXISTS (SELECT 1 FROM suppliers WHERE code = $2::varchar)`,
        [s.section, s.code, JSON.stringify(s.name), s.phone]
      );
    }

    await client.query('COMMIT');

    const counts = await client.query(
      `SELECT
        (SELECT COUNT(*) FROM units) AS units,
        (SELECT COUNT(*) FROM categories WHERE type = 'raw_material') AS categories,
        (SELECT COUNT(*) FROM suppliers) AS suppliers`
    );
    console.log(
      `Seed done: ${counts.rows[0].units} وحدة، ${counts.rows[0].categories} تصنيف، ${counts.rows[0].suppliers} مورد`
    );
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

