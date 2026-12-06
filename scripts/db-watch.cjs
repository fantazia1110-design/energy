/**
 * حارس القاعدة (watchdog) — يعالج التعطّل نهائيا.
 *
 * المشكلة: PostgreSQL المُدمج على ويندوز بيقفل بعد كام دقايق بـ
 *   0xC0000142 (STATUS_DLL_INIT_FAILED) ← ويندوز مش قادر يكمّل
 *   DLLs لعملية جديدة، فكل backend جديد بيموت وبيرجع ECONNRESET.
 *   ده بيخلي Next.js يطلّع أخطاء اتصال و"Jest worker".
 *   مفيش إعداد في postgres بيعالج ده — فالحل هو الإصلاح التلقائي.
 *
 *   node scripts/db-watch.cjs          → تشغيل الحارس (إلّا-loop)
 *
 * الحارس بيتأكد إن القاعدة سليمة كل 15 ثانية، ولو فشل اتصالين
 * متتاليين بيعيد تشغيلها. بيعمل كده لوحده طول ما السيرفر شغّال.
 *
 * حارس واحد بس في أي وقت — القفل فيه pid + heartbeat بيتجدد كل دورة:
 *   - قفل طازة وصاحبته لسه عايشة وشغّاله فعلاً (بيتشيك بالـcmdline
 *     عشان ويندوز بيعيد استخدام الـpid) → واحد تاني شغّال → نخرج.
 *   - قفل قديم أو صاحبه مات (اتقتل بالـforce والـexit handler ما
 *     اشتغلش) → نمسحه وناخده بـ flag wx (كتابة حصرية).
 *   - كل دورة بنراجع إن لسه إحنا أصحاب القفل — لو حد خطفه نخرج.
 */
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { spawn, execFileSync } = require('node:child_process');

const PG_MODULES = path.join(__dirname, '..', 'desktop-resources', 'pg', 'node_modules');
const { Client } = require(path.join(PG_MODULES, 'pg'));

const PORT = Number(process.env.DEV_DB_PORT || 55432);
const DB = 'app_db';
const INTERVAL_MS = Number(process.env.DEV_DB_WATCH_MS || 15000);
const LOCK = path.join(process.env.LOCALAPPDATA || __dirname, 'BravoDevDb', 'watchdog.pid');
const LOCK_FRESH_MS = INTERVAL_MS * 3;

function log(...a) {
  console.log('[db-watch]', ...a);
}

/* فحص سلامة بدون تنفيذ الـbinaries: إن كانت pg_ctl/postgres نسخًا
   متطابقة فإنها ليست PostgreSQL — نرفض إعادة التشغيل بدل تكرار الأعطال. */
function binariesInvalid() {
  try {
    const PG_BIN = path.join(PG_MODULES, '@embedded-postgres', 'windows-x64', 'native', 'bin');
    const hash = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
    return hash(path.join(PG_BIN, 'pg_ctl.exe')) === hash(path.join(PG_BIN, 'postgres.exe'));
  } catch { return true; }
}

function readLock() {
  try {
    const [pid, ts] = fs.readFileSync(LOCK, 'utf8').trim().split(/\s+/);
    return { pid: Number(pid) || 0, ts: Number(ts) || 0 };
  } catch {
    return { pid: 0, ts: 0 };
  }
}

function writeLock() {
  fs.writeFileSync(LOCK, process.pid + ' ' + Date.now());
}

function isAlive(pid) {
  try { process.kill(pid, 0); return true; } catch { return false; }
}

/* العملية اللي في القفل ده فعلاً حارس db-watch؟ بنسأل ويندوز عن الـ
   cmdline — مش بنثق في الـpid لوحده لأنه ممكن يكون اتراجع استخدامه. */
function holderIsRealWatchdog(pid) {
  try {
    const out = execFileSync(
      'powershell',
      ['-NoProfile', '-NonInteractive', '-Command',
        `(Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}' -ErrorAction SilentlyContinue).CommandLine`],
      { timeout: 5000, encoding: 'utf8', windowsHide: true },
    );
    return out.includes('db-watch');
  } catch {
    return false;
  }
}

async function ping() {
  const c = new Client({
    host: '127.0.0.1', port: PORT, user: 'postgres', password: 'postgres',
    database: DB, connectionTimeoutMillis: 5000,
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

function restart() {
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve(-1), 180000);
    const p = spawn(process.execPath, [path.join(__dirname, 'dev-db.cjs'), 'start'], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { out += d; });
    p.on('close', (code) => { clearTimeout(t); log(out.trim().split('\n').slice(-2).join(' | ')); resolve(code); });
  });
}

async function main() {
  if (binariesInvalid()) {
    log('embedded PostgreSQL binaries are invalid (byte-identical). watchdog refuses to restart anything. reinstall desktop-resources/pg.');
    process.exit(1);
  }
  fs.mkdirSync(path.dirname(LOCK), { recursive: true });

  const claim = () => {
    try { fs.unlinkSync(LOCK); } catch {}
    try { fs.writeFileSync(LOCK, process.pid + ' ' + Date.now(), { flag: 'wx' }); return true; }
    catch { return false; }
  };

  /* ملكية القفل عند البدء. */
  const l = readLock();
  const fresh = l.pid && l.pid !== process.pid && Date.now() - l.ts < LOCK_FRESH_MS;
  if (fresh && isAlive(l.pid) && holderIsRealWatchdog(l.pid)) {
    log('another watchdog already running (pid ' + l.pid + ') — exiting');
    return;
  }
  if (!claim()) {
    const l2 = readLock();
    if (l2.pid !== process.pid) {
      log('another watchdog won the race — exiting');
      return;
    }
  }

  const bye = () => {
    try { const c = readLock(); if (c.pid === process.pid) fs.unlinkSync(LOCK); } catch {}
    process.exit(0);
  };
  process.on('SIGINT', bye);
  process.on('SIGTERM', bye);
  process.on('exit', () => {
    try { const c = readLock(); if (c.pid === process.pid) fs.unlinkSync(LOCK); } catch {}
  });

  log('watching every ' + (INTERVAL_MS / 1000) + 's (pid ' + process.pid + ')');
  let bad = 0;
  for (;;) {
    /* heartbeat + كشف الخطف: لو حد تاني ادّعى القفل وهو طازة، نخرج. */
    const cur = readLock();
    if (cur.pid && cur.pid !== process.pid && Date.now() - cur.ts < LOCK_FRESH_MS) {
      log('another watchdog took the lock (pid ' + cur.pid + ') — exiting');
      process.exit(0);
    }
    if (cur.pid !== process.pid) {
      if (!claim()) {
        const c2 = readLock();
        if (c2.pid !== process.pid) {
          log('could not reclaim lock — exiting');
          process.exit(0);
        }
      }
    } else {
      writeLock();
    }

    const ok = await ping();
    if (ok) {
      if (bad) log('recovered automatically');
      bad = 0;
    } else {
      bad++;
      log('unhealthy (' + bad + '/2)');
      if (bad >= 2) {
        bad = 0;
        log('restarting postgres…');
        await restart();
      }
    }
    await new Promise((r) => setTimeout(r, INTERVAL_MS));
  }
}

main().catch((e) => { console.error('[db-watch] FAILED:', e.message); process.exit(1); });
