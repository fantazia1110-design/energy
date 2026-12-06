/** تطبيق 014 على قاعدة الاختبار المعزولة فقط. يرفض العمل على app_db. */
const path = require('path');
const fs = require('fs');
const PG = path.join(__dirname, '..', '..', 'desktop-resources', 'pg', 'node_modules');
const { Client } = require(path.join(PG, 'pg'));

const TEST_DB = process.env.TEST_DB_NAME || 'bravo_idem_test';
if (TEST_DB === 'app_db') { console.error('REFUSING: app_db is protected'); process.exit(1); }

const dir = process.env.MIGRATE === 'down' ? '014_idempotency_keys.down.sql' : '014_idempotency_keys.sql';
const sql = fs.readFileSync(path.join(__dirname, '..', 'migrations', dir), 'utf8');

(async () => {
  const c = new Client({ host: '127.0.0.1', port: Number(process.env.DEV_DB_PORT || 55432), user: 'postgres', password: 'postgres', database: TEST_DB });
  await c.connect();
  const { rows } = await c.query('select current_database() as db');
  if (rows[0].db !== TEST_DB) { console.error('wrong database:', rows[0].db); process.exit(1); }
  await c.query(sql);
  console.log('applied', dir, 'to', rows[0].db);
  await c.end();
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
