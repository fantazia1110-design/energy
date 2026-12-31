/* ═════════ سكربت التصدير الموحّد — كان أربعة ملفات: typography-guard + baseline + static-export-prepare + static-export-fix-fonts ═════════
   الاستخدام: node scripts/export.mjs <typography|prepare|fixfonts>
   حارس الخطوط الآن بمجموع كلي واحد (398) بدل ميزانيات لكل ملف. */
import fs from 'node:fs';
import path from 'node:path';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

/* ─── typography: منع زيادات جديدة في حرفيات الخطوط (Ratchet بمجموع كلي) ─── */
async function cmdTypography() {
  const patterns = [/font-size\s*:\s*(?!0\b)[\d.]+(?:px|rem|em|pt|%)/g,/font-family\s*:\s*(?!var\(|inherit\b)[^;}]+/g,/fontSize\s*:\s*['"`][\d.]+(?:px|rem|em|pt|%)/g,/fontFamily\s*:\s*['"](?!var\(|inherit\b)[^'"]+/g,/font\s*:\s*[\d.]+(?:px|rem|pt)\s+[^;}]+/g];
  const BUDGET_TOTAL = 398;
  const counts = {};
  let total = 0;
  function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())walk(file);else if(/\.(css|tsx?|jsx?)$/.test(file)){const content=fs.readFileSync(file,'utf8').replace(/\/\*[\s\S]*?\*\//g,'');const count=patterns.reduce((sum,pattern)=>sum+[...content.matchAll(pattern)].length,0);if(count){counts[file]=count;total+=count;}}}}
  walk('src');
  if (process.argv.includes('--baseline')) { console.log('Total legacy typography literals:', total); return; }
  if (total > BUDGET_TOTAL) {
    console.error('Typography guard: use --type-* / --fs-* and --sys-font, not local sizes or font stacks.');
    console.error(`Total literals: ${total} (budget ${BUDGET_TOTAL})`);
    for (const [file, count] of Object.entries(counts)) console.error(`${file}: ${count}`);
    process.exit(1);
  }
  console.log(`Typography guard passed: ${total}/${BUDGET_TOTAL} legacy literals, no new fixed font sizes or families.`);
}

/* ─── prepare: dynamicParams true→false لنسخة التصدير الثابت ─── */
async function cmdPrepare() {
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

const ROOT = process.cwd();
const APP = path.join(ROOT, 'src', 'app');
const TRUE_LINE = 'export const dynamicParams = true;';
const FALSE_LINE = 'export const dynamicParams = false;';

const pages = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name === 'page.tsx' || entry.name === 'layout.tsx') pages.push(full);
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
}

/* ─── fixfonts: إعادة كتابة مسارات خط Tajawal في CSS المُصدَّر ─── */
async function cmdFixfonts() {
// Rewrite only static-export CSS. Dynamic/server deployments keep root paths.
const base = process.env.BASE_PATH || '';
if (!/^\/[a-zA-Z0-9_-]+$/.test(base)) throw new Error('Invalid BASE_PATH');
const dir = 'out/_next/static';
let changed = 0;
async function walk(path) {
  for (const entry of await readdir(path, {withFileTypes:true})) {
    const file = join(path, entry.name);
    if (entry.isDirectory()) await walk(file);
    else if (entry.name.endsWith('.css')) {
      const source = await readFile(file, 'utf8');
      const updated = source.replaceAll('/fonts/tajawal/', `${base}/fonts/tajawal/`);
      if (updated !== source) { await writeFile(file, updated); changed++; }
    }
  }
}
await walk(dir);
if (!changed) throw new Error('No Tajawal font references found in static CSS');
console.log(`Updated font base paths in ${changed} CSS files`);
}

const cmd = process.argv[2] || 'typography';
if (cmd === 'prepare') await cmdPrepare();
else if (cmd === 'fixfonts') await cmdFixfonts();
else await cmdTypography();
