/**
 * اختبار عزل بيئة الاختبار — يفشل بأمان إن اتُجه لأي app_db أو الإنتاج.
 * node scripts/tests/e2e-preflight.mjs
 */
import pg from 'pg';
const url = process.env.E2E_DATABASE_URL || `postgresql://postgres:postgres@127.0.0.1:${process.env.DEV_DB_PORT || 55432}/${process.env.E2E_TEST_DB || 'bravo_idem_test'}`;
const { Client } = pg;
const c = new Client({ connectionString: url });
try {
  await c.connect();
  const r = await c.query('SELECT current_database() AS db, current_schema() AS schema, inet_server_port() AS port');
  console.log('[preflight] db=' + r.rows[0].db + ' schema=' + r.rows[0].schema + ' port=' + r.rows[0].port);
  const db = String(r.rows[0].db || '');
  if (db === 'app_db' || db.startsWith('app_db') || /^prod/i.test(db)) {
    console.error('[preflight] REFUSED: protected/production database: ' + db);
    await c.end();
    process.exit(1);
  }
  if (!db.startsWith('bravo_')) {
    console.error('[preflight] REFUSED: unexpected database: ' + db);
    await c.end();
    process.exit(2);
  }
  console.log('[preflight] OK: isolated test database confirmed');
  await c.end();
  process.exit(0);
} catch (e) {
  console.error('[preflight] connection failed:', String(e.message));
  process.exit(3);
}
