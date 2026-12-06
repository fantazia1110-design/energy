import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:5432/app_db' });

const C = {
  perfumes: [
    { ar: 'الكحول', color: '#94a3b8', en: 'Alcohol' },
    { ar: 'المثبتات العطرية', color: '#8b5cf6', en: 'Fragrance Fixatives' },
    { ar: 'العود والدهن', color: '#a16207', en: 'Oud & Attar' },
  ],
  detergents: [
    { ar: 'القلويات', color: '#0d9488', en: 'Alkalies' },
    { ar: 'الأحماض', color: '#dc2626', en: 'Acids' },
    { ar: 'مزيلات الترسبات', color: '#0284c7', en: 'Descaling Agents' },
  ],
  cosmetics: [
    { ar: 'الزيوت النباتية', color: '#f59e0b', en: 'Plant Oils' },
    { ar: 'المستخلصات العشبية', color: '#7c3aed', en: 'Herbal Extracts' },
  ],
};

async function main() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1) إسناد قسم افتراضي للتصنيفات العالمية الموجودة حسب اسمائها
    const mapExisting = [
      { like: 'عطور', section: 'perfumes' },
      { like: 'زيوت', section: 'perfumes' },
      { like: 'مواد تغليف', section: 'perfumes' },
      { like: 'كيميائية', section: 'detergents' },
      { like: 'فعالة سطحياً', section: 'detergents' },
      { like: 'حافظة', section: 'cosmetics' },
      { like: 'مكثفات', section: 'detergents' },
      { like: 'مرطبات', section: 'cosmetics' },
      { like: 'فيتامينات', section: 'cosmetics' },
      { like: 'مواد فعالة', section: 'detergents' },
      { like: 'منظمات', section: 'detergents' },
    ];
    for (const m of mapExisting) {
      await client.query(
        `UPDATE categories SET section = $1
         WHERE type = 'raw_material' AND section IS NULL AND name->>'ar' ILIKE $2`,
        [m.section, `%${m.like}%`]
      );
    }

    // 2) إضافة تصنيفات تجريبية لكل قسم (إن لم تكن موجودة)
    for (const section of Object.keys(C)) {
      for (const cat of C[section]) {
        const json = JSON.stringify({ ar: cat.ar, en: cat.en });
        await client.query(
          `INSERT INTO categories (name, type, section, icon, color, sort_order, is_active)
           SELECT $1::jsonb, 'raw_material', $2::varchar, 'tag', $3, 0, true
           WHERE NOT EXISTS (
             SELECT 1 FROM categories
             WHERE type = 'raw_material' AND section = $2::varchar AND lower(name->>'ar') = lower($4::text)
           )`,
          [json, section, cat.color, cat.ar]
        );
      }
    }

    await client.query('COMMIT');

    const result = await client.query(
      `SELECT section, array_agg(name->>'ar') AS cats
       FROM categories WHERE type='raw_material' AND section IS NOT NULL
       GROUP BY section ORDER BY section`
    );
    console.log(JSON.stringify(result.rows, null, 2));
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
