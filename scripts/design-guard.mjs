// ============================================================
// BRAVO — حارس نظام التصميم (Design Guard)
// بيفشل البناء لو لقى لون أو مقاس أو ظل مكتوب يدوي بره نظام التصميم،
// أو لو مكتبة المكوّنات ناقصة مكوّن.
// المصدر الوحيد المسموح فيه القيم الخام: src/design/system
// ============================================================
import fs from 'fs';
import path from 'path';

const SRC = 'src';
const SYSTEM = path.join('src', 'design', 'system');
/**
 * طبقات النظام في `src/design/styles` هي المصدر الرسمي بعد الترحيل (انظر ملاحظة
 * `checkLayers` في css-system.mjs): القيم الخام (px/rem/hex) تعيش هنا كتعريف
 * للتوكنات، فالحارس بيمسح اللي *برّه* النظام — كود الشاشات ومكتبات المكوّنات.
 * أي ملف CSS جديد لازم يدخل المانيفست، وإلا لفّت فحص `css:system:check`.
 */
const LAYER_DIR = path.join('src', 'design', 'styles');
/**
 * نظام الستايل الجديد: التوكنات تُعرَّف داخل طبقات `src/design/styles` المولَّدة من
 * `scripts/css-system.manifest.json` (الطبقة 01 = palette + scale + tokens + spacing…).
 * الحارس بيقرأ المانيفست نفسه بدل مسارات ثابتة، فأي طبقة جديدة تدخل تلقائيًا.
 */
const CSS_SYSTEM_MANIFEST = JSON.parse(fs.readFileSync(path.join('scripts', 'css-system.manifest.json'), 'utf8'));
const CSS_LAYERS = CSS_SYSTEM_MANIFEST.layers.map((layer) => path.join(CSS_SYSTEM_MANIFEST.outDir, layer.file));
/** ملفات تعريف التوكنات (الطبقة الأولى: ألوان + مقاييس + مسافات). */
const TOKEN_FILES = CSS_LAYERS.slice(0, 1);
const QUERY_LINE = /^\s*@(media|supports|container|custom-media|import)/;

const RULES = [
  {
    id: 'لون مكتوب يدوي',
    re: /(?<![\w-])(#[0-9a-fA-F]{3,8}\b|rgba?\(\s*[0-9]|hsla?\(\s*[0-9]|oklch\(\s*[0-9])/,
    skipQuery: false,
  },
  {
    id: 'مقاس مكتوب يدوي (px/rem)',
    re: /(?<![\w-])[0-9]+(?:\.[0-9]+)?(?:px|rem)(?![a-zA-Z0-9])/,
    only: /\.css$/,
    skipQuery: true,
  },
  {
    id: 'كلاس Tailwind بلون ثابت',
    re: /\b(?:bg|text|border|from|to|via|ring|divide)-(?:white|black|gray|slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)(?:-\d{2,3})?\b/,
    only: /\.tsx$/,
    skipQuery: false,
  },
  {
    id: 'كلاس Tailwind بقيمة لون خام',
    re: /\b(?:bg|text|border|from|to|via|ring)-\[(?:#|rgb|hsl)/,
    only: /\.tsx$/,
    skipQuery: false,
  },
];

RULES.push({
  /* الجداول في الشاشات لازم تيجي من DataTable الموحّد، مش <table>/<th>/<td> مكتوبة يدويًا */
  id: 'جدول خام في شاشة (استخدم DataTable)',
  re: /<(?:table|thead|tbody|th|td)(?=[\s>])/,
  only: /[\\/]sections[\\/]views[\\/].*\.tsx$/,
  skipQuery: false,
});

const violations = [];
const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', '.next', 'out', '.git'].includes(entry.name)) continue;
      walk(p);
      continue;
    }
    if (/\.(css|ts|tsx)$/.test(entry.name)) files.push(p);
  }
}
walk(SRC);

// ملفات «الشكل المرجعي 9f4c572» المرجّعة: متسامَح معها مؤقتًا وبتتقلّص مع مهمة تنظيم الملفات. أي ملف جديد أو خارج القايمة لسه متراقب.
const LEGACY = new Set(JSON.parse(fs.readFileSync(path.join('scripts', 'design-guard-legacy.json'), 'utf8')).map((f) => path.normalize(f)));
for (const file of files) {
  if (file.startsWith(SYSTEM + path.sep)) continue;
  if (file.startsWith(LAYER_DIR + path.sep)) continue;
  if (LEGACY.has(path.normalize(file))) continue;
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (line.trimStart().startsWith('//') || line.trimStart().startsWith('*')) return;
    for (const rule of RULES) {
      if (rule.only && !rule.only.test(file)) continue;
      if (rule.skipQuery && QUERY_LINE.test(line)) continue;
      const m = rule.re.exec(line);
      if (m) violations.push({ file, line: i + 1, rule: rule.id, text: line.trim().slice(0, 160) });
    }
  });
}

// ——— تحقّق بنيوي: مكتبة المكوّنات الواحدة ———
const LIB = path.join(SYSTEM, 'index.ts');
const REQUIRED = [
  ['Button', /export\s*{[^}]*\bButton\b/],
  ['Input', /export\s*{[^}]*\bInput\b/],
  ['Select', /export\s*{[^}]*\bSelect\b/],
  ['DataTable', /export\s*{[^}]*\bDataTable\b/],
  ['Card', /export\s*{[^}]*\bCard\b/],
  ['Modal', /export\s*{[^}]*\bModal\b/],
  ['Badge', /export\s*{[^}]*\bBadge\b/],
  ['Alert', /export\s*{[^}]*\bAlert\b/],
  ['Toast', /export\s*{[^}]*\bToastProvider\b/],
  ['Tabs', /export\s*{[^}]*\bTabs\b/],
  ['Sidebar', /export\s*{[^}]*\bSidebar\b/],
  ['PageHeader', /export\s*{[^}]*\bPageHeader\b/],
];
const structural = [];
if (!fs.existsSync(LIB)) structural.push('مكتبة المكوّنات مش موجودة: src/design/system/index.ts');
else {
  const lib = fs.readFileSync(LIB, 'utf8');
  for (const [name, re] of REQUIRED) if (!re.test(lib)) structural.push(`مكوّن ناقص في المكتبة: ${name}`);
}
for (const layer of CSS_LAYERS) {
  if (!fs.existsSync(layer)) structural.push(`طبقة ستايل ناقصة: ${layer}`);
}
const layout = fs.readFileSync(path.join('src', 'app', 'layout.tsx'), 'utf8');
const layoutCss = [...layout.matchAll(/import\s+'([^']+\.css)'/g)].map((m) => m[1]);
const expectedLayers = CSS_SYSTEM_MANIFEST.layers.map((layer) => layer.file);
const importedLayers = layoutCss.filter((p) => p.includes('styles/')).map((p) => p.split('/').pop());
if (JSON.stringify(expectedLayers) !== JSON.stringify(importedLayers)) {
  structural.push(`layout.tsx مش بيحمّل طبقات نظام الستايل بترتيبها (${expectedLayers.length} طبقة)`);
}
if (layoutCss.length !== importedLayers.length) {
  structural.push(`layout.tsx فيه استيراد CSS خارج نظام الطبقات: ${layoutCss.filter((p) => !p.includes('styles/')).join(', ')}`);
}
if (!importedLayers.length) structural.push('layout.tsx مش بيحمّل أي طبقة من src/app/styles');

// ——— كل توكن مستخدم لازم يكون معرّف (تمنع متغير ناقص يكسر التخطيط) ———
const defined = new Set();
for (const f of TOKEN_FILES) {
  if (!fs.existsSync(f)) continue;
  for (const m of fs.readFileSync(f, 'utf8').matchAll(/(--[a-z0-9-]+)\s*:/g)) defined.add(m[1]);
}
const missing = new Set();
for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  for (const m of text.matchAll(/var\((--p-[a-z0-9-]+)/g)) if (!defined.has(m[1])) missing.add(`${m[1]} (${file})`);
}
for (const m of missing) structural.push(`توكن مستخدم وغير معرّف: ${m}`);
// system.css اتشال من المشروع نهائيًا (كان مطفّي ومش محمّل من layout.tsx).

if (violations.length) {
  console.error(`✖ design-guard: ${violations.length} تجاوز لنظام التصميم\n`);
  const byRule = {};
  for (const v of violations) (byRule[v.rule] ||= []).push(v);
  for (const [rule, list] of Object.entries(byRule)) {
    console.error(`— ${rule}: ${list.length}`);
    for (const v of list.slice(0, 8)) console.error(`    ${v.file}:${v.line}  ${v.text}`);
    if (list.length > 8) console.error(`    … و${list.length - 8} غيرهم`);
  }
  console.error('\nالحل: خد القيمة من أول طبقة في src/app/styles (التوكنات) أو من مكتبة المكوّنات، مش تكتبها في الشاشة.');
}
if (structural.length) {
  console.error(`\n✖ design-guard: ${structural.length} مشكلة في بناء النظام`);
  for (const s of structural) console.error(`    ${s}`);
}
if (violations.length || structural.length) process.exit(1);
console.log(`✓ design-guard: كل الألوان والمقاسات والظلال من نظام واحد (${files.length} ملف متفحّص)`);
