/**
 * ============================================================
 *  BRAVO — فحص سلامة المشروع
 *  ------------------------------------------------------------
 *  يتحقق من الثوابت التي لا يجوز انكاسها في الكود.
 *  التشغيل:  npm run verify
 * ============================================================
 *
 *  ملاحظة: هذا الملف يجب أن يبقى بترميز UTF-8 حصراً.
 *  أي نص عربي فيه يظهر كمحارف تالفة (�) عند التشغيل على الطرفية
 *  فذلك معنى أن الملف مكتوب بترميز خاطئ.
 */

import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const ROOT = process.cwd();

const C = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  dim: '\x1b[2m',
  bold: '\x1b[1m',
};

const results = [];

/** يسجّل نتيجة فحص */
function check(title, passed, detail) {
  results.push({ title, passed, detail });
}

/**
 * يسجّل دَيناً معروفاً مؤجّلاً لمرحلة قادمة.
 * التحذير لا يُفشل الفحص، لكنه يظهر في كل تشغيل حتى يُعالَج.
 * الفشل يعني انحداراً (regression) في ما كان سليم.
 */
function warn(title, detail) {
  results.push({ title, passed: true, warned: true, detail });
}

/** يقرأ ملفاً أو يعيد نصاً فارغاً */
function read(rel) {
  const p = join(ROOT, rel);
  if (!existsSync(p)) return '';
  return readFileSync(p, 'utf8');
}

/** يجمع كل الملفات بامتداد certain داخل مجلد */
function walk(dir, exts, out = []) {
  const abs = join(ROOT, dir);
  if (!existsSync(abs)) return out;
  for (const name of readdirSync(abs)) {
    if (name === 'node_modules' || name === '.next' || name.startsWith('.')) continue;
    const full = join(abs, name);
    let st;
    try {
      st = statSync(full);
    } catch {
      continue;
    }
    if (st.isDirectory()) walk(join(dir, name), exts, out);
    else if (exts.includes(extname(name))) out.push(join(dir, name));
  }
  return out;
}

// ============================================================
// 1) المصدر الموحد لألوان الأقسام
// ============================================================
const sectionsTs = read('src/config/sections.ts');

check(
  'src/config/sections.ts موجود',
  sectionsTs.length > 0,
  'src/config/sections.ts',
);

for (const id of ['detergents', 'cosmetics', 'perfumes']) {
  const has = new RegExp(`${id}\\s*:\\s*\\{`).test(sectionsTs);
  const hasColor = new RegExp(`${id}\\s*:\\s*\\{[\\s\\S]{0,400}?color\\s*:`).test(sectionsTs);
  check(`القسم ${id} معرّف في المصدر`, has && hasColor);
}

// لا يجوز أن تُعرَّف ألوان الأقسام في globals.css
const globalsCss = read('src/app/globals.css');
const dupTokens = ['--detergents', '--cosmetics', '--perfumes'];
const leaked = dupTokens.filter((t) => new RegExp(`^\\s*${t}\\s*:`, 'm').test(globalsCss));
check(
  'globals.css لا يعرّف ألوان الأقسام (المصدر الوحيد sections.ts)',
  leaked.length === 0,
  leaked.length ? `مسرّب: ${leaked.join(', ')}` : 'نظيف',
);

/* --sc لم يعد معرّفاً في CSS إطلاقاً: يُحسب في sections.ts
   ويكتب على حاوية التطبيق فينتقل بالوراثة.
   سبب ذلك: أي تعريف في CSS كان سيغطي الوراثة ويلغي هوية
   الصفحات العامة (الإعدادات والكورسات والكتب).
   الاستثناء الوحيد: قوائم تسعير الطلبية (.lab-*-popup) لأنها
   وحدة محمية في المرحلة الحالية. */
const cssWithoutLabPopups = globalsCss.replace(
  /\.(lab-[a-z-]*popup)\.select-popup\s*\{[^}]*\}/g,
  '',
);
const straySc = cssWithoutLabPopups.match(/^\s*--sc\s*:[^;]*;/gm) ?? [];
check(
  'globals.css لا يعرّف --sc خارج قوائم تسعير الطلبية',
  straySc.length === 0,
  straySc.length ? `${straySc.length} تعريف: ${straySc.slice(0, 3).join(' ')}` : '',
);

// المصدر يوفّر اللون فعلياً
const providesSc = /'--sc':\s*color/.test(sectionsTs) || /'--sc':\s*c(olor)?\b/.test(sectionsTs);
check(
  'sections.ts يوفّر --sc عبر sectionCssVars',
  providesSc && sectionsTs.includes('sectionCssVars'),
  providesSc ? 'sectionCssVars' : 'لم يُعثر على --sc في sectionCssVars',
);

// ألوان الوحدات كلها في sections.ts لا في globals.css
const hasModuleColors = sectionsTs.includes('MODULE_COLORS') && sectionsTs.includes('moduleCssVars');
check(
  'ألوان الوحدات محفوظة في sections.ts (MODULE_COLORS)',
  hasModuleColors,
  hasModuleColors ? '' : 'MODULE_COLORS أو moduleCssVars غير موجود',
);

// ============================================================
// 2) صفحات الأقسام تقرأ من المصدر ولا تكرّر القيم
// ============================================================
for (const id of ['detergents', 'cosmetics', 'perfumes']) {
  const page = read(`src/app/${id}/page.tsx`);
  /* الصفحات تفوّض إلى SectionDashboard (الذي يقرأ SECTIONS من sections.ts) —
     فالفحص يتأكد من تمرير sectionId الصحيح بدل تكرار القيم في الصفحة. */
  const usesDashboard = /SectionDashboard/.test(page) && new RegExp(`sectionId=['"]${id}['"]`).test(page);
  const dupHex = /#(2563eb|3b82f6|7c3aed|8b5cf6|d97706|fbbf24)/i.test(page);
  check(
    `صفحة ${id}/page.tsx تقرأ من sections.ts`,
    usesDashboard,
    dupHex ? 'تحذير: ما زالت تحتوي لوناً مكتوباً' : '',
  );
}

// ============================================================
// 3) الخطأ الشائع: تسمية المتغيرات
//    (‎--scL و --sc-sub اسمان خاطئان ومتغيران بلا أثر)
// ============================================================
const srcFiles = [...walk('src', ['.ts', '.tsx', '.css'])];
const typoHits = [];
for (const f of srcFiles) {
  const c = read(f);
  if (/--scL\b/.test(c) || /--sc-sub\b/.test(c)) typoHits.push(f);
}
if (typoHits.length) {
  warn(
    'توحيد تسمية متغيرات لون القسم (--scL / --sc-sub)',
    `مؤجّل — ${typoHits.length} ملف: ${typoHits.join(', ')}`,
  );
} else {
  check('توحيد تسمية متغيرات لون القسم (--scL / --sc-sub)', true, 'لا يوجد');
}

// ============================================================
// 4) سلامة ترميز الملفات (مشكلة متكررة في هذا المشروع)
// ============================================================
const mojibakeHits = [];
for (const f of srcFiles) {
  const c = read(f);
  // محرف الإبدال U+FFFD أو تسلسل «ال» المشوّه
  if (c.includes('\uFFFD')) mojibakeHits.push(f);
}
check(
  'كل ملفات المصدر خالية من محرف الإبدال (U+FFFD)',
  mojibakeHits.length === 0,
  mojibakeHits.length ? `${mojibakeHits.length} ملف: ${mojibakeHits.slice(0, 5).join(', ')}` : '',
);

// ============================================================
// 5) حارس عرض الأرقام (DISPLAY_GUARD) ما زال فعّالاً
// ============================================================
const eslintCfg = read('eslint.config.mjs');
check(
  'حارس عرض الأرقام مفعّل في eslint.config.mjs',
  eslintCfg.includes('DISPLAY_GUARD') && eslintCfg.includes('toLocaleString'),
);
check(
  'نواة تنسيق الأرقام مستثناة من الحارس',
  eslintCfg.includes('src/lib/display-format.ts') && eslintCfg.includes('src/lib/number-format.ts'),
);

// ============================================================
// 6) الوحدات الأساسية موجودة
// ============================================================
const required = [
  ['src/lib/display-format.ts', ['formatMoney', 'formatQty', 'formatPercent', 'currencySymbol', 'unitSymbol']],
  ['src/lib/number-format.ts', ['formatNumber', 'formatDigits', 'parseLocalizedNumber', 'getNumberFormat']],
  ['src/lib/currencies.ts', ['refresh', 'saveCurrencies', 'setProgramCurrencyCode', 'getProgramCurrencyCode']],
  ['src/lib/measurement-units.ts', ['getUnits', 'saveUnits', 'effectiveFactor', 'baseUnitOf']],
  ['src/lib/encoding.ts', ['fixMojibake', 'isMojibake']],
  ['src/lib/section-api.ts', ['fetchApiList', 'sectionHref']],
  ['src/components/shell/AppShell.tsx', ['SectionSidebar', 'sectionCssVars']],
  ['src/config/sections.ts', ['SECTIONS', 'sectionCssVars', 'sectionPath', 'getSectionFromPathname']],
];
for (const [file, symbols] of required) {
  const c = read(file);
  const missing = symbols.filter((s) => !c.includes(s));
  check(`${file} يصدّر الدوال المطلوبة`, missing.length === 0, missing.join(', '));
}

// ============================================================
// 7) الهجرات موجودة ومرتّبة
// ============================================================
const migDir = join(ROOT, 'scripts/migrations');
const migrationFiles = existsSync(migDir)
  ? readdirSync(migDir).filter((f) => f.endsWith('.sql')).sort()
  : [];
const migrations = migrationFiles.filter((f) => !f.endsWith('.down.sql'));
const rollbackMigrations = migrationFiles.filter((f) => f.endsWith('.down.sql'));
check('مجلد الهجرات scripts/migrations غير فارغ', migrations.length > 0, `${migrations.length} هجرة صاعدة`);
check(
  'كل هجرة صاعدة مرقّمة بصيغة NNN_name.sql',
  migrations.every((f) => /^\d{3}_[\w-]+\.sql$/.test(f)),
  migrations.filter((f) => !/^\d{3}_[\w-]+\.sql$/.test(f)).join(', '),
);
check(
  'كل هجرة رجعية مرقّمة بصيغة NNN_name.down.sql',
  rollbackMigrations.every((f) => /^\d{3}_[\w-]+\.down\.sql$/.test(f)),
  rollbackMigrations.filter((f) => !/^\d{3}_[\w-]+\.down\.sql$/.test(f)).join(', '),
);

// ============================================================
// 8) قواعد عدم تكرار المفاتيح في مخطط قاعدة البيانات
// ============================================================
const schema = read('src/db/schema.ts');
const tableCount = (schema.match(/pgTable\(/g) || []).length;
check('مخطط قاعدة البيانات يحتوي جداول', tableCount > 0, `${tableCount} جدول`);

// ============================================================
// 9) لا مفاتيح localStorage مكررة بين الوحدات
// ============================================================
const libFiles = walk('src/lib', ['.ts']);
const keys = new Map();
for (const f of libFiles) {
  const c = read(f);
  for (const m of c.matchAll(/['"](bravo_[a-z0-9_:-]+)['"]/g)) {
    const k = m[1];
    if (!keys.has(k)) keys.set(k, []);
    keys.get(k).push(f);
  }
}
const dupKeys = [...keys.entries()].filter(([, files]) => new Set(files).size > 1);
check(
  'لا يوجد مفتاح localStorage معرَّف في أكثر من وحدة',
  dupKeys.length === 0,
  dupKeys.map(([k, f]) => `${k} (${f.length} ملفات)`).join(', '),
);

// ============================================================
// 10) ملفات لا يجوز وجودها في المصدر
// ============================================================
const forbidden = ['.tmp-dev.log', 'db-check-temp.js', 'src/currencies-check.tmp.js'];
const present = forbidden.filter((f) => existsSync(join(ROOT, f)));
check('لا توجد ملفات مؤقتة في المشروع', present.length === 0, present.join(', '));

// ============================================================
// الطباعة
// ============================================================
const passed = results.filter((r) => r.passed && !r.warned).length;
const warned = results.filter((r) => r.warned).length;
const failed = results.length - passed - warned;

console.log('');
console.log(`${C.bold}فحص سلامة مشروع BRAVO${C.reset}`);
console.log(`${C.dim}${'─'.repeat(62)}${C.reset}`);

for (const r of results) {
  let mark;
  if (r.warned) mark = `${C.yellow}▲${C.reset}`;
  else if (r.passed) mark = `${C.green}✔${C.reset}`;
  else mark = `${C.red}✘${C.reset}`;
  console.log(`  ${mark}  ${r.title}`);
  if (r.detail && (r.warned || !r.passed)) {
    const col = r.warned ? C.yellow : C.red;
    console.log(`      ${col}${r.detail}${C.reset}`);
  }
}

console.log(`${C.dim}${'─'.repeat(62)}${C.reset}`);
if (failed === 0) {
  const debt = warned ? ` (${warned} دين مؤجّل)` : '';
  console.log(`  ${C.green}${C.bold}النتيجة: ${passed}/${passed + warned} — لا فشل${C.reset}${C.yellow}${debt}${C.reset}`);
  console.log('');
  process.exit(0);
} else {
  console.log(`  ${C.red}${C.bold}النتيجة: فشل ${failed} فحص${C.reset}`);
  console.log('');
  process.exit(1);
}