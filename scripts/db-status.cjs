/**
 * تشخيص قاعدة التطوير المدمجة — read-only بالكامل (لا كتابة، لا init، لا قتل عمليات، لا Migrations).
 *
 *   node scripts/db-status.cjs status  → حالة المنفذ والعمليات والاتصال (يخرج 0 دائمًا)
 *   node scripts/db-status.cjs check   → نفس الفحص لكن يخرج 1 إن كانت القاعدة DOWN أو الـbinaries تالفة
 *   node scripts/db-status.cjs logs    → آخر سجلات pg-server.log + postmaster.opts (يخرج 0 دائمًا)
 *
 * المنفذ المستهدف: DEV_DB_PORT (افتراضي 55432). قاعدة البيانات: app_db.
 */
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { execSync } = require('child_process');

const PG_MODULES = path.join(__dirname, '..', 'desktop-resources', 'pg', 'node_modules');
let Client;
try {
  ({ Client } = require(path.join(PG_MODULES, 'pg')));
} catch {
  ({ Client } = require('pg'));
}

const PG_BIN = path.join(PG_MODULES, '@embedded-postgres', 'windows-x64', 'native', 'bin');
const PORT = Number(process.env.DEV_DB_PORT || 55432);
const DB = 'app_db';
const DATA_DIR = path.join(process.env.LOCALAPPDATA || __dirname, 'BravoDevDb', 'pgdata');
const LOG_FILE = path.join(path.dirname(DATA_DIR), 'pg-server.log');

function log(...a) { console.log('[db-status]', ...a); }

function binaryState() {
  const ctl = path.join(PG_BIN, 'pg_ctl.exe');
  const srv = path.join(PG_BIN, 'postgres.exe');
  if (!fs.existsSync(ctl) || !fs.existsSync(srv)) return { ok: false, reason: 'missing binary' };
  const hash = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
  const h1 = hash(ctl), h2 = hash(srv);
  if (h1 === h2) return { ok: false, reason: 'byte-identical copies (not real PostgreSQL)', hash: h1.slice(0, 12) + '...' };
  return { ok: true };
}

function portListening() {
  try {
    const out = execSync(`powershell -NoProfile -NonInteractive -Command "netstat -ano | Select-String ':${PORT} ' | Out-String"`, { encoding: 'utf8', timeout: 10000 });
    return String(out || '').trim().length > 0;
  } catch { return false; }
}

function rogueCount() {
  try {
    const out = execSync('powershell -NoProfile -NonInteractive -Command "(Get-Process gpostgres -ErrorAction SilentlyContinue | Measure-Object).Count"', { encoding: 'utf8', timeout: 10000 });
    return Number(String(out).trim()) || 0;
  } catch { return 0; }
}

async function sqlCheck() {
  const c = new Client({
    host: '127.0.0.1', port: PORT, user: 'postgres', password: 'postgres',
    database: 'postgres', connectionTimeoutMillis: 4000,
  });
  try {
    await c.connect();
    const r = await c.query('SELECT version() AS v, current_database() AS db, current_user AS u, inet_server_port() AS p;');
    await c.end();
    return { ok: true, ...r.rows[0] };
  } catch (e) {
    try { await c.end(); } catch {}
    return { ok: false, error: e.message.slice(0, 160) };
  }
}

function printLogs() {
  const opts = path.join(DATA_DIR, 'postmaster.opts');
  log('data dir:', DATA_DIR, 'exists:', fs.existsSync(DATA_DIR));
  log('PG_VERSION:', fs.existsSync(path.join(DATA_DIR, 'PG_VERSION')) ? fs.readFileSync(path.join(DATA_DIR, 'PG_VERSION'), 'utf8').trim() : '(none)');
  log('postmaster.pid present:', fs.existsSync(path.join(DATA_DIR, 'postmaster.pid')));
  if (fs.existsSync(opts)) { log('--- postmaster.opts ---'); console.log(fs.readFileSync(opts, 'utf8').trim()); }
  if (fs.existsSync(LOG_FILE)) {
    const lines = fs.readFileSync(LOG_FILE, 'utf8').split('\n').slice(-40).join('\n');
    log('--- last 40 lines of pg-server.log ---');
    console.log(lines);
  } else {
    log('no pg-server.log at', LOG_FILE);
  }
}

async function main() {
  const mode = process.argv[2] || 'status';
  if (mode === 'logs') { printLogs(); return; }

  const bin = binaryState();
  const listening = portListening();
  const sql = await sqlCheck();
  log('port:', PORT, PORT === 55432 ? '(expected dev port)' : '');
  log('binaries:', bin.ok ? 'OK (distinct)' : 'INVALID — ' + bin.reason);
  log('rogue gpostgres processes:', rogueCount());
  log('port listening:', listening ? 'YES' : 'NO');
  log('postmaster.pid present:', fs.existsSync(path.join(DATA_DIR, 'postmaster.pid')));
  log('SQL read-only check:', sql.ok ? `UP version=${sql.v} db=${sql.db} user=${sql.u} port=${sql.p}` : `DOWN (${sql.error || 'unreachable'})`);
  log('target database:', DB, '(dev cluster; production app_db on 5432 untouched)');

  if (mode === 'check') {
    if (!bin.ok || !sql.ok) { log('CHECK FAIL'); process.exit(1); }
    log('CHECK PASS');
  }
}

main().catch((e) => { console.error('[db-status] FAILED:', e.message); process.exit(1); });
