/**
 * تنظيف مفاتيح Idempotency المنتهية (G12) — يُشغَّل عبر OS Cron / Task Scheduler، وليس عند إقلاع التطبيق.
 * الاستخدام: node scripts/purge-idempotency.mjs [--dry-run]
 * مثال Windows Task Scheduler (يومي 02:00):
 *   schtasks /Create /TN "BRAVO Purge Idempotency" /TR "node D:\path\scripts\purge-idempotency.mjs" /SC DAILY /ST 02:00 /F
 * مثال Linux crontab:
 *   0 2 * * * cd /path && node scripts/purge-idempotency.mjs >> logs/purge-idem.log 2>&1
 */
import { neonConfig, Pool } from '@neondatabase/serverless';
import pg from 'pg';

const dryRun = process.argv.includes('--dry-run');
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) { console.error('DATABASE_URL مطلوب'); process.exit(1); }

const pool = new Pool({ connectionString: databaseUrl });
const client = await pool.connect();
try {
  const { rows } = await client.query('SELECT NOW() as now, CURRENT_DATABASE() as db');
  console.log('[purge-idempotency] db=' + rows[0].db + ' now=' + rows[0].now);
  if (rows[0].db !== 'bravo_idem_test' && process.env.ALLOW_NON_TEST !== '1') {
    console.error('[purge-idempotency] رفض: القاعدة ليست bravo_idem_test. عيّن ALLOW_NON_TEST=1 لتجاوز (للإنتاج فقط).');
    process.exit(1);
  }
  const { rows: count } = await client.query('SELECT COUNT(*)::int as n FROM idempotency_keys WHERE expires_at < NOW()');
  console.log('[purge-idempotency] expired=' + count[0].n);
  if (dryRun) { console.log('[purge-idempotency] dry-run: لم يُحذف شيء'); process.exit(0); }
  const res = await client.query('DELETE FROM idempotency_keys WHERE expires_at < NOW() RETURNING id');
  console.log('[purge-idempotency] deleted=' + res.rowCount);
} finally {
  client.release();
  await pool.end();
}
