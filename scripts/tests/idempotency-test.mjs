/**
 * اختبارات D1 — منع تكرار الدفع، على قاعدة الاختبار المعزولة فقط.
 * يرفض التشغيل إذا كانت القاعدة app_db.
 *
 * يغطّي: التكرار التسلسلي · التزامن الحقيقي (طلبات متوازية) · تحرير الحجز
 * عند الفشل · عزل النطاقات · فرض القيد على مستوى SQL.
 */
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const TEST_DB = process.env.TEST_DB_NAME || 'bravo_idem_test';
if (TEST_DB === 'app_db') {
  console.error('REFUSING: app_db is protected');
  process.exit(1);
}

/* pg موجود في النسخة المكتبية (desktop-resources) أو كتبعية عادية في المشروع */
function loadPg() {
  for (const candidate of [path.join(process.cwd(), 'desktop-resources', 'pg', 'node_modules', 'pg'), 'pg']) {
    try { return require(candidate); } catch { /* جرّب التالي */ }
  }
  return null;
}
const pgModule = loadPg();
if (!pgModule) {
  console.log('SKIP: حزمة pg غير متاحة (شغّل npm install أو استخدم النسخة المكتبية).');
  process.exit(0);
}
if (!String(process.env.DATABASE_URL || '').trim()) {
  console.log('SKIP: DATABASE_URL غير مضبوط — الاختبار محتاج قاعدة اختبار معزولة.');
  process.exit(0);
}
const { Client } = pgModule;

/* ── تحميل وحدة idempotency عبر ترجمة TS إلى مجلد مؤقت ── */
const OUT = fs.mkdtempSync(path.join(process.cwd(), '.tmp-idem-'));
const SRC = path.join(process.cwd(), 'src');
for (const rel of ['lib/idempotency.ts']) {
  const from = path.join(SRC, rel);
  const js = ts.transpileModule(fs.readFileSync(from, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, verbatimModuleSyntax: false },
  }).outputText;
  const dst = path.join(OUT, rel.replace(/\.ts$/, '.js'));
  // استبدال @/db/schema بـ stub: الاختبار يستخدم drizzleShim ولا يحتاج تعريف الجدول الحقيقي.
  const stub = js.replace(/(from\s+['"])@\/db\/schema(['"])/g, (m, a, b) => a + './_schema-stub.js' + b);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.writeFileSync(dst, stub, 'utf8');
  fs.writeFileSync(
    path.join(OUT, 'lib', '_schema-stub.js'),
    'export const idempotencyKeys = { scope: {}, key: {}, resultId: {}, status: {}, requestHash: {}, expiresAt: {} };\n',
    'utf8'
  );
}

/* ── اتصال بقاعدة الاختبار ── */
const conn = {
  host: '127.0.0.1',
  port: Number(process.env.DEV_DB_PORT || 55432),
  user: 'postgres',
  password: 'postgres',
  database: TEST_DB,
};

/**
 * يبني كائنًا يقلّد واجهة drizzle المستخدمة داخل idempotency.ts فقط.
 * هذا يسمح باختبار منطق الحجز الحقيقي ضد PostgreSQL حقيقي،
 * دون الحاجة إلى تشغيل التطبيق كاملًا.
 */
function drizzleShim(client, s) {
  const one = async (text, values) => (await client.query(text, values)).rows;
  return {
    insert: () => ({
      values: (v) => ({
        onConflictDoNothing: () => ({
          returning: () =>
            one(
              `INSERT INTO idempotency_keys (scope, key, organization_id, request_hash, status)
               VALUES ($1,$2,$3,$4,'pending')
               ON CONFLICT (scope, key) DO NOTHING
               RETURNING id`,
              [v.scope, v.key, v.organizationId ?? null, v.requestHash ?? null]
            ),
        }),
      }),
    }),
    select: () => ({
      from: () => ({
        where: () => ({
          limit: () =>
            one('SELECT result_id AS "resultId", status, request_hash AS "requestHash" FROM idempotency_keys WHERE scope=$1 AND key=$2 LIMIT 1', [s.scope, s.key]),
        }),
      }),
    }),
    update: () => ({
      set: (vals) => ({
        where: () =>
          one(
            `UPDATE idempotency_keys SET status='done', result_id=$3, completed_at=now() WHERE scope=$1 AND key=$2`,
            [s.scope, s.key, vals.resultId]
          ),
      }),
    }),
    delete: () => ({
      where: () => one(`DELETE FROM idempotency_keys WHERE scope=$1 AND key=$2 AND status='pending'`, [s.scope, s.key]),
    }),
  };
}

/** ينفّذ دالة داخل معاملة حقيقية. */
async function inTx(fn) {
  const c = new Client(conn);
  await c.connect();
  try {
    await c.query('BEGIN');
    const r = await fn(c);
    await c.query('COMMIT');
    return r;
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    await c.end().catch(() => {});
  }
}

const claimWith = (client, scope, key) => IDEM.claim(drizzleShim(client, { scope, key }), { scope, key });

let pass = 0;
let fail = 0;
const rows = [];
async function check(name, fn) {
  try {
    await fn();
    pass++;
    rows.push({ s: 'PASS', name });
  } catch (e) {
    fail++;
    rows.push({ s: 'FAIL', name, e: String(e.message).slice(0, 220) });
  }
}
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

const IDEM = await import(pathToFileURL(path.join(OUT, 'lib', 'idempotency.js')).href);

/* تهيئة: تنظيف جدول المفاتيح فقط */
await inTx(async (c) => c.query('DELETE FROM idempotency_keys'));

await check('first claim succeeds', async () => {
  await inTx(async (c) => {
    const r = await claimWith(c, 'invoice.create', 'k1');
    assert(r.claimed === true, 'expected claimed=true');
  });
});

await check('duplicate claim is rejected', async () => {
  await inTx(async (c) => {
    const r = await claimWith(c, 'invoice.create', 'k1');
    assert(r.claimed === false, 'expected claimed=false');
  });
});

await check('completed key returns the same result id', async () => {
  const resultId = '11111111-1111-1111-1111-111111111111';
  await inTx(async (c) => {
    await claimWith(c, 'invoice.create', 'k2');
    await IDEM.complete(drizzleShim(c, { scope: 'invoice.create', key: 'k2' }), {
      scope: 'invoice.create',
      key: 'k2',
      resultId,
    });
  });
  await inTx(async (c) => {
    const r = await claimWith(c, 'invoice.create', 'k2');
    assert(r.claimed === false, 'expected no re-claim');
    assert(r.resultId === resultId, 'expected ' + resultId + ', got ' + r.resultId);
    assert(r.status === 'done', 'expected done, got ' + r.status);
  });
});

await check('payload-bound key rejects a changed payload', async () => {
  const scope='invoice.create', key='payload-bound';
  await inTx(async (c) => {
    await IDEM.claim(drizzleShim(c,{scope,key}),{scope,key,requestHash:'original'});
    await IDEM.complete(drizzleShim(c,{scope,key}),{scope,key,resultId:'11111111-1111-1111-1111-111111111111'});
  });
  await inTx(async (c) => {
    const same=await IDEM.claim(drizzleShim(c,{scope,key}),{scope,key,requestHash:'original'});
    assert(same.claimed===false && same.status==='done','same payload must replay');
  });
  let rejected=false;
  try { await inTx(async (c) => IDEM.claim(drizzleShim(c,{scope,key}),{scope,key,requestHash:'changed'})); }
  catch (e) { rejected=e instanceof IDEM.IdempotencyConflictError && e.existingStatus==='payload_mismatch'; }
  assert(rejected,'different payload must fail closed');
});

await check('release allows retry with the same key', async () => {
  await inTx(async (c) => {
    const r1 = await claimWith(c, 'customer_payment.create', 'k3');
    assert(r1.claimed === true, 'first claim should succeed');
    await IDEM.release(drizzleShim(c, { scope: 'customer_payment.create', key: 'k3' }), {
      scope: 'customer_payment.create',
      key: 'k3',
    });
  });
  await inTx(async (c) => {
    const r2 = await claimWith(c, 'customer_payment.create', 'k3');
    assert(r2.claimed === true, 'retry after release should succeed');
  });
});

await check('same key in different scopes is independent', async () => {
  await inTx(async (c) => {
    const r1 = await claimWith(c, 'invoice.create', 'shared');
    const r2 = await claimWith(c, 'supplier_payment.create', 'shared');
    assert(r1.claimed === true, 'invoice scope should claim');
    assert(r2.claimed === true, 'supplier scope should claim');
  });
});

await check('empty key is rejected', async () => {
  await inTx(async (c) => {
    let threw = false;
    try {
      await claimWith(c, 'invoice.create', '');
    } catch {
      threw = true;
    }
    assert(threw, 'empty key must throw');
  });
});

await check('concurrent claims: exactly one wins (12 parallel)', async () => {
  const key = 'concurrent-' + Date.now();
  const attempt = () =>
    inTx(async (c) => claimWith(c, 'invoice.create', key)).catch(() => ({ claimed: false, status: 'error' }));
  const results = await Promise.all(Array.from({ length: 12 }, attempt));
  const won = results.filter((r) => r.claimed === true).length;
  assert(won === 1, 'expected exactly 1 winner, got ' + won);
});

await check('unique index exists in the database', async () => {
  const c = new Client(conn);
  await c.connect();
  const r = await c.query(
    "SELECT indexname FROM pg_indexes WHERE tablename='idempotency_keys' AND indexname='idempotency_keys_scope_key_uidx'"
  );
  await c.end();
  assert(r.rows.length === 1, 'unique index missing');
});

await check('db-level unique constraint blocks a raw duplicate insert', async () => {
  const key = 'raw-dup-' + Date.now();
  const c = new Client(conn);
  await c.connect();
  await c.query("INSERT INTO idempotency_keys (scope,key) VALUES ('invoice.create',$1)", [key]);
  let blocked = false;
  try {
    await c.query("INSERT INTO idempotency_keys (scope,key) VALUES ('invoice.create',$1)", [key]);
  } catch (e) {
    blocked = e.code === '23505';
  }
  await c.end();
  assert(blocked, 'expected unique violation 23505');
});

await inTx(async (c) => c.query('DELETE FROM idempotency_keys'));

console.log('');
console.log('=== D1 idempotency (isolated DB: ' + TEST_DB + ') ===');
for (const r of rows) console.log(r.s + '  ' + r.name + (r.e ? '   <- ' + r.e : ''));
console.log('');
console.log('PASS=' + pass + '  FAIL=' + fail + '  TOTAL=' + (pass + fail));
console.log('');

fs.rmSync(OUT, { recursive: true, force: true });
process.exit(fail === 0 ? 0 : 1);
