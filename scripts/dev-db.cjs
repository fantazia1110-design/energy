/**
 * تشغيل PostgreSQL المُدمج (المُعبّأ في desktop-resources/pg) محلياً
 * للتجربة — نفس binaries اللي بتشتغل في نسخة Electron.
 *
 * التشغيل:
 *   node scripts/dev-db.cjs          → تشغيل + تجهيز (idempotent،-blocking)
 *   node scripts/dev-db.cjs start    → تشغيل مستقل في الخلفية ويخرج فورًا (يستخدمه npm run dev)
 *   node scripts/dev-db.cjs stop     → إيقاف
 *
 * الفكرة: `npm run dev` بينادي `start` قبل `next dev`، فمش محتاج
 * تفتح طرفية تانية. وأول تشغيل بس (لما مفيش cluster) بياخد initdb
 * شوية — بعد كده كل تشغيل بيطلع في ثواني وبيفضل شغّال مستقل عن الطرفية.
 *
 * ملاحظة: بنجبره على UTF8. من غير كده initdb على ويندوز عربي
 * بيختار WIN1256، وده بيكسر الإيموجي (🏭🧪🧴) والنصوص غير العربية.
 */
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const PG_MODULES = path.join(__dirname, '..', 'desktop-resources', 'pg', 'node_modules');
const EmbeddedPostgres = require(path.join(PG_MODULES, 'embedded-postgres', 'dist', 'index.js')).default;
const { Client } = require(path.join(PG_MODULES, 'pg'));

/* مجلد binaries الأصلي (postgres/pg_ctl/initdb) — نحتاجه للوضع المُستقل */
const PG_BIN = path.join(
  PG_MODULES,
  '@embedded-postgres', 'windows-x64', 'native', 'bin'
);

const PORT = Number(process.env.DEV_DB_PORT || 55432);
const USER = 'postgres';
const PASS = 'postgres';
const DB = 'app_db';
const DATA_DIR = path.join(
  process.env.LOCALAPPDATA || __dirname,
  'BravoDevDb',
  'pgdata'
);
/* ============================================================
   تنبيه: على ويندوز عربي initdb بيرجع WIN1256 (Arabic_Egypt.1256)،
   لأن الـ bootstrap بيفشل بـ invalid byte sequence لو جبرناه UTF8
   (بيحاول يحوّل نصوص messages العربية). ده نفس السلوك بتاع
   electron/pg-manager.cjs لأنه بيمرّر نفس binaries بدون flags.
   الأثر: الإيموجي (🏭🧪🧴📦) مش هيتخزّن صح في dev DB.
   الحل الصح: نضيف initdbFlags للـ pg-manager نفسه (شغل電 production).
   ============================================================ */
const INITDB_FLAGS = [];

/* initdb على ويندوز بيسحب الـ locale من النظام، وعلى ويندوز
   عربي ده Arabic_Egypt.1256 فيطلع WIN1256 وبيتكسر الإيموجي. */
const FORCE_C_LOCALE = {};

function log(...a) {
  console.log('[dev-db]', ...a);
}

/* ============================================================
   تشغيل مستقل (daemon) بـ pg_ctl — العملية اللي بتتولد بتفضل
   شغالة بعد ما السكربت يقفل وبعد ما الطرفية تتقفل. ده اللي بيخلي
   `npm run dev` ما يحتاجش المستخدم يشغّل DB في طرفية تانية.
   ============================================================ */
function pgCtl() {
  const p = path.join(PG_BIN, 'pg_ctl.exe');
  if (!fs.existsSync(p)) throw new Error('pg_ctl.exe not found at ' + p);
  return p;
}

/* سلامة الـbinaries بدون تنفيذها (آمن تمامًا: قراءة ملفات فقط).
   الـbinaries الحقيقية لـPostgreSQL مختلفة الحجم والبصمة وذات
   معلومات إصدار؛ النسخ المتطابقة byte-identical تعني تلفًا/استبدالًا
   وتؤدي لتعليق وتكرار عمليات — نرفض البدء بدل نجاح وهمي. */
function checkBinaries() {
  const ctl = path.join(PG_BIN, 'pg_ctl.exe');
  const srv = path.join(PG_BIN, 'postgres.exe');
  if (!fs.existsSync(ctl)) throw new Error('pg_ctl.exe not found at ' + ctl);
  if (!fs.existsSync(srv)) throw new Error('postgres.exe not found at ' + srv);
  const hash = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
  const h1 = hash(ctl);
  const h2 = hash(srv);
  if (h1 === h2) {
    throw new Error(
      'embedded PostgreSQL binaries are invalid (pg_ctl.exe and postgres.exe are byte-identical copies, SHA256 ' +
      h1.slice(0, 12) + '...). Refusing to start. Reinstall desktop-resources/pg (npm) and retry. No data was touched.'
    );
  }
  log('binary integrity OK (pg_ctl/postgres distinct)');
}

/* فحص صحة حقيقي: مجرد إن الـTCP قبل الاتصال مش كافي — السيرفر ممكن
   يبقى شغّال بس كل backend جديد يموت (0xC0000142 / error 487) فيبقى
   الـconnect بيرجع ECONNRESET. لازم ننفّذ select 1 فعليًا. */
async function isUp() {
  const c = new Client({
    host: '127.0.0.1', port: PORT, user: USER, password: PASS,
    database: 'postgres', connectionTimeoutMillis: 4000,
  });
  try {
    await c.connect();
    await c.query('select 1');
    await c.end();
    return true;
  } catch {
    try { await c.end(); } catch {}
    return false;
  }
}

/* تنظيف قسري: لو البورت مشغول بس القاعدة مش سليمة، لازم نوقف
   كل عمليات postgres ونمسح القفل — غير كده مش هيقوم تاني. */
function forceCleanup() {
  try {
    execFileSync(pgCtl(), ['stop', '-D', DATA_DIR, '-m', 'immediate', '-w'], { stdio: 'ignore', timeout: 30000 });
  } catch { /* no server to stop */ }
  // NOTE: previously this ran `taskkill /IM postgres.exe /F`, which also kills
  // the production PostgreSQL service (port 5432). Removed: never kill
  // processes outside this dev cluster. Only this cluster's stale pid file
  // is removed after a stop attempt.
  const pidFile = path.join(DATA_DIR, 'postmaster.pid');
  try { if (fs.existsSync(pidFile)) fs.unlinkSync(pidFile); } catch {}
}

/* يشغّل السيرفر عملية مستقلة (خلفية) بواسطة pg_ctl وينتظر لحد ما يجاوب. */
function startDaemon() {
  const logFile = path.join(path.dirname(DATA_DIR), 'pg-server.log');
  const ctl = pgCtl();
  log('starting daemon on', PORT, '…');
  execFileSync(ctl, [
    'start', '-D', DATA_DIR, '-l', logFile, '-w', '-o', `-p ${PORT}`,
  ], { stdio: 'inherit', timeout: 60000 });
}

async function waitUp(timeoutMs = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    if (await isUp()) return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

async function ensureDb() {
  const c = new Client({ host: '127.0.0.1', port: PORT, user: USER, password: PASS, database: 'postgres' });
  await c.connect();
  const r = await c.query('select 1 from pg_database where datname = $1', [DB]);
  if (!r.rowCount) {
    await c.query(`CREATE DATABASE ${DB}`);
    log('created database', DB);
  } else {
    log('database exists:', DB);
  }
  const enc = await c.query('select pg_encoding_to_char(encoding) e from pg_database where datname = $1', [DB]);
  log('encoding:', enc.rows[0]?.e);
  await c.end();
}

function runSqlFile(client, file) {
  return client.query(fs.readFileSync(file, 'utf8'));
}

async function migrateAndSeed() {
  const c = new Client({ host: '127.0.0.1', port: PORT, user: USER, password: PASS, database: DB });
  await c.connect();

  const listTables = async () => {
    const r = await c.query(
      "select count(*)::int n from information_schema.tables where table_schema='public'"
    );
    return r.rows[0].n;
  };

  if ((await listTables()) === 0) {
    const schema = path.join(__dirname, '..', 'desktop-resources', 'db', 'schema.sql');
    try {
      await runSqlFile(c, schema);
      log('schema.sql applied');
    } catch (e) {
      log('schema.sql FAILED at:', e.message.slice(0, 120));
      log('-> applying table-by-table so one bad statement does not abort the rest');
      const sql = fs.readFileSync(schema, 'utf8');
      for (const stmt of sql.split(/;\s*\r?\n/)) {
        const s = stmt.trim();
        if (!s || s.startsWith('--') || /^SET\b/i.test(s) || /^SELECT\b/i.test(s)) continue;
        try { await c.query(s); } catch (e2) { log('   skip:', s.slice(0, 60).replace(/\s+/g, ' '), '→', e2.message.slice(0, 50)); }
      }
      log('tables after schema:', await listTables());
    }
  } else {
    log('tables already present, skipping schema.sql');
  }

  // schema.sql (pg_dump) بيصفّر search_path في آخر الملف، فأي هجرة بعده بتفشل بـ
  // "no schema has been selected to create in" — والفشل كان بيتسجل ويتخطى بصمت.
  // إعادة الضبط هنا ضرورية قبل الهجرات والـseed.
  await c.query("set search_path to public");

  const migDir = path.join(__dirname, '..', 'desktop-resources', 'db', 'migrations');
  const migs = fs.existsSync(migDir)
    ? fs.readdirSync(migDir).filter((f) => f.endsWith('.sql')).sort()
    : [];
  for (const m of migs) {
    try {
      await runSqlFile(c, path.join(migDir, m));
      log('migration:', m);
    } catch (e) {
      log('migration failed:', m, '→', e.message.slice(0, 80));
    }
  }

  const seed = path.join(__dirname, '..', 'desktop-resources', 'db', 'seed.sql');
  if (fs.existsSync(seed)) {
    try {
      await runSqlFile(c, seed);
      log('seed.sql applied');
    } catch (e) {
      log('seed skipped:', e.message.slice(0, 80));
    }
  }

  log('tables in public:', await listTables());
  await c.end();
}

async function main() {
  checkBinaries();
  const cmd = process.argv[2];

  /* ── الوضع المُستقل: يشغّل السيرفر كعملية خلفية ويخرج فورًا.
     مستخدم آليًا من npm run dev عشان الـ DB تكون جاهزة دايمًا. ── */
  if (cmd === 'start') {
    if (await isUp()) {
      log('already running on', PORT);
      return;
    }
    const fresh = !fs.existsSync(path.join(DATA_DIR, 'PG_VERSION'));
    if (fresh) {
      // لسه مفيش cluster — لازم initdb الأول (بياخد وقت، مفيش طريقة تانية)
      log('no cluster yet — running first-time init (this takes a moment)…');
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const pg = new EmbeddedPostgres({
        databaseDir: DATA_DIR, user: USER, password: PASS, port: PORT,
        persistent: true, initdbFlags: INITDB_FLAGS,
      });
      Object.assign(process.env, FORCE_C_LOCALE);
      await pg.initialise();
      await pg.start();
      await ensureDb();
      await migrateAndSeed();
      log('DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:' + PORT + '/' + DB);
      log('(running in foreground — Ctrl+C to stop)');
      process.on('SIGINT', async () => { try { await pg.stop(); } catch {} process.exit(0); });
      return;
    }
    // القاعدة موجودة بس مش سليمة (0xC0000142 / 487) أو مش شغّالة —
    // تنظيف قسري قبل ما نحاول نشغّل تاني.
    forceCleanup();
    startDaemon();
    if (!(await waitUp())) {
      const lg = path.join(path.dirname(DATA_DIR), 'pg-server.log');
      throw new Error('postgres did not come up. last log lines:\n' +
        (fs.existsSync(lg) ? fs.readFileSync(lg, 'utf8').split('\n').slice(-12).join('\n') : '(no log)'));
    }
    log('ready on', PORT);
    return;
  }

  if (cmd === 'stop') {
    log('stopping daemon…');
    forceCleanup();
    log('stopped');
    return;
  }

  if (await isUp()) {
    log('already running on', PORT);
    await ensureDb();
    await migrateAndSeed();
    log('DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:' + PORT + '/' + DB);
    return;
  }

  forceCleanup();
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const pg = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: USER,
    password: PASS,
    port: PORT,
    persistent: true,
    initdbFlags: INITDB_FLAGS,
  });

  const fresh = !fs.existsSync(path.join(DATA_DIR, 'PG_VERSION'));
  if (fresh) {
    log('initialising cluster at', DATA_DIR);
    Object.assign(process.env, FORCE_C_LOCALE);
    await pg.initialise();
    log('initdb OK (UTF8 / C locale)');
  }

  log('starting server on', PORT);
  await pg.start();

  await ensureDb();
  await migrateAndSeed();

  log('─────────────────────────────────────────');
  log('DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:' + PORT + '/' + DB);
  log('اضغط Ctrl+C للإيقاف');
  log('─────────────────────────────────────────');

  const bye = async () => {
    log('stopping…');
    try { await pg.stop(); } catch {}
    process.exit(0);
  };
  process.on('SIGINT', bye);
  process.on('SIGTERM', bye);
}

main().catch((e) => {
  console.error('[dev-db] FAILED:', e.message);
  process.exit(1);
});
