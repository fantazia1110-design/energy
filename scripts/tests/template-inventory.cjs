#!/usr/bin/env node
/**
 * جرد القوالب الشامل — المرحلة 1 من نظام «كل شيء قالب».
 *
 * يصنّف كل شكل مرئي في المشروع إلى ثلاثة مستويات:
 *   L0 primitives  — الذرّات (زر/كارت/حقل/شارة/جدول/نافذة/حالة فارغة).
 *   L1 blocks      — الكتل المركّبة المسجّلة في registry.ts وتُركَّب عبر BlockRenderer.
 *   L2 page templates — قوالب الصفحات الكاملة (قائمة/فورم/تفاصيل/لوحة).
 *
 * ويحسب كذلك «الـmarkup الخام» (button/table/input/select/textarea/img) خارج
 * طبقة التصميم — هو هدف المرحلة 2: كل elemento يُستبدل بـprimitive، فينعدم.
 *
 * الأوضاع:
 *   --json     اطبع الجرد كاملًا (لتوليد التوثيق).
 *   --update   اكتب خط الأساس: scripts/tests/templates-baseline.json.
 *   الافتراضي  قارن بالخط الأساس وافشل عند أي markup خام جديد أو نائم.
 *
 * قراءة فقط حيال كود التطبيق. يُشغّل عبر: npm run templates:inventory
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const DESIGN = path.join(SRC, 'design');
const PRIMITIVES = path.join(DESIGN, 'primitives');
const BLOCKS = path.join(DESIGN, 'blocks');
const TEMPLATES = path.join(SRC, 'components', 'templates');
const BASELINE = path.join(ROOT, 'scripts', 'tests', 'templates-baseline.json');
const RAW_TAGS = ['button', 'table', 'input', 'select', 'textarea', 'img'];

/**
 * أسطح implementation مشروعة: الوسم الخام هو المكوّن الذي تُطبّقه هذه الملفات،
 * لا markup مكتوب يدويًا في شاشة. تُستبعد من فحص الـmarkup الخام فقط (لا من الجرد).
 * أي ملف آخر يُضاف هنا يحتاج مبررًا في BRAVO-TEMPLATE-INVENTORY.md.
 */
const RAW_IMPL_EXEMPT = new Set([
  // الجدول المحمي — المصدر الوحيد، ومعلن كسطح تصميم رسمي في design/primitives/Table.tsx.
  'src/components/ui/DataTable.tsx',
  // الـtextarea نفسها هي التحكّم (الـauto-grow يقرأ scrollHeight ويضبط style.height).
  'src/components/ui/AutoGrowTextarea.tsx',
  // نصوص HTML للتصدير (PDF) — ليست JSX ولا تُركّب عبر React.
  'src/lib/pricing-deck.ts',
]);

const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');

function walk(dir, exts = ['.tsx', '.ts']) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, exts));
    else if (exts.some((e) => entry.name.endsWith(e))) out.push(full);
  }
  return out;
}

function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

const read = (p) => fs.readFileSync(p, 'utf8');
const allTsx = walk(SRC);
const outsideDesign = allTsx.filter((f) => !f.startsWith(PRIMITIVES + path.sep) && !f.startsWith(BLOCKS + path.sep));

/* ---------- L0: primitives ---------- */
const primitiveFiles = walk(PRIMITIVES);
const primitiveNames = new Set();
for (const file of primitiveFiles) {
  const src = read(file);
  for (const m of src.matchAll(/export\s+(?:default\s+)?(?:function|const|class)\s+([A-Z]\w+)/g)) {
    primitiveNames.add(m[1]);
  }
  for (const m of src.matchAll(/export\s*\{([^}]*)\}/g)) {
    for (const raw of m[1].split(',')) {
      const name = raw.trim().split(/\s+as\s+/).pop().trim();
      if (/^[A-Z]\w+$/.test(name)) primitiveNames.add(name);
    }
  }
}
primitiveNames.delete('default');

function usageCount(name, files) {
  const re = new RegExp(`<${name}(?:\\s|/|>)`, 'g');
  let usages = 0;
  let filesUsed = 0;
  for (const file of files) {
    const n = (stripComments(read(file)).match(re) || []).length;
    if (n) {
      usages += n;
      filesUsed += 1;
    }
  }
  return { usages, files: filesUsed };
}

const primitives = [...primitiveNames]
  .map((name) => ({ name, ...usageCount(name, outsideDesign) }))
  .filter((x) => x.usages > 0)
  .sort((a, b) => b.usages - a.usages);

/* ---------- L1: registered blocks ---------- */
const registrySource = fs.existsSync(path.join(BLOCKS, 'registry.ts'))
  ? read(path.join(BLOCKS, 'registry.ts'))
  : '';
const blockIds = [...registrySource.matchAll(/^\s{2}'([a-z0-9-]+)':\s*\{/gm)].map((m) => m[1]);
const blocks = blockIds.map((id) => {
  const re = new RegExp(`id=["']${id}["']`, 'g');
  let usages = 0;
  const where = [];
  for (const file of outsideDesign) {
    const src = stripComments(read(file));
    const n = (src.match(re) || []).length;
    if (n) {
      usages += n;
      where.push(rel(file));
    }
  }
  return { id, usages, where };
}).sort((a, b) => b.usages - a.usages);

/* ---------- L2: page templates ---------- */
const templateNames = new Set();
for (const file of walk(TEMPLATES)) {
  const src = read(file);
  for (const m of src.matchAll(/export\s+(?:default\s+)?(?:function|const|class)\s+([A-Z]\w+)/g)) {
    templateNames.add(m[1]);
  }
}
const templatesOutside = allTsx.filter((f) => !f.startsWith(TEMPLATES + path.sep));
const pageTemplates = [...templateNames]
  .map((name) => ({ name, ...usageCount(name, templatesOutside) }))
  .filter((x) => x.usages > 0)
  .sort((a, b) => b.usages - a.usages);

/* ---------- markup خام خارج طبقة التصميم ---------- */
const rawScanFiles = allTsx.filter(
  (f) => !f.startsWith(DESIGN + path.sep) && !RAW_IMPL_EXEMPT.has(rel(f)),
);
const rawMarkup = {};
let rawTotal = 0;
for (const file of rawScanFiles) {
  const src = stripComments(read(file));
  const counts = {};
  let sum = 0;
  for (const tag of RAW_TAGS) {
    const n = (src.match(new RegExp(`<${tag}(?:\\s|/|>)`, 'g')) || []).length;
    if (n) {
      counts[tag] = n;
      sum += n;
    }
  }
  if (sum) {
    rawMarkup[rel(file)] = counts;
    rawTotal += sum;
  }
}

const report = {
  version: 1,
  summary: {
    files: allTsx.length,
    primitives: primitives.length,
    primitiveUsages: primitives.reduce((a, x) => a + x.usages, 0),
    blocks: blocks.length,
    blockUsages: blocks.reduce((a, x) => a + x.usages, 0),
    pageTemplates: pageTemplates.length,
    templateUsages: pageTemplates.reduce((a, x) => a + x.usages, 0),
    filesWithRawMarkup: Object.keys(rawMarkup).length,
    rawTags: rawTotal,
  },
  primitives,
  blocks,
  pageTemplates,
  rawMarkup,
};

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(report, null, 1));
  process.exit(0);
}

if (process.argv.includes('--update')) {
  fs.writeFileSync(BASELINE, `${JSON.stringify({
    version: 1,
    note: 'جرد القوالب: يُجمَّد markup الخام الحالي فقط. الانكماش مسموح، وأي markup جديد يفشل.',
    summary: report.summary,
    rawMarkup,
  }, null, 2)}\n`);
  console.log(`[templates] كُتب خط الأساس: ${Object.keys(rawMarkup).length} ملفًا فيه markup خام (${rawTotal} وسم).`);
  process.exit(0);
}

const baseline = fs.existsSync(BASELINE) ? JSON.parse(read(BASELINE)) : { rawMarkup: {} };
const known = baseline.rawMarkup || {};
const errors = [];
let shrunk = 0;
let removed = 0;
for (const [file, counts] of Object.entries(rawMarkup)) {
  if (!known[file]) {
    errors.push(`markup خام جديد في ${file}: ${JSON.stringify(counts)}`);
    continue;
  }
  for (const [tag, n] of Object.entries(counts)) {
    const prev = known[file][tag] || 0;
    if (n > prev) errors.push(`نمو markup خام في ${file}: <${tag}> من ${prev} إلى ${n}`);
    else if (n < prev) shrunk += 1;
  }
}
for (const file of Object.keys(known)) if (!rawMarkup[file]) removed += 1;

console.log(
  `[templates] files=${report.summary.files} primitives=${primitives.length}(${report.summary.primitiveUsages}) ` +
  `blocks=${blocks.length}(${report.summary.blockUsages}) pageTemplates=${pageTemplates.length}(${report.summary.templateUsages}) ` +
  `rawMarkup=${Object.keys(rawMarkup).length}files/${rawTotal}tags shrunk=${shrunk} removed=${removed}`,
);
if (errors.length) {
  for (const e of errors) console.error(`  ✖ ${e}`);
  console.error(`[templates] فشل: ${errors.length} زيادة في markup الخام.`);
  process.exit(1);
}
console.log('[templates] نجاح: لا markup خام جديد خارج خط الأساس.');
