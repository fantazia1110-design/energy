/**
 * إنشاء قاعدة اختبار معزولة (bravo_idem_test) على نفس عنقود التطوير.
 * لا يلمس app_db إطلاقًا: كل الأوامر مقصورة على القاعدة الجديدة.
 */
const path = require('path');
const PG_MODULES = path.join(__dirname, '..', '..', 'desktop-resources', 'pg', 'node_modules');
const { Client } = require(path.join(PG_MODULES, 'pg'));

const TEST_DB = process.env.TEST_DB_NAME || 'bravo_idem_test';
const base = { host: '127.0.0.1', port: Number(process.env.DEV_DB_PORT || 55432), user: 'postgres', password: 'postgres' };

(async () => {
  const admin = new Client({ ...base, database: 'postgres' });
  await admin.connect();
  const { rows } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [TEST_DB]);
  if (rows.length === 0) {
    await admin.query(`CREATE DATABASE "${TEST_DB}"`);
    console.log('created', TEST_DB);
  } else {
    console.log('exists', TEST_DB);
  }
  await admin.end();
  try {
    const c = new Client({ ...base, database: TEST_DB });
    await c.connect();
    const v = await c.query('select current_database() as db');
    console.log('connected to:', v.rows[0].db);
    await c.end();
  } catch (e) {
    console.error('connect failed:', e.message);
    process.exit(1);
  }
})().catch((e) => { console.error('FATAL', e.message); process.exit(1); });
