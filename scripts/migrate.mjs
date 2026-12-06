#!/usr/bin/env node
/**
 * مشغل الهجرات - يقرأ ملفات SQL من scripts/migrations بالترتيب ويطبقها
 * الاستخدام: node scripts/migrate.mjs
 * يتطلب DATABASE_URL في البيئة أو يستخدم الافتراضي من drizzle.config.json
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = dirname(fileURLToPath(import.meta.url));

function resolveDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  try {
    const config = JSON.parse(readFileSync(join(__dirname, '..', 'drizzle.config.json'), 'utf8'));
    if (config?.db_credentials?.url) return config.db_credentials.url;
    if (config?.url) return config.url;
  } catch {
    /* تجاهل واستخدم الافتراضي */
  }
  return 'postgresql://postgres:postgres@127.0.0.1:5432/app_db';
}

const connectionString = resolveDatabaseUrl();
const migrationsDir = join(__dirname, 'migrations');

if (!existsSync(migrationsDir)) {
  console.error('❌ مجلد الهجرات غير موجود:', migrationsDir);
  process.exit(1);
}

const files = readdirSync(migrationsDir)
  /* ملفات .down.sql رجعية وتُطبّق صريحاً عبر أداة الاختبار فقط.
     لا يجوز أن يمررها مشغّل الترقيبات التلقائي. */
  .filter((f) => f.endsWith('.sql') && !f.endsWith('.down.sql'))
  .sort();

if (files.length === 0) {
  console.log('ℹ️ لا توجد هجرات للتطبيق.');
  process.exit(0);
}

const client = new pg.Client({ connectionString });

async function main() {
  await client.connect();
  await client.query("SET client_encoding TO 'UTF8'");
  console.log('✅ تم الاتصال بقاعدة البيانات');

  for (const file of files) {
    const sql = readFileSync(join(migrationsDir, file), 'utf8');
    process.stdout.write(`⏳ تطبيق ${file} ... `);
    try {
      await client.query(sql);
      console.log('✅');
    } catch (err) {
      console.log('❌');
      console.error(err.message);
      process.exitCode = 1;
      break;
    }
  }
}

main()
  .then(() => client.end())
  .catch(async (err) => {
    console.error('❌ فشل الاتصال بقاعدة البيانات:', err.message);
    console.error(`   تأكد من تشغيل PostgreSQL وأن رابط الاتصال صحيح: ${connectionString}`);
    try { await client.end(); } catch { /* noop */ }
    process.exit(1);
  });
