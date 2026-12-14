#!/usr/bin/env node
/**
 * ============================================================
 * BRAVO — دمج تعريفات ‎:root‎ المتعارضة (Cascade-safe Root Merge)
 * ------------------------------------------------------------
 * المشكلة: ملفات CSS (102 ملفًا) تُعرّف نفس المتغيّر العالمي أكثر من
 * مرة بقيم مختلفة داخل `:root` / `html`. القيمة الفعّالة هي آخر تعريف
 * يفوز حسب ترتيب الاستيراد في `src/app/layout.tsx` (+ الأهمية + الخصوصية)،
 * لكن التعريفات الخاسرة تظل في الملفات فتُضلّل أي تعديل لاحق وتخلق
 * «حروب أولويات» تُحلّ بـ !important و :not(#_) .
 *
 * ما يفعله: يحسب الفائز الحقيقي لكل متغيّر (‎!important‎ → ‎:root‎ أم
 * ‎html‎ → ترتيب الاستيراد → ترتيب الموضع) ثم يحذف التعريفات الخاسرة
 * فقط. حذف تعريف خاسر **لا يغيّر القيمة المحسوبة إطلاقًا**، ويُتحقّق من
 * ذلك آليًا بعد التنفيذ بمقارنة القيمة الفعّالة قبل/بعد.
 *
 * لا يلمس:
 *   · تعريفات داخل @media / @supports / @layer / @container (شرطية)
 *   · تعريفات على سلوك غير `:root` أو `html` بالضبط (سياقية بطبيعتها)
 *   · تعريفًا في ملف عالمي إذا كان الفائز في ملف يُحمَّل داخل مكوّن فقط
 *   · أي ملف JS/TS أو قاعدة بيانات
 *
 * الأوضاع:
 *   (بدون علم)   تقرير فقط
 *   --apply      ينفّذ الحذف ويتحقّق من تطابق القيم الفعّالة
 *   --json       مخرج آلي
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { rootDefs } from './lib/css-parse.mjs';

const root = process.cwd();
const srcDir = path.join(root, 'src');
const layoutPath = path.join(root, 'src', 'app', 'layout.tsx');
const args = new Set(process.argv.slice(2));
const APPLY = args.has('--apply');
const JSON_OUT = args.has('--json');

const rel = (p) => path.relative(root, p).replaceAll('\\', '/');

/* ── 1) ترتيب الاستيراد = ترتيب الشلال الحقيقي ── */
function loadOrder() {
  const order = new Map();
  if (!existsSync(layoutPath)) return order;
  const text = readFileSync(layoutPath, 'utf8');
  let i = 0;
  for (const m of text.matchAll(/import\s+'([^']+\.css)'/g)) {
    const abs = path.resolve(path.dirname(layoutPath), m[1]);
    if (!order.has(abs)) order.set(abs, i++);
  }
  return order;
}
const order = loadOrder();

/* ── 2) الملفات المُحمَّلة عالميًا (layout + سلاسل @import) ── */
function reachableFromLayout() {
  const set = new Set();
  if (!existsSync(layoutPath)) return set;
  const stack = [];
  for (const m of readFileSync(layoutPath, 'utf8').matchAll(/import\s+'([^']+\.css)'/g)) {
    stack.push(path.resolve(path.dirname(layoutPath), m[1]));
  }
  while (stack.length) {
    const file = stack.pop();
    if (set.has(file) || !existsSync(file)) continue;
    set.add(file);
    for (const m of readFileSync(file, 'utf8').matchAll(/@import\s+(?:url\(\s*)?['"]?([^'")\s]+)['"]?\s*\)?\s*;?/g)) {
      if (/^(https?:|data:|\/\/)/.test(m[1])) continue;
      stack.push(path.resolve(path.dirname(file), m[1]));
    }
  }
  return set;
}
const reachable = reachableFromLayout();

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (['node_modules', '.next', 'out', 'dist'].includes(name)) continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (name.endsWith('.css')) out.push(full);
  }
  return out;
}

/* ── 3) جمع التعريفات العالمية ── */
const cssFiles = walk(srcDir).sort();
const byVar = new Map();
let fallbackOrder = order.size;
for (const abs of cssFiles) {
  const src = readFileSync(abs, 'utf8');
  const fileOrder = order.has(abs) ? order.get(abs) : fallbackOrder++;
  for (const def of rootDefs(src)) {
    def.file = rel(abs);
    def.abs = abs;
    def.order = fileOrder;
    if (!def.selector) def.selector = ':root';
    if (!byVar.has(def.name)) byVar.set(def.name, []);
    byVar.get(def.name).push(def);
  }
}

/* ── 4) الفائز: أهم → :root(2) قبل html(1) → ترتيب الاستيراد → الموضع ── */
const rank = (d) => [d.important ? 1 : 0, /^:root$/i.test(d.selector) ? 2 : 1, d.order, d.start];
function better(a, b) {
  const ra = rank(a);
  const rb = rank(b);
  for (let k = 0; k < ra.length; k++) if (ra[k] !== rb[k]) return ra[k] > rb[k];
  return false;
}

const plan = [];
const skippedUnsafe = [];
for (const [name, defs] of byVar) {
  if (defs.length < 2) continue;
  const uniqueValues = new Set(defs.map((d) => d.normalized));
  let winner = defs[0];
  for (const d of defs) if (better(d, winner)) winner = d;
  const losers = defs.filter((d) => d !== winner);
  // أمان: حذف تعريف عالمي بينما الفائز يُحمَّل داخل مكوّن فقط = خطر حقيقي
  const winnerGlobal = reachable.size === 0 || reachable.has(winner.abs);
  const anyLoserGlobal = losers.some((l) => reachable.has(l.abs));
  if (!winnerGlobal && anyLoserGlobal) {
    skippedUnsafe.push(name);
    continue;
  }
  plan.push({ var: name, winner, losers, values: uniqueValues.size });
}
plan.sort((a, b) => b.values - a.values || b.losers.length - a.losers.length);

const realConflicts = plan.filter((p) => p.values > 1).length;
const identical = plan.length - realConflicts;
const totalLosers = plan.reduce((n, p) => n + p.losers.length, 0);
const rootDefCount = [...byVar.values()].reduce((n, d) => n + d.length, 0);

if (JSON_OUT && !APPLY) {
  console.log(
    JSON.stringify(
      {
        vars: plan.length,
        realConflicts,
        identicalDuplicates: identical,
        declarationsToRemove: totalLosers,
        skipped: skippedUnsafe,
        plan: plan.map((p) => ({
          var: p.var,
          values: p.values,
          winner: { file: p.winner.file, line: p.winner.line, value: p.winner.value, important: p.winner.important },
          removed: p.losers.map((l) => ({ file: l.file, line: l.line, value: l.value })),
        })),
      },
      null,
      2,
    ),
  );
  process.exit(0);
}

if (!APPLY) {
  console.log(
    `css-root-merge: ${rootDefCount} تعريفًا عالميًا (‎:root/html‎) لـ ${byVar.size} متغيّرًا · ` +
      `${realConflicts} متعارضًا فعليًا · ${identical} تكرارًا متطابقًا · ${totalLosers} تعريفًا خاسرًا`,
  );
  for (const p of plan.slice(0, 12)) {
    console.log(`  · ${p.var} (${p.values} قيم) → يُبقى ${p.winner.file}:${p.winner.line}`);
  }
  if (skippedUnsafe.length) console.log(`  · تُخطّي للأمان (${skippedUnsafe.length}): ${skippedUnsafe.slice(0, 6).join(', ')}`);
  console.log('تقرير فقط — استخدم --apply للتنفيذ.');
  process.exit(0);
}

/* ── 5) التنفيذ: حذف التعريفات الخاسرة من آخر الملف إلى أوّله ── */
const byFile = new Map();
for (const p of plan) {
  for (const l of p.losers) {
    if (!byFile.has(l.abs)) byFile.set(l.abs, []);
    byFile.get(l.abs).push(l);
  }
}

let removed = 0;
for (const [abs, list] of byFile) {
  let src = readFileSync(abs, 'utf8');
  list.sort((a, b) => b.start - a.start);
  for (const l of list) {
    const lineStart = src.lastIndexOf('\n', l.start - 1) + 1;
    const nl = src.indexOf('\n', l.end);
    const lineEnd = nl < 0 ? src.length : nl;
    if (src.slice(lineStart, l.start).trim() === '' && src.slice(l.end, lineEnd).trim() === '') {
      src = src.slice(0, lineStart) + src.slice(nl < 0 ? src.length : nl + 1);
    } else {
      let end = l.end;
      while (end < src.length && (src[end] === ' ' || src[end] === '\t')) end++;
      src = src.slice(0, l.start) + src.slice(end);
    }
    removed++;
  }
  writeFileSync(abs, src);
}

/* ── 6) التحقّق: القيمة الفعّالة لكل متغيّر يجب أن تبقى كما هي ── */
function effectiveMap() {
  const map = new Map();
  let idx = order.size;
  for (const abs of walk(srcDir).sort()) {
    const src = readFileSync(abs, 'utf8');
    const fileOrder = order.has(abs) ? order.get(abs) : idx++;
    for (const def of rootDefs(src)) {
      def.order = fileOrder;
      if (!def.selector) def.selector = ':root';
      const cur = map.get(def.name);
      if (!cur || better(def, cur)) map.set(def.name, def);
    }
  }
  return new Map([...map].map(([k, v]) => [k, `${v.value}${v.important ? '!' : ''}`]));
}

const expected = new Map(plan.map((p) => [p.var, `${p.winner.value}${p.winner.important ? '!' : ''}`]));
const after = effectiveMap();
const drift = [];
for (const [name, value] of expected) {
  if (after.get(name) !== value) drift.push({ name, expected: value, actual: after.get(name) });
}

const broken = [];
for (const abs of walk(srcDir)) {
  const src = readFileSync(abs, 'utf8');
  const open = (src.match(/\{/g) || []).length;
  const close = (src.match(/\}/g) || []).length;
  if (open !== close) broken.push({ file: rel(abs), open, close });
}

console.log(`css-root-merge: حُذف ${removed} تعريفًا خاسرًا لـ ${plan.length} متغيّرًا (${realConflicts} تعارضًا فعليًا).`);
console.log(`  · القيم الفعّالة متطابقة: ${drift.length === 0 ? 'نعم ✓' : 'لا ✗'}`);
console.log(`  · أقواس متوازنة في كل الملفات: ${broken.length === 0 ? 'نعم ✓' : 'لا ✗'}`);
if (skippedUnsafe.length) console.log(`  · تُخطّي للأمان: ${skippedUnsafe.length}`);
for (const d of drift.slice(0, 10)) console.log(`    ! ${d.name}: كان ${d.expected} → أصبح ${d.actual}`);
for (const b of broken) console.log(`    ! ${b.file}: ${b.open} '{' / ${b.close} '}'`);
process.exit(drift.length === 0 && broken.length === 0 ? 0 : 1);
