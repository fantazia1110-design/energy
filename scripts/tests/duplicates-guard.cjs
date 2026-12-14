#!/usr/bin/env node
/**
 * سقاطة الازدواج العام — تحمي العائلات غير المسجّلة بعد.
 *
 * الفكرة: كل شكل مركّب متكرر يُكتشف من أسماء الأصناف الخاصة به (bespoke class
 * names) لا من أدوات TailwindGeneral. أدوات Tailwind (`bg-*`, `text-*`,
 * `grid-cols-*`, …) مشتركة بين مئات الملفات ولا تدل على استنساخ، لذلك تُستبعد.
 * كذلك تُستبعد مفردات التصميم العامة (`card`, `btn`, `input`, `modal-overlay`, …)
 * بتحديد أقصى تكرار لها عبر المشروع.
 *
 * وأصناف نظام التحكم `cc-*` المعرَّفة في الطبقة القانونية
 * `src/design/styles/13-control-system.css` ليست بصمات استنساخ: هي مكوّنات
 * تصميم مشتركة (بطاقة/صف/شريحة/ملاحظة) بيستخدمها كل لوحات مركز التحكم عن قصد.
 * بنستبعدها من البصمة بنفس منطق استبعاد `design/blocks` و`design/primitives`
 * — استبعاد طبقة تصميم، مش إخفاء ازدواج.
 *
 * - `--json`: اطبع المجموعات الحالية (لتوليد خط الأساس).
 * - الافتراضي: قارن بـ scripts/tests/duplicates-baseline.json وافشل فقط عند:
 *     (1) زوج جديد لم يكن موجودًا، أو (2) زوج نمت بصمته (ازداد تشابهه).
 *   اختفاء زوج أو انكماشه مسموح — السقاطة تقلّص فقط، ولا تُضاف مجموعات.
 *
 * قراءة فقط. يُشغّل عبر: npm run dupes:guard
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const BASELINE = path.join(ROOT, 'scripts', 'tests', 'duplicates-baseline.json');
const MIN_SHARED = 2;
const MAX_FREQ = 8; // فوق هذا = مفردة تصميم عامة (card/btn/input/...) لا بصمة عائلة

/* بادئات أدوات Tailwind — أي صنف يبدأ بإحداها ليس اسمًا خاصًا بالشكل. */
const UTILITY_PREFIXES = [
  'flex', 'grid', 'block', 'inline', 'hidden', 'absolute', 'relative', 'fixed',
  'sticky', 'static', 'inset', 'top-', 'right-', 'bottom-', 'left-', 'z-',
  'w-', 'h-', 'min-', 'max-', 'size-', 'p-', 'px-', 'py-', 'pt-', 'pb-', 'pl-',
  'pr-', 'm-', 'mx-', 'my-', 'mt-', 'mb-', 'ml-', 'mr-', 'space-', 'gap-',
  'text-', 'font-', 'leading-', 'tracking-', 'underline', 'uppercase',
  'lowercase', 'capitalize', 'italic', 'line-clamp-', 'whitespace-', 'break-',
  'truncate', 'antialiased', 'tabular-nums', 'bg-', 'from-', 'via-', 'to-',
  'gradient', 'border', 'rounded', 'ring-', 'outline-', 'divide-', 'shadow-',
  'opacity-', 'blur-', 'brightness-', 'filter', 'backdrop-', 'mix-',
  'grayscale', 'hover:', 'focus:', 'active:', 'disabled:', 'cursor-',
  'pointer-events-', 'select-', 'resize-', 'scroll-', 'touch-',
  'will-change-', 'transition-', 'duration-', 'ease-', 'delay-', 'animate-',
  'origin-', 'scale-', 'rotate-', 'translate-', 'transform-', 'items-',
  'justify-', 'self-', 'content-', 'place-', 'order-', 'col-', 'row-',
  'flex-', 'grow', 'shrink-', 'basis-', 'grid-cols-', 'grid-rows-',
  'col-span-', 'row-span-', 'container', 'sr-only', 'overflow-', 'aspect-',
  'float-', 'clear-', 'object-', 'align-', 'vertical-', 'list-', 'placeholder-',
  'caret-', 'accent-', 'appearance-', 'fill-', 'stroke-',
];

/**
 * الطبقة القانونية لنظام التحكم: أي صنف معرَّف هنا مكوّن تصميم مشترك،
 * فوجوده في ملفين معناه «اتنين استخدموا نفس المكوّن» لا «اتنسخا».
 */
const CONTROL_LAYER = path.join(ROOT, 'src', 'design', 'styles', '13-control-system.css');
const controlClasses = new Set();
if (fs.existsSync(CONTROL_LAYER)) {
  const css = fs.readFileSync(CONTROL_LAYER, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ');
  for (const m of css.matchAll(/\.([a-z][a-z0-9-]{2,})\b(?=[^;{}]*\{)/g)) controlClasses.add(m[1]);
}

function isBespoke(token) {
  // شريط المتغيّرات (hover:, md:, dark: …) لا يغيّر كون الصنف أداةً أم لا.
  const bare = token.replace(/^(?:[a-z]+(?:-[a-z]+)*):/g, '');
  if (UTILITY_PREFIXES.some((p) => bare.startsWith(p))) return false;
  if (controlClasses.has(bare)) return false;
  return true;
}

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(tsx|ts)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');

// الطبقة التصميمية محمية بـ blocks-guards أصلاً؛ لا تُكرَّر هنا.
const EXCLUDED = [path.join(SRC, 'design', 'blocks') + path.sep, path.join(SRC, 'design', 'primitives') + path.sep];
const files = walk(SRC).filter((f) => !EXCLUDED.some((x) => f.startsWith(x)));

const perFile = new Map();
const freq = new Map();
for (const file of files) {
  const src = fs.readFileSync(file, 'utf8');
  const tokens = new Set();
  const patterns = [
    /className\s*=\s*"([^"]*)"/g,
    /className\s*=\s*'([^']*)'/g,
    /className\s*=\s*`([^`]*)`/g,
  ];
  for (const re of patterns) {
    for (const m of src.matchAll(re)) {
      for (const raw of m[1].split(/[\s${}?:'"`<>]+/)) {
        const token = raw.trim();
        if (!/^[a-z][a-z0-9-]*$/.test(token) || token.length < 6) continue;
        if (!isBespoke(token)) continue;
        tokens.add(token);
      }
    }
  }
  const key = rel(file);
  perFile.set(key, [...tokens].sort());
  for (const t of tokens) freq.set(t, (freq.get(t) || 0) + 1);
}

// احتفظ بالرموز التي تخص عائلة (تظهر في ملفين+) وليست مفردة تصميم عامة.
const significant = new Set(
  [...freq.entries()].filter(([, n]) => n >= 2 && n <= MAX_FREQ).map(([t]) => t),
);
const sets = new Map();
for (const [key, tokens] of perFile) {
  const s = tokens.filter((t) => significant.has(t));
  if (s.length >= MIN_SHARED) sets.set(key, s);
}

/**每组: زوج ملفات => البصمة المشتركة. المفتاح مرتّب حتى لا يتأثر بترتيب المسح. */
const current = new Map();
const keys = [...sets.keys()];
for (let i = 0; i < keys.length; i++) {
  for (let j = i + 1; j < keys.length; j++) {
    const a = sets.get(keys[i]);
    const b = sets.get(keys[j]);
    const sb = new Set(b);
    const shared = a.filter((t) => sb.has(t)).sort();
    if (shared.length < MIN_SHARED) continue;
    const id = `${keys[i]}|${keys[j]}`;
    current.set(id, shared);
  }
}

if (process.argv.includes('--json')) {
  const out = [...current.entries()]
    .sort((p, q) => p[0].localeCompare(q[0]))
    .map(([id, shared]) => ({ id, files: id.split('|'), count: shared.length, shared }));
  console.log(JSON.stringify({ files: files.length, significantTokens: significant.size, groups: out.length, groupsList: out }, null, 1));
  process.exit(0);
}

if (process.argv.includes('--update')) {
  const groups = {};
  for (const [id, shared] of [...current.entries()].sort((p, q) => p[0].localeCompare(q[0]))) {
    groups[id] = { count: shared.length, shared };
  }
  fs.writeFileSync(BASELINE, `${JSON.stringify({
    version: 1,
    note: 'سقاطة الازدواج العام: تُجمَّد المجموعات الحالية فقط. لا تُضاف مجموعة جديدة، والاستثناء الذي انكمش يُحدَّث تلقائيًا عند الترحيل عبر --update.',
    groups,
  }, null, 2)}\n`);
  console.log(`[dupes-guard] كُتب خط الأساس: ${Object.keys(groups).length} مجموعة.`);
  process.exit(0);
}

const baseline = fs.existsSync(BASELINE)
  ? JSON.parse(fs.readFileSync(BASELINE, 'utf8'))
  : { version: 1, groups: {} };
const known = baseline.groups || {};
let newGroups = 0;
let grownGroups = 0;
let shrunkGroups = 0;
let removedGroups = 0;
const errors = [];

for (const [id, shared] of current) {
  const prev = known[id];
  if (!prev) {
    newGroups += 1;
    errors.push(`ازدواج جديد: ${id.split('|').join(' ↔ ')} — سجلّه في duplicates-baseline.json أو ركّب عبر BlockRenderer`);
  } else if (shared.length > prev.count) {
    grownGroups += 1;
    errors.push(`نمو ازدواج: ${id} من ${prev.count} إلى ${shared.length} أصناف مشتركة`);
  } else if (shared.length < prev.count) {
    shrunkGroups += 1;
  }
}
for (const id of Object.keys(known)) {
  if (!current.has(id)) removedGroups += 1;
}

console.log(
  `[dupes-guard] files=${files.length} significant=${significant.size} groups=${current.size} ` +
  `new=${newGroups} grown=${grownGroups} shrunk=${shrunkGroups} removed=${removedGroups}`,
);
if (errors.length) {
  for (const e of errors) console.error(`  ✖ ${e}`);
  console.error(`[dupes-guard] فشل: ${errors.length} مجموعة ازدواج جديدة/نامية.`);
  process.exit(1);
}
console.log('[dupes-guard] نجاح: لا ازدواج جديد خارج خط الأساس.');
