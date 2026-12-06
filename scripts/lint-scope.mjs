/**
 * ============================================================
 *  BRAVO — فحص ذكي متدرّج للنطاق (Scope-aware lint)
 *  ------------------------------------------------------------
 *  يختار نطاق الفحص حسب حجم التعديل:
 *
 *   • لا ملفات معدّلة                      → خروج سريع (لا شيء يُفحص)
 *   • 1–2 ملفات معدّلة                     → فحص الملفات المعدّلة فقط (الأسرع)
 *   • كل التعديلات في مجلد واحد واضح       → فحص مجلد الوحدة كاملة
 *   • تعديلات واسعة عبر وحدات/إعدادات      → الفحص الكامل `eslint .`
 *
 *  الفحص الكامل يبقى متاحًا دائمًا عبر `npm run lint`.
 *
 *  التشغيل:  npm run lint:scope [-- FILES...]
 *            npm run lint:scope -- --full        (نفس `npm run lint`)
 *  ============================================================
 */

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

const ROOT = process.cwd();
const args = process.argv.slice(2);
const FULL = args.includes('--full');
const EXPLICIT_FILES = args.filter((a) => !a.startsWith('--'));
const exts = new Set(['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs']);

/* مجلدات لا تُفحص أصلًا في هذا التطبيق (مكررات/مولّدة/اعتمادات خارجي) */
const SKIP_DIR_PATTERNS = [
  /(^|\/)node_modules(\/|$)/,
  /(^|\/)\.next(-build|-verify|-runtime-verify-[^/]*)?(\/|$)/,
  /(^|\/)out(\/|$)/,
  /(^|\/)build(\/|$)/,
  /(^|\/)dist(\/|$)/,
  /(^|\/)dist-desktop(\/|$)/,
  /(^|\/)desktop-resources(\/|$)/,
  /(^|\/)test-results(\/|$)/,
  /(^|\/)playwright-report(\/|$)/,
  /(^|\/)\.playwright-mcp(\/|$)/,
  /(^|\/)coverage(\/|$)/,
  /(^|\/)image-search(\/|$)/,
  /(^|\/)logs(\/|$)/,
  /(^|\/)\.git(\/|$)/,
  /(^|\/)\.vercel(\/|$)/,
];

function relativePath(p) {
  return relative(ROOT, p).replaceAll('\\', '/');
}

function git(argsList) {
  try {
    return execFileSync('git', argsList, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

function collectChanged() {
  const tracked = new Set(git(['diff', '--name-only', 'HEAD']));
  const untracked = git(['ls-files', '--others', '--exclude-standard']);
  for (const f of untracked) tracked.add(f);
  return [...tracked];
}

function lintable(files) {
  return files
    .map((f) => f.trim())
    .filter(Boolean)
    .map((f) => f.replaceAll('\\', '/'))
    .filter((f) => exts.has(f.slice(f.lastIndexOf('.'))))
    .filter((f) => existsSync(join(ROOT, f)))
    .filter((f) => !SKIP_DIR_PATTERNS.some((re) => re.test(f)));
}

function commonDirectory(files) {
  if (files.length === 0) return null;
  const dirs = files.map((f) => dirname(f));
  let prefix = dirs[0];
  for (const d of dirs) {
    while (!(d === prefix || d.startsWith(prefix + '/') || prefix === '') && prefix !== '.') {
      prefix = prefix.slice(0, prefix.lastIndexOf('/'));
    }
  }
  return prefix === '' ? '.' : prefix;
}

function eslint(argsList) {
  const isWin = process.platform === 'win32';
  const bin = isWin ? join(ROOT, 'node_modules', '.bin', 'eslint.cmd') : join(ROOT, 'node_modules', '.bin', 'eslint');
  /* يفضل node مع CLI مباشرة لتجنّب مشاكل eslint.cmd في بعض البيئات */
  const cli = existsSync(join(ROOT, 'node_modules', 'eslint', 'bin', 'eslint.js'))
    ? join(ROOT, 'node_modules', 'eslint', 'bin', 'eslint.js')
    : null;
  if (cli) {
    return execFileSync(process.execPath, [cli, ...argsList], { cwd: ROOT, stdio: 'inherit' });
  }
  if (existsSync(bin)) {
    return execFileSync(bin, argsList, { cwd: ROOT, stdio: 'inherit', shell: isWin });
  }
  // fallback: npx
  return execFileSync('npx', ['eslint', ...argsList], { cwd: ROOT, stdio: 'inherit', shell: isWin });
}

function log(obj) {
  // لماذا: يخرج الملفات المستهدفة والوضع المختار عشان نفس الرسالة تحصل في CI والـ logs
  const files = obj.files.map((f) => '  · ' + f).join('\n');
  console.log(
    `[lint:scope] الوضع=${obj.mode} — ${obj.files.length} ملف` + (obj.files.length ? '\n' + files : ''),
  );
}

function run() {
  if (FULL) {
    log({ mode: 'full', files: ['(المشروع كامل)'] });
    eslint(['.']);
    return;
  }

  const explicit = lintable(EXPLICIT_FILES);
  if (EXPLICIT_FILES.length > 0) {
    log({ mode: 'explicit', files: explicit });
    eslint(explicit);
    return;
  }

  const changed = lintable(collectChanged());
  if (changed.length === 0) {
    console.log('[lint:scope] لا توجد ملفات معدّلة — لا حاجة للفحص.');
    return;
  }

  /* تعديل ملف أو ملفين: فحص المعدّل فقط */
  if (changed.length <= 2) {
    log({ mode: 'targeted', files: changed });
    eslint(changed);
    return;
  }

  /* تعديل وحدة كاملة: كل الملفات في نفس المجلد → فحص المجلد */
  const commonDir = commonDirectory(changed);
  const distinctDirs = new Set(changed.map((f) => dirname(f))).size;
  if (distinctDirs <= 2 && commonDir && commonDir !== '.') {
    console.log(`[lint:scope] الوضع=module — فحص ${commonDir} (${changed.length} ملف معدّل)`);
    eslint([commonDir]);
    return;
  }

  /* تعديل واسع: فحص كامل الـ project */
  console.log(`[lint:scope] الوضع=full — تعديلات عبر وحدات متعددة (${changed.length} ملف) — فحص كامل`);
  eslint(['.']);
}

try {
  run();
  process.exit(0);
} catch (e) {
  process.exit(typeof e.status === 'number' ? e.status : 1);
}
