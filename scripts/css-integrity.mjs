#!/usr/bin/env node
/**
 * ============================================================
 * BRAVO — حارس سلامة طبقة CSS (CSS Integrity Guard)
 * ------------------------------------------------------------
 * المشكلة التي يحلها: تراكم 102 ملف CSS جعل نفس المتغيّر يُعرَّف
 * بقيمتين مختلفتين (243 حالة)، وبعض المتغيّرات تُستخدم بلا تعريف
 * فتظهر قيم فارغة. هذا الحارس يمنع **زيادة** أي منها.
 *
 * يقيس أربعة أشياء:
 *   1) متغيّرات مستخدمة بلا تعريف وبلا fallback  (خطأ حقيقي — يجب أن يبقى صفرًا)
 *   2) متغيّرات لها تعريفات متعارضة               (ديْن — يُسمح بالموجود فقط)
 *   3) سلوك (selectors) مكرّرة بين ملفات           (ديْن — يُسمح بالموجود فقط)
 *   4) ميزانية !important لكل ملف                  (ديْن — لا تزيد)
 *
 * الأوضاع:
 *   (بدون علم)  تقرير غير حاجز
 *   --ratchet   يفشل عند أي زيادة على الـ baseline
 *   --update    يعيد كتابة الـ baseline (بعد إصلاح فعلي)
 *   --json      مخرج آلي
 *
 * لا يعدّل أي ملف CSS. لا يلمس قاعدة البيانات.
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseCss, rootDefs } from './lib/css-parse.mjs';

const root = process.cwd();
const srcDir = path.join(root, 'src');
const baselinePath = path.join(root, 'scripts', 'css-integrity-baseline.json');
const args = new Set(process.argv.slice(2));
const MODE = args.has('--update') ? 'update' : args.has('--ratchet') ? 'ratchet' : args.has('--json') ? 'json' : 'report';

const CSS_EXT = /\.css$/;
const CODE_EXT = /\.(tsx?|mjs|js)$/;
/** متغيّرات تُحقن وقت التشغيل (أسماء ديناميكية أو تُمرَّر من JSX). */
const RUNTIME_HINT = /-dyn-\d+$|^--(mx|my)$|^--(i|index)$/;

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (['node_modules', '.next', 'out', 'dist'].includes(name)) continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

/** إزالة التعليقات حتى لا نحسب `var(--x)` المكتوب داخل شرح. */
function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '');
}

const files = walk(srcDir);
const cssFiles = files.filter((f) => CSS_EXT.test(f)).sort();
const codeFiles = files.filter((f) => CODE_EXT.test(f));

/* ── 1) جمع التعريفات ── */
const defined = new Map(); // var -> Map(value -> files[])
const used = new Map(); // var -> { files:Set, noFallback:number }
const importantByFile = new Map();

for (const file of cssFiles) {
  const raw = readFileSync(file, 'utf8');
  const text = stripComments(raw);
  const rel = path.relative(root, file).replaceAll('\\', '/');

  const imp = (text.match(/!important/g) || []).length;
  if (imp) importantByFile.set(rel, imp);

  for (const m of text.matchAll(/(--[a-zA-Z0-9_-]+)\s*:\s*([^;{}]+)/g)) {
    const name = m[1];
    const value = m[2].replace(/\s+/g, '').trim();
    if (!defined.has(name)) defined.set(name, new Map());
    const byValue = defined.get(name);
    if (!byValue.has(value)) byValue.set(value, []);
    byValue.get(value).push(rel);
  }

  for (const m of text.matchAll(/var\(\s*(--[a-zA-Z0-9_-]+)\s*(,)?/g)) {
    const name = m[1];
    if (!used.has(name)) used.set(name, { files: new Set(), noFallback: 0, withFallback: 0 });
    const entry = used.get(name);
    entry.files.add(rel);
    if (m[2]) entry.withFallback++;
    else entry.noFallback++;
  }
}

/* ── 2) المتغيّرات المزوّدة وقت التشغيل من JS/JSX ── */
const runtimeVars = new Set();
for (const file of codeFiles) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/--[a-zA-Z0-9_-]+/g)) {
    const name = m[0];
    // نتجاهل الأسماء المبنية ديناميكيًا داخل قوالب نصية (`--${x}-dyn-3`)
    if (RUNTIME_HINT.test(name) || /-dyn-\d+$/.test(name)) runtimeVars.add(name);
    else runtimeVars.add(name);
  }
}

/* ── 3) التحليل ── */
const brokenVars = [];
for (const [name, entry] of used) {
  if (defined.has(name)) continue;
  if (runtimeVars.has(name)) continue;
  if (RUNTIME_HINT.test(name)) continue;
  if (entry.noFallback === 0) continue; // كل استخداماته لها fallback
  brokenVars.push({ var: name, refs: entry.noFallback, files: [...entry.files].slice(0, 3) });
}
brokenVars.sort((a, b) => b.refs - a.refs);

/* التعارض الحقيقي = نفس المتغيّر العالمي (‎:root‎ أو ‎html‎ **بالضبط**، خارج
   أي @media/@supports/@layer) معرَّف بقيمتين مختلفتين. أي سلوك أطول مثل
   `html body .btn` هو قاعدة سياقية عالية الخصوصية وليست تعريفًا عالميًا. */
const globalDefs = new Map(); // var -> Map(value -> Set(file))
for (const file of cssFiles) {
  const rel = path.relative(root, file).replaceAll('\\', '/');
  const text = stripComments(readFileSync(file, 'utf8'));
  for (const def of rootDefs(text)) {
    if (!globalDefs.has(def.name)) globalDefs.set(def.name, new Map());
    const byValue = globalDefs.get(def.name);
    if (!byValue.has(def.normalized)) byValue.set(def.normalized, new Set());
    byValue.get(def.normalized).add(rel);
  }
}

const conflicts = [];
for (const [name, byValue] of globalDefs) {
  if (byValue.size < 2) continue;
  conflicts.push({
    var: name,
    values: byValue.size,
    files: [...new Set([...byValue.values()].flat())].slice(0, 6),
    valuesList: [...byValue.keys()].slice(0, 4),
  });
}
conflicts.sort((a, b) => b.values - a.values);

/* selectors مكرّرة بين ملفات — بالمحلّل نفسه (سياق @media يُحسب جزءًا من المفتاح) */
const selectorFiles = new Map();
for (const file of cssFiles) {
  const rel = path.relative(root, file).replaceAll('\\', '/');
  const text = stripComments(readFileSync(file, 'utf8'));
  for (const rule of parseCss(text)) {
    const key = rule.ctx ? `@${rule.ctx} >> ${rule.selector}` : rule.selector;
    if (!key || key.length > 160) continue;
    if (!selectorFiles.has(key)) selectorFiles.set(key, new Set());
    selectorFiles.get(key).add(rel);
  }
}
const duplicateSelectors = [...selectorFiles.entries()]
  .filter(([, set]) => set.size > 1)
  .map(([selector, set]) => ({ selector, files: set.size }));

const importantTotal = [...importantByFile.values()].reduce((a, b) => a + b, 0);

/* ديْن حقيقي آخر: اختراقات الخصوصية `:not(#_)` المستخدمة لتغلّب قاعدة على أخرى.
   ليست خطأ بحد ذاتها لكنها العلامة الأكيدة على حرب أولويات — تُقاس ولا تزيد. */
const specificityByFile = new Map();
for (const file of cssFiles) {
  const rel = path.relative(root, file).replaceAll('\\', '/');
  const text = stripComments(readFileSync(file, 'utf8'));
  const n = (text.match(/:not\(#_{1,}\)/g) || []).length;
  if (n) specificityByFile.set(rel, n);
}
const specificityTotal = [...specificityByFile.values()].reduce((a, b) => a + b, 0);

const report = {
  generatedAt: new Date().toISOString(),
  files: cssFiles.length,
  brokenVars,
  brokenCount: brokenVars.length,
  conflicts,
  conflictCount: conflicts.length,
  duplicateSelectors,
  duplicateCount: duplicateSelectors.length,
  importantTotal,
  importantByFile: Object.fromEntries([...importantByFile.entries()].sort((a, b) => b[1] - a[1])),
  specificityTotal,
  specificityByFile: Object.fromEntries([...specificityByFile.entries()].sort((a, b) => b[1] - a[1])),
};

if (MODE === 'json') {
  process.stdout.write(JSON.stringify(report, null, 1));
  process.exit(0);
}

if (MODE === 'update') {
  const baseline = {
    generatedAt: report.generatedAt,
    brokenVars: brokenVars.map((b) => b.var),
    conflicts: conflicts.map((c) => c.var),
    duplicateSelectors: duplicateSelectors.map((d) => d.selector),
    importantTotal,
    specificityTotal,
  };
  writeFileSync(baselinePath, `${JSON.stringify(baseline, null, 1)}\n`, 'utf8');
  console.log(`✓ css:baseline — ${baseline.brokenVars.length} متغيّرًا مكسورًا · ${baseline.conflicts.length} تعارضًا · ${baseline.duplicateSelectors.length} سلوك مكرر · ${importantTotal} !important · ${specificityTotal} اختراق خصوصية`);
  process.exit(0);
}

const prev = existsSync(baselinePath) ? JSON.parse(readFileSync(baselinePath, 'utf8')) : null;

if (MODE === 'ratchet') {
  if (!prev) {
    console.error('✖ لا يوجد baseline — شغّل: npm run css:baseline');
    process.exit(1);
  }
  const prevBroken = new Set(prev.brokenVars ?? []);
  const prevConflicts = new Set(prev.conflicts ?? []);
  const prevDupes = new Set(prev.duplicateSelectors ?? []);

  const newBroken = brokenVars.map((b) => b.var).filter((v) => !prevBroken.has(v));
  const newConflicts = conflicts.map((c) => c.var).filter((v) => !prevConflicts.has(v));
  const newDupes = duplicateSelectors.map((d) => d.selector).filter((s) => !prevDupes.has(s));
  const importantGrew = importantTotal > (prev.importantTotal ?? 0);
  const specGrew = specificityTotal > (prev.specificityTotal ?? 0);

  const problems = [];
  if ((prev.brokenVars ?? []).length > 0) problems.push(`baseline فيه ${prev.brokenVars.length} متغيّرًا مكسورًا — أصلحها ثم css:baseline`);
  if (newBroken.length) problems.push(`متغيّرات جديدة بلا تعريف: ${newBroken.join(', ')}`);
  if (newConflicts.length) problems.push(`تعارضات جديدة: ${newConflicts.slice(0, 6).join(', ')}${newConflicts.length > 6 ? '…' : ''}`);
  if (newDupes.length) problems.push(`سلوك مكررة جديدة: ${newDupes.slice(0, 3).join(' | ')}${newDupes.length > 3 ? '…' : ''}`);
  if (importantGrew) problems.push(`!important زاد: ${prev.importantTotal} → ${importantTotal}`);
  if (specGrew) problems.push(`اختراقات الخصوصية زادت: ${prev.specificityTotal ?? 0} → ${specificityTotal}`);

  if (problems.length) {
    console.error('✖ css-integrity (ratchet):');
    for (const p of problems) console.error(`   · ${p}`);
    process.exit(1);
  }
  console.log(`✓ css-integrity: لا زيادة (متغيّرات مكسورة ${brokenVars.length} · تعارضات ${conflicts.length} · سلوك مكررة ${duplicateSelectors.length} · ${importantTotal} !important · ${specificityTotal} اختراق خصوصية)`);
  process.exit(0);
}

/* تقرير */
console.log(`ملفات CSS: ${cssFiles.length} · متغيّرات معرّفة: ${defined.size} · مستخدمة: ${used.size}`);
console.log(`\n1) متغيّرات مستخدمة بلا تعريف وبلا fallback: ${brokenVars.length}`);
for (const b of brokenVars.slice(0, 15)) console.log(`   · ${b.var} (${b.refs}) ← ${b.files[0]}`);
console.log(`\n2) متغيّرات بتعريفات متعارضة: ${conflicts.length}`);
for (const c of conflicts.slice(0, 10)) console.log(`   · ${c.var}: ${c.values} قيم مختلفة`);
console.log(`\n3) سلوك مكرّرة بين ملفات: ${duplicateSelectors.length}`);
for (const d of duplicateSelectors.slice(0, 10)) console.log(`   · ${d.selector} ← ${d.files} ملفات`);
console.log(`\n4) !important: ${importantTotal} (أعلى ملف: ${Object.entries(report.importantByFile)[0]?.join(' → ')})`);
console.log(`\n5) اختراقات الخصوصية ‎:not(#_)‎: ${specificityTotal} (أعلى ملف: ${Object.entries(report.specificityByFile)[0]?.join(' → ')})`);
