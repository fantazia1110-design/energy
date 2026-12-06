/* ══════════════════════════════════════════════════════════════════════
 *  مشرف سيرفر التطوير — يخلّي السيرفر «يتحدث لوحده»
 * ══════════════════════════════════════════════════════════════════════
 *  المشكلة: `next dev` لووقع (نفاد ميموري، خطأ في إعداد، أو أي تعطل
 *  عابر) بيقف وخلاص — وأنا قاعد بستنى أعيد تشغيله بإيدي.
 *
 *  المشرف ده بيعمل تلات حاجات:
 *   ① بيقتل أي عملية قاعدة على البورت الأول (من تشغيل قديم).
 *   ② بيشغّل `next dev` وبيتراقبه.
 *   ③ لو خرج أو البورت مردّش → بيعيد تشغيله لوحده بعد ثانية.
 *
 *  التشغيل:  npm run dev:auto
 *  الإيقاف:  Ctrl+C  (بيقفل على طول وما بيعيدش التشغيل)
 */
import { spawn, execSync } from 'node:child_process';
import { watch, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import path from 'node:path';

const PORT = Number(process.env.PORT || 3000);
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const ROOT = process.cwd();

/** بيقتل أي حاجة شغّالة على البورت (تشغيل قديم / نسخة معلّقة) */
function freePort() {
  try {
    if (process.platform === 'win32') {
      const out = execSync(`netstat -ano | findstr :${PORT}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
      const pids = new Set(
        out
          .split(/\r?\n/)
          .map((l) => l.trim().split(/\s+/).pop())
          .filter((x) => x && x !== '0')
      );
      for (const pid of pids) {
        try { process.kill(Number(pid), 'SIGTERM'); } catch { /* خلاص مقفول */ }
      }
    }
  } catch {
    /* مفيش حاجة على البورت */
  }
}

let child = null;
let stopping = false;
let restarts = 0;

function start() {
  freePort();
  child = spawn(npmCmd, ['run', 'dev', '--', '--port', String(PORT)], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, PORT: String(PORT) },
  });
  child.on('exit', (code, signal) => {
    child = null;
    if (stopping) return;
    restarts += 1;
    console.log(`\n[مشرف] السيرفر وقف (${signal || `كود ${code}`}) — بيعيد التشغيل… (مرة ${restarts})`);
    setTimeout(start, 1000);
  });
}

/** صحة البورت كل 10 ثواني — لو السيرفر اختفى من غير ما يبلّغ نعيده */
async function health() {
  for (;;) {
    await sleep(10000);
    if (stopping) return;
    if (!child) continue;
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 4000);
      await fetch(`http://localhost:${PORT}/`, { signal: ctrl.signal });
      clearTimeout(t);
    } catch {
      console.log('[مشرف] البورت مش بيرد — بيعيد تشغيل السيرفر…');
      try { child.kill('SIGTERM'); } catch { /* ignore */ }
    }
  }
}

/* ══════════════════════════════════════════════════════════════════════
 *  التحديث اللحظي لملفات CSS العامة
 * ══════════════════════════════════════════════════════════════════════
 *  تعديل `globals.css` بينى-server بيعيد البناء، بس المتصفح مش بياخد
 *  التحديث تلقائياً — فتنتهي Bloody needing manual refresh.
 *
 *  ⚠ مهم: لمس وقت الملف بـ utimes (من غير تغيير المحتوى) **مش كفاية**.
 *    عامل postcss بيعمل كاش على هاش *المحتوى*، فلمس mtime بس بيخلي
 *    السيرفر يقدّم نفس الـCSS القديم من الكاش — وده بالظبط اللي كان بيخلّي
 *    تعديلات الـCSS ما تظهرش أصلاً في المتصفح.
 *    الحل: نكتب تغييرًا حقيقيًا tiny في *ملف الـCSS نفسه اللي اتغيّر*
 *    (سطر newline بنشيله ونرجّعه) عشان الهاش يتغيّر ويترجم من جديد.
 *    بنعمل كده بدل ما نلمس layout.tsx عشان ما نعملش كوميتات فاضية.
 */
let cssTimer = 0;
/** بننتظر بناء Next يخلص (≈1.8 ثانية) قبل ما ن bump —
 *  غير كده الصفحة بتتحدّث وهي لسه بتاخد CSS القديم. */
const CSS_SETTLE_MS = 2400;

/** تغيير حقيقي في المحتوى (مش مجرد لمس وقت) — يجبر إعادة ترجمة الـCSS */
function bumpCss(fileAbs) {
  const src = readFileSync(fileAbs, 'utf8');
  const endsWithNewline = src.endsWith('\n');
  writeFileSync(fileAbs, endsWithNewline ? src.slice(0, -1) : `${src}\n`);
}

function watchCss() {
  const srcDir = path.join(ROOT, 'src');
  try {
    watch(srcDir, { recursive: true }, (_type, file) => {
      if (!file || !/\.(css|scss|sass|less)$/i.test(file)) return;
      if (file.replace(/\\/g, '/').includes('.next/')) return;
      clearTimeout(cssTimer);
      cssTimer = setTimeout(() => {
        const abs = path.resolve(srcDir, file);
        try {
          bumpCss(abs);
          console.log(`[مشرف] CSS اتغيّر (${path.basename(file)}) — تحديث لحظي للصفحة`);
        } catch {
          /* الملف اتشال في نفس اللحظة — نتجاهل */
        }
      }, CSS_SETTLE_MS);
    });
  } catch {
    /* مراقبة مجلدات متداخلة مش مدعومة على كل الأنظمة — نكمل بدونها */
  }
}

/* ══════════════════════════════════════════════════════════════════════
 *  الكوميت التلقائي — يشتغل مع السيرفر
 *  أي تعديل في ملفات المشروع بيتحفظ في كوميت فوري، عشان ما يضيعش شغل
 *  لو مسحت ملفات أو عملت reset بالغلط. شغّال في مسار منفصل عن السيرفر،
 *  فلو السيرفر اتعاد تشغيله هو مش هيتأثر.
 */
let committer = null;
function startAutoCommit() {
  const script = path.join(ROOT, 'scripts', 'auto-commit.mjs');
  try {
    if (!existsSync(script)) return;
    committer = spawn(process.execPath, [script], {
      stdio: 'inherit',
      cwd: ROOT,
    });
    committer.on('exit', (code) => {
      committer = null;
      if (stopping) return;
      console.log(`\n[مشرف] الكوميت التلقائي وقف (كود ${code}) — بيعيد تشغيله…`);
      setTimeout(startAutoCommit, 2000);
    });
  } catch {
    /* مفيش كوميت تلقائي — السيرفر شغال عادي */
  }
}

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    stopping = true;
    console.log('\n[مشرف] إيقاف — مع السلامة');
    try { child?.kill('SIGTERM'); } catch { /* ignore */ }
    try { committer?.kill('SIGTERM'); } catch { /* ignore */ }
    process.exit(0);
  });
}

console.log(`[مشرف] تشغيل سيرفر التطوير على البورت ${PORT} — لو وقف هيرجع لوحده، والتعديلات بتظهر لحظياً. للإيقاف: Ctrl+C`);
start();
health();
watchCss();
if (process.env.BRAVO_AUTOCOMMIT === '1' || process.env.BRAVO_AUTOCOMMIT === 'true') {
  startAutoCommit();
}