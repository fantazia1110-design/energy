#!/usr/bin/env node
/**
 * Phase 0.2 — Bootstrap CLI (ملف مستقل فقط)
 * ينشئ مؤسسة واحدة + مدير أول + سجل system_bootstrap في Transaction واحدة
 * عبر BRAVO_TEST_DATABASE_URL حصريًا.
 * لا يُشغَّل هنا (عنوان التخطيط فقط — المراجعة بانتظار موافقة مستقلة).
 * لا جلسات، لا Cookies، لا CSRF.
 */

import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { Client } = require('pg');

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

function parseEnvDatabaseName(urlStr) {
  const u = new URL(urlStr);
  return decodeURIComponent(u.pathname.slice(1));
}

async function assertDatabaseAllowedOrRefuse(urlStr) {
  const u = new URL(urlStr);
  const name = decodeURIComponent(u.pathname.slice(1)).toLowerCase();
  if (name !== 'bravo_test_db') throw new Error(`مرفوض: اسم قاعدة غير مسموح: ${name}`);
  if (u.hostname !== '127.0.0.1') throw new Error(`مرفوض: host غير متوقع: ${u.hostname}`);
  if ((u.port || '5432') !== '55432') throw new Error(`مرفوض: port غير متوقع: ${u.port || '5432'}`);
  return true;
}

const readline = require('node:readline');

async function readAllStdin() {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, terminal: false });
    const lines = [];
    rl.on('line', (line) => lines.push(line));
    rl.on('close', () => resolve(lines));
  });
}

async function main() {
  const url = process.env.BRAVO_TEST_DATABASE_URL;
  if (!url) fail('مرفوض: BRAVO_TEST_DATABASE_URL غير متوفر');
  await assertDatabaseAllowedOrRefuse(url).catch((e) => fail(e.message));

  const stdinLines = await readAllStdin();
  const orgName = (stdinLines[0] || '').trim();
  const adminName = (stdinLines[1] || '').trim();
  const emailRaw = (stdinLines[2] || '').trim();
  const password = (stdinLines[3] || '').trim();

  const email = typeof emailRaw === 'string' ? emailRaw.trim().toLowerCase() : '';
  if (!orgName || !adminName || !email || !password) fail('مدخلات ناقصة أو غير صالحة');
  if (!email.includes('@')) fail('البريد الإلكتروني غير صالح');
  if (password.length < 8) fail('كلمة المرور يجب أن لا تقل عن 8 أحرف');

  // hashPassword BEFORE transaction (scrypt)
  const { hashPassword } = await import('../src/lib/password-core.mjs');
  let passwordHash;
  try {
    passwordHash = await hashPassword(password);
  } catch (e) {
    fail('فشل تشفير كلمة المرور: ' + e.message);
  }

  const client = new Client({ connectionString: url });
  await client.connect().catch((e) => fail('فشل الاتصال بقاعدة الاختبار: ' + e.message));

  let orgId, adminId;
  try {
    await client.query('BEGIN');
    try {
      await client.query('SELECT pg_advisory_xact_lock(8675309, 20250101)');
      const exists = await client.query(
        'SELECT EXISTS(SELECT 1 FROM organizations) AS org, EXISTS(SELECT 1 FROM users) AS usr, EXISTS(SELECT 1 FROM system_bootstrap WHERE key = \'bootstrapped\') AS boot'
      );
      if (exists.rows[0].org || exists.rows[0].usr || exists.rows[0].boot) {
        await client.query('ROLLBACK');
        fail('مرفوض: bootstrap موجود مسبقًا');
      }

      const org = await client.query(
        `INSERT INTO organizations (name) VALUES ($1) RETURNING id`,
        [{ ar: orgName }]
      );
      orgId = org.rows[0].id;

      const admin = await client.query(
        `INSERT INTO users (organization_id, email, password_hash, name, role, permissions, is_active)
         VALUES ($1, $2, $3, $4, 'admin', '[]', true) RETURNING id`,
        [orgId, email, passwordHash, { ar: adminName }]
      );
      adminId = admin.rows[0].id;

      await client.query(
        `INSERT INTO system_bootstrap (key, organization_id) VALUES ('bootstrapped', $1)`,
        [orgId]
      );

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    }
  } catch (err) {
    console.error('ERR: ' + err.message);
    // لا شفعة وجودية — هل نرجع للمنطقة؟
    process.exit(2);
  } finally {
    await client.end();
  }

  console.log(`✅ تم إنشاء المؤسسة والمدير الأول`);
  console.log(`organization_id: ${orgId}`);
  console.log(`user_id: ${adminId}`);
  // لا توجد طباعة كلمة مرور أو token
}

main();
