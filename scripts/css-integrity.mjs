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
import { cascadeOrder, parseCss, rootDefs, ruleDeclarations } from './lib/css-parse.mjs';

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

/* ── فحوص بنيوية جديدة (يجب أن تبقى صفرًا) ──
   جاءت من دروس الإصلاح الشامل: كل واحدة منها كانت خللًا فعليًا في الشجرة. */

// (أ) نفس المتغيّر العالمي معرَّف أكثر من مرة (حتى بنفس القيمة = إرباك للمصدر)
const orderMap = cascadeOrder(path.join(root, 'src', 'app', 'layout.tsx'));
const rootDefsSeen = new Map(); // var → [file]
for (const file of cssFiles) {
  const relFile = path.relative(root, file).replaceAll('\\', '/');
  for (const def of rootDefs(stripComments(readFileSync(file, 'utf8')))) {
    if (!rootDefsSeen.has(def.name)) rootDefsSeen.set(def.name, []);
    rootDefsSeen.get(def.name).push(relFile);
  }
}
const duplicateRootDefs = [...rootDefsSeen.entries()].filter(([, fs_]) => fs_.length > 1).map(([v, fs_]) => ({ var: v, files: fs_ }));

// (ب) نفس السلوك في ملفين بخصائص متعارضة القيم = حرب أولويات حقيقية
const selGroups = new Map(); // `${ctx}\0${selector}` → Map(prop → Set(value))
const ruleIndex = new Map(); // نفس المفتاح → [{abs, decls}]
for (const file of cssFiles) {
  const src = stripComments(readFileSync(file, 'utf8'));
  for (const rule of parseCss(src)) {
    const decls = ruleDeclarations(src, rule);
    if (!decls.length) continue;
    const key = `${rule.ctx}\u0000${rule.selector}`;
    if (!selGroups.has(key)) {
      selGroups.set(key, new Map());
      ruleIndex.set(key, []);
    }
    ruleIndex.get(key).push({ abs: file, order: orderMap.get(file) ?? Number.MAX_SAFE_INTEGER });
    for (const d of decls) {
      const props = selGroups.get(key);
      if (!props.has(d.name)) props.set(d.name, new Set());
      props.get(d.name).add(`${d.value}${d.important ? '!' : ''}`);
    }
  }
}
const conflictingSelectorProps = [];
for (const [key, props] of selGroups) {
  const ruleFiles = new Set(ruleIndex.get(key).map((r) => r.abs));
  if (ruleFiles.size < 2) continue; // داخل الملف نفسه لا يُحتسب (ترتيب محلي)
  for (const [prop, values] of props) {
    if (values.size < 2) continue;
    const [selector, ctx] = key.split('\u0000').reverse();
    conflictingSelectorProps.push({ selector, ctx, prop, values: [...values] });
  }
}

// (ج) قواعد فارغة `{}` — بقايا حذف غير مكتمل
let emptyRules = 0;
for (const file of cssFiles) {
  const src = stripComments(readFileSync(file, 'utf8'));
  for (const rule of parseCss(src)) {
    if (/@keyframes|-keyframes/i.test(rule.ctx)) continue;
    if (src.slice(rule.bodyStart, rule.bodyEnd).trim() === '') emptyRules++;
  }
}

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
  duplicateRootDefs,
  duplicateRootDefsCount: duplicateRootDefs.length,
  conflictingSelectorProps,
  conflictingSelectorPropsCount: conflictingSelectorProps.length,
  emptyRules,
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
    duplicateRootDefs: duplicateRootDefs.map((d) => d.var),
    conflictingSelectorProps: conflictingSelectorProps.map((c) => `${c.selector} :: ${c.prop}`),
    emptyRules,
  };
  writeFileSync(baselinePath, `${JSON.stringify(baseline, null, 1)}\n`, 'utf8');
  console.log(
    `✓ css:baseline — ${baseline.brokenVars.length} مكسور · ${baseline.conflicts.length} تعارض · ${baseline.duplicateSelectors.length} سلوك مكرر · ` +
      `${importantTotal} !important · ${specificityTotal} اختراق · ${duplicateRootDefs.length} تعريف عالمي مكرَّر · ` +
      `${conflictingSelectorProps.length} خاصية متعارضة · ${emptyRules} قاعدة فارغة`,
  );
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
  const emptyGrew = emptyRules > (prev.emptyRules ?? 0);
  const prevRootDup = new Set(prev.duplicateRootDefs ?? []);
  const newRootDup = duplicateRootDefs.map((d) => d.var).filter((v) => !prevRootDup.has(v));
  const prevSelConf = new Set(prev.conflictingSelectorProps ?? []);
  const newSelConf = conflictingSelectorProps.map((c) => `${c.selector} :: ${c.prop}`).filter((k) => !prevSelConf.has(k));

  const problems = [];
  if ((prev.brokenVars ?? []).length > 0) problems.push(`baseline فيه ${prev.brokenVars.length} متغيّرًا مكسورًا — أصلحها ثم css:baseline`);
  if (newBroken.length) problems.push(`متغيّرات جديدة بلا تعريف: ${newBroken.join(', ')}`);
  if (newConflicts.length) problems.push(`تعارضات جديدة: ${newConflicts.slice(0, 6).join(', ')}${newConflicts.length > 6 ? '…' : ''}`);
  if (newDupes.length) problems.push(`سلوك مكررة جديدة: ${newDupes.slice(0, 3).join(' | ')}${newDupes.length > 3 ? '…' : ''}`);
  if (importantGrew) problems.push(`!important زاد: ${prev.importantTotal} → ${importantTotal}`);
  if (specGrew) problems.push(`اختراقات الخصوصية زادت: ${prev.specificityTotal ?? 0} → ${specificityTotal}`);
  if (newRootDup.length) problems.push(`تعريف عالمي مكرَّر جديد: ${newRootDup.slice(0, 5).join(', ')}`);
  if (newSelConf.length)
    problems.push(`خصائص متعارضة بين ملفات: ${newSelConf.slice(0, 3).join(' | ')}${newSelConf.length > 3 ? '…' : ''}`);
  if (emptyGrew) problems.push(`قواعد فارغة زادت: ${prev.emptyRules ?? 0} → ${emptyRules}`);

  if (problems.length) {
    console.error('✖ css-integrity (ratchet):');
    for (const p of problems) console.error(`   · ${p}`);
    process.exit(1);
  }
  console.log(
    `✓ css-integrity: لا زيادة (مكسور ${brokenVars.length} · تعارض ${conflicts.length} · مكرر ${duplicateSelectors.length} · ` +
      `${importantTotal} !important · ${specificityTotal} اختراق · ${duplicateRootDefs.length} تعريف عالمي مكرَّر · ` +
      `${conflictingSelectorProps.length} خاصية متعارضة · ${emptyRules} قاعدة فارغة)`,
  );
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
console.log(`\n6) تعريفات عالمية مكرَّرة: ${duplicateRootDefs.length}`);
for (const d of duplicateRootDefs.slice(0, 5)) console.log(`   · ${d.var} ← ${d.files.join(' · ')}`);
console.log(`\n7) خصائص متعارضة بين ملفات (نفس السلوك): ${conflictingSelectorProps.length}`);
for (const c of conflictingSelectorProps.slice(0, 5)) console.log(`   · ${c.selector} :: ${c.prop} = ${c.values.join(' | ')}`);
console.log(`\n8) قواعد فارغة: ${emptyRules}`);
