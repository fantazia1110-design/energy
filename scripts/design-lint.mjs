#!/usr/bin/env node
/**
 * design-lint — يعدّ القيم الحرفية في CSS لكل فئة، ويفشل لو ظهرت قيمة جديدة
 * فوق خط الأساس المسجّل (scripts/design-lint.baseline.json) أو فوق سقف
 * الاستثناءات المبرَّرة (scripts/design-lint.allow.json).
 *
 * الاستخدام:
 *   node scripts/design-lint.mjs            # فحص (يفشل عند التجاوز)
 *   node scripts/design-lint.mjs --update   # تحديث خط الأساس بعد تقليل القيم
 *   node scripts/design-lint.mjs --json     # مخرجات JSON
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = process.cwd();
const BASELINE = 'scripts/design-lint.baseline.json';
const ALLOW = 'scripts/design-lint.allow.json';

// ملفات تعريف التوكنز نفسها: القيم الحرفية فيها هي المصدر، فتُستثنى.
// نظام الستايل v2: كل تعريفات التوكنات (لوحة --p-* والمقاييس والمسافات) بقت في
// الطبقة الأولى src/design/styles/01-tokens.css — عليها تُبنى بقية الطبقات الـ12.
const DEFINITION_FILES = new Set(['src/design/styles/01-tokens.css']);

const CATEGORIES = {
  'radius-percent': {
    desc: 'نصف قطر بالنسبة المئوية (الدوائر)',
    re: /border-radius\s*:\s*[^;{}]*?\d+%/g,
    fix: 'استخدم var(--radius-full)',
  },
  'radius-px': {
    desc: 'نصف قطر بقيمة px',
    re: /border-radius\s*:\s*[^;{}]*?\d+px/g,
    fix: 'استخدم var(--r-control)/var(--r-card)/var(--r-chip)',
  },
  'font-literal': {
    desc: 'حجم خط بقيمة حرفية (px/em/rem/clamp)',
    re: /font-size\s*:\s*(?!var\()[^;{}]*?(?:\d+px|\d*\.?\d+em\b|\d*\.?\d+rem\b|clamp\()/g,
    fix: 'استخدم توكنز --fs-*',
  },
  'safe-area': {
    desc: 'env(safe-area-*) خارج تعريف التوكن',
    re: /env\(\s*safe-area[^)]*\)/g,
    fix: 'استخدم var(--sat)/var(--sar)/var(--sab)/var(--sal)',
  },
  'color-white': {
    desc: 'أبيض حرفي (#fff/#ffffff/white)',
    re: /(?<![\w-])(?:#[fF]{3}\b|#[fF]{6}\b|white(?![\w-]))/g,
    fix: 'استخدم var(--ds-color-white)',
  },
  'color-transparent': {
    desc: 'transparent حرفي',
    re: /(?<![\w-])transparent(?![\w-])/g,
    fix: 'استخدم var(--ds-color-transparent)',
  },
  'shadow-literal': {
    desc: 'ظل بلون حرفي',
    re: /box-shadow\s*:\s*[^;{}]*(?:#[0-9a-fA-F]{3,8}\b|rgba?\(\s*\d)/g,
    fix: 'استخدم توكنز الظل --shadow-*/--ds-*',
  },
  'color-literal': {
    desc: 'لون حرفي آخر (rgba/rgb/hex)',
    re: /(?<![\w-])(?:rgba?\(\s*\d|#[0-9a-fA-F]{3,8}\b)/g,
    fix: 'استخدم توكنز الألوان',
  },
};

// فحص الأنماط المضمّنة style={{}} في TSX (px/rem/em/hex/rgba حرفية)
function tsxInlineCount() {
  const out = [];
  (function w(d) { for (const n of readdirSync(d)) { const p = join(d, n); const st = statSync(p); if (st.isDirectory()) w(p); else if (n.endsWith('.tsx')) out.push(p); } })(join(ROOT, 'src'));
  const lit = /(?<![\w-])(?:#[0-9a-fA-F]{3,8}\b|rgba?\(\s*\d|\d+(?:\.\d+)?(?:px|rem|em)\b)/g;
  const res = {};
  for (const f of out) {
    const t = readFileSync(f, 'utf8'); let n = 0;
    for (const m of t.matchAll(/style=\{\{([\s\S]*?)\}\}/g)) n += (m[1].match(lit) || []).length;
    if (n) res[relative(ROOT, f)] = n;
  }
  return res;
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (name.endsWith('.css')) out.push(p);
  }
  return out;
}

const files = walk(join(ROOT, 'src'))
  .map((p) => relative(ROOT, p))
  .filter((p) => !DEFINITION_FILES.has(p))
  .sort();

const allow = existsSync(join(ROOT, ALLOW)) ? JSON.parse(readFileSync(join(ROOT, ALLOW), 'utf8')) : {};
const counts = {};
const totals = {};
for (const cat of Object.keys(CATEGORIES)) totals[cat] = 0;

const stripComments = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@supports\s*\([^)]*\)/g, '');
// قيمة تستخدم توكن مع fallback حرفي: نستبدل fallback داخل var() قبل العد
const stripVarFallbacks = (t) => t.replace(/var\(\s*--[\w-]+\s*,[^()]*\)/g, 'var(--x)');

for (const f of files) {
  const text = stripComments(readFileSync(join(ROOT, f), 'utf8'));
  for (const [cat, def] of Object.entries(CATEGORIES)) {
    const src = cat === 'font-literal' ? stripVarFallbacks(text) : text;
    const n = (src.match(def.re) || []).length;
    if (!n) continue;
    counts[f] ??= {};
    counts[f][cat] = n;
    totals[cat] += n;
  }
}

const tsx = tsxInlineCount();
for (const [f, n] of Object.entries(tsx)) { counts[f] ??= {}; counts[f]['tsx-inline-style'] = n; }
totals['tsx-inline-style'] = Object.values(tsx).reduce((a, b) => a + b, 0);
CATEGORIES['tsx-inline-style'] = { desc: 'قيمة حرفية داخل style={{}} في TSX', fix: 'استخدم var(--sp-*)/--fs-*' };
const update = process.argv.includes('--update');
const jsonOut = process.argv.includes('--json');
const baseline = existsSync(join(ROOT, BASELINE)) ? JSON.parse(readFileSync(join(ROOT, BASELINE), 'utf8')) : { counts: {}, totals: {} };

// سقف مسموح لكل (ملف، فئة) = خط الأساس أو سقف الاستثناء المبرَّر، أيهما أعلى.
function cap(file, cat) {
  const a = allow[`${file}::${cat}`];
  const b = baseline.counts?.[file]?.[cat] ?? 0;
  return Math.max(b, a?.max ?? 0);
}

const violations = [];
for (const [f, cats] of Object.entries(counts)) {
  for (const [cat, n] of Object.entries(cats)) {
    const c = cap(f, cat);
    if (n > c) violations.push({ file: f, category: cat, count: n, cap: c, over: n - c });
  }
}
// انخفاض = تحسّن؛ لا يُعدّ مخالفة لكن يُنبَّه لتحديث خط الأساس.
const improvements = [];
for (const [f, cats] of Object.entries(baseline.counts || {})) {
  for (const [cat, n] of Object.entries(cats)) {
    const now = counts[f]?.[cat] ?? 0;
    if (now < n) improvements.push({ file: f, category: cat, was: n, now });
  }
}

if (update) {
  writeFileSync(join(ROOT, BASELINE), JSON.stringify({ generatedAt: new Date().toISOString(), totals, counts }, null, 2) + '\n');
  if (!jsonOut) console.log('تم تحديث خط الأساس:', BASELINE);
}

if (jsonOut) {
  console.log(JSON.stringify({ totals, violations, improvements, files: files.length }, null, 2));
} else {
  console.log('\nفئات القيم الحرفية (بدون ملفات تعريف التوكنز):\n');
  for (const [cat, def] of Object.entries(CATEGORIES)) {
    const allowed = Object.entries(allow).filter(([k]) => k.endsWith(`::${cat}`)).reduce((s, [, v]) => s + (v.max || 0), 0);
    console.log(`  ${String(totals[cat]).padStart(5)}  ${cat.padEnd(18)} ${def.desc}  [استثناءات مبرَّرة: ${allowed}]`);
  }
  console.log(`\nملفات مفحوصة: ${files.length}`);
  if (violations.length) {
    console.log(`\n✗ مخالفات (${violations.length}) — قيم حرفية جديدة فوق السقف:`);
    for (const v of violations.slice(0, 40)) console.log(`   ${v.file}  ${v.category}: ${v.count} (السقف ${v.cap}, +${v.over})`);
  } else {
    console.log('\n✓ لا قيم حرفية جديدة فوق السقف.');
  }
  if (improvements.length) console.log(`\n↓ تحسّن في ${improvements.length} موضع — شغّل --update لتثبيت خط الأساس الأقل.`);
}
process.exit(update ? 0 : violations.length ? 1 : 0);
