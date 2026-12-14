#!/usr/bin/env node
/**
 * تجهيز المصدر للتصدير الثابت (GitHub Pages / أي `output: export`).
 *
 * لماذا: Next 16 يرفض `dynamicParams: true` مع `output: export`:
 *   Error: "dynamicParams: true" cannot be used with "output: export".
 * وإعداد المقطع لا يمكن أن يكون تعبيرًا على `process.env` (يُحلَّل ساكنًا).
 *
 * لذلك: القيمة الملتزمة في المستودع `true` (التشغيل العادي و Electron-standalone
 * يفتحان معرّفات قاعدة البيانات الحقيقية)، وهذه الخطوة تُعيدها `false`
 * في نسخة البناء الثابت فقط — قبل `next build` مباشرة.
 *
 * الاستخدام: node scripts/static-export-prepare.mjs   (أو npm run export:prepare)
 * آمنة للتكرار: تشغيلها مرتين لا يغيّر شيئًا.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const APP = path.join(ROOT, 'src', 'app');
const TRUE_LINE = 'export const dynamicParams = true;';
const FALSE_LINE = 'export const dynamicParams = false;';

const pages = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name === 'page.tsx') pages.push(full);
  }
};
walk(APP);

let flipped = 0;
let already = 0;
const unexpected = [];

for (const file of pages) {
  const src = fs.readFileSync(file, 'utf8');
  if (!src.includes('dynamicParams')) continue;
  if (src.includes(FALSE_LINE)) {
    already += 1;
    continue;
  }
  if (!src.includes(TRUE_LINE)) {
    unexpected.push(path.relative(ROOT, file));
    continue;
  }
  fs.writeFileSync(file, src.replace(TRUE_LINE, FALSE_LINE), 'utf8');
  flipped += 1;
}

console.log(`[static-export] صفحات: ${pages.length} · حُوِّلت إلى false: ${flipped} · كانت false: ${already}`);
if (unexpected.length) {
  console.error('[static-export] أشكال غير متوقعة — راجعها يدويًا:');
  for (const f of unexpected) console.error('  - ' + f);
  process.exit(1);
}

const leftover = pages.filter((f) => fs.readFileSync(f, 'utf8').includes(TRUE_LINE));
if (leftover.length) {
  console.error(`[static-export] فشل: ${leftover.length} ملفًا ما زال dynamicParams = true`);
  process.exit(1);
}
console.log('[static-export] جاهز لبناء output: export');

// CSS url('/fonts/...') is not automatically prefixed by Next basePath.
// This runs only on the disposable Pages build source, never the live server.
const basePath = process.env.BASE_PATH || '/energy';
if (!/^\/[a-zA-Z0-9_/-]*$/.test(basePath)) throw new Error('Invalid static BASE_PATH');
let fontFiles = 0;
function prefixFonts(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) prefixFonts(file);
    else if (entry.name.endsWith('.css')) {
      const before = fs.readFileSync(file, 'utf8');
      const after = before.replace(/url\((['"]?)\/fonts\//g, `url($1${basePath}/fonts/`);
      if (before !== after) {fs.writeFileSync(file, after); fontFiles++;}
    }
  }
}
prefixFonts(path.join(ROOT, 'src'));
console.log(`[static-export] font asset paths prefixed in ${fontFiles} CSS files`);
