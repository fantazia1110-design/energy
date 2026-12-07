#!/usr/bin/env node
/**
 * BRAVO — تدقيق «قيمة فوق قيمة» / «!important فوق !important» (المرحلة ٥)
 * ---------------------------------------------------------------------------
 * المنطق: نفس المحدّد + نفس السياق (@media/@supports) + نفس الخاصية = مفتاح واحد.
 * آخر تصريح في المفتاح بيكسب (مع مراعاة !important). اللي قبله **ميت** لأي عنصر
 * بيطابق المفتاح. مش كل ميت بنشيله — بنفرّق:
 *   · same-value    : نفس القيمة بالحرف → تكرار صريح (حذف آمن ١٠٠٪).
 *   · dead-important: الاتنين !important → الأول ميت فعلًا (الـ٥٧ الأصلية).
 *   · fallback      : اللاحقة فيها calc/var/clamp/color-mix/gradient والأولى بسيطة
 *                     → نمط توافق مقصود، بينتفضل.
 *   · plain         : قيمة بسيطة فوق قيمة بسيطة → بقايا (بتتراجع يدويًا).
 *
 *   node scripts/css-override-audit.mjs            # ملخص
 *   node scripts/css-override-audit.mjs --json     # /tmp/override-audit.json
 *   node scripts/css-override-audit.mjs --apply    # يحذف same-value + dead-important
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { parseCss, ruleDeclarations } from './lib/css-parse.mjs';

const APPLY = process.argv.includes('--apply');
const STRICT = process.argv.includes('--strict');
const JSON_OUT = process.argv.includes('--json');
const dirs = ['src/design/styles', 'src/design/screens'];
const files = dirs.flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.css')).sort().map((f) => path.join(d, f)));
const MODERN = /(calc\(|var\(|clamp\(|color-mix\(|gradient\(|\bmin\(|\bmax\()/;

const seen = new Map();
for (const file of files) {
  const src = readFileSync(file, 'utf8');
  for (const rule of parseCss(src)) {
    for (const d of ruleDeclarations(src, rule)) {
      /* تطبيع: نشيل حيل الخصوصية :not(#_)/:not(#__)/… عشان المحدّدين اللي
         بيستهدفوا نفس العناصر يتجمّعوا مع بعض (ده تعريف الـ«قيمة فوق قيمة»). */
      const normSel = rule.selector.replace(/:not\(#[_]+[^)]*\)/g, '').replace(/\s+/g, ' ').trim();
      const key = `${rule.ctx}||${normSel}||${d.name}`;
      if (!seen.has(key)) seen.set(key, []);
      seen.get(key).push({ ...d, file, src });
    }
  }
}

const entries = [];
for (const [key, list] of seen) {
  if (list.length < 2) continue;
  const important = list.filter((x) => x.important);
  const winner = important.length ? important[important.length - 1] : list[list.length - 1];
  for (const d of list) {
    if (d === winner) continue;
    const sameValue = d.value.replace(/\s+/g, '') === winner.value.replace(/\s+/g, '');
    const kind = sameValue ? 'same-value'
      : d.important && winner.important ? 'dead-important'
      : MODERN.test(winner.value) && !MODERN.test(d.value) ? 'fallback'
      : 'plain';
    entries.push({
      kind, token: key, file: d.file,
      line: d.src.slice(0, d.start).split('\n').length,
      prop: d.name, dead: d.value.slice(0, 80), win: winner.value.slice(0, 80),
      deadStart: d.start, deadEnd: d.end,
    });
  }
}

/**
 * تحليل تاني أوسع: «تعارض أولويات» = خاصية واحدة، سياق واحد، محدّدان **مترابطان**
 * (كلاسات واحد ⊆ كلاسات التاني، يعني بيسطّروا نفس العناصر) والاتنين !important.
 * ده اللي بيتسبب في قتال !important مع !important.
 */
function classesOf(sel) {
  return new Set((sel.match(/\.[a-zA-Z0-9_-]+/g) || []));
}
function related(a, b) {
  if (a === b) return true;
  const A = classesOf(a); const B = classesOf(b);
  if (!A.size || !B.size) return false;
  const subset = (x, y) => [...x].every((c) => y.has(c));
  return subset(A, B) || subset(B, A);
}
const importance = [];
{
  const groups = new Map();
  for (const [key, list] of seen) {
    const [ctx, selector, prop] = key.split('||');
    for (const d of list) {
      if (!d.important) continue;
      const gk = `${ctx}||${prop}`;
      if (!groups.has(gk)) groups.set(gk, []);
      groups.get(gk).push({ selector, ...d });
    }
  }
  for (const [gk, list] of groups) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i]; const b = list[j];
        if (a.selector === b.selector) continue; // متغطي في التدقيق الأساسي
        if (!related(a.selector, b.selector)) continue;
        importance.push({ token: gk, a: `${a.file}:${a.line} ${a.selector}`, b: `${b.file}:${b.line} ${b.selector}`, prop: gk.split('||')[1] });
      }
    }
  }
}
console.log(`أزواج !important مترابطة (نفس الخاصية/السياق، محدّدان بيسطّروا نفس العناصر): ${importance.length}`);
if (JSON_OUT) writeFileSync('/tmp/importance-pairs.json', JSON.stringify(importance, null, 1));

const count = (k) => entries.filter((e) => e.kind === k).length;
console.log(`نفس المحدّد + نفس الخاصية → تصريحات ميتة: ${entries.length}`);
console.log(`  same-value: ${count('same-value')} · dead-important: ${count('dead-important')} · fallback: ${count('fallback')} · plain: ${count('plain')}`);
if (JSON_OUT) { writeFileSync('/tmp/override-audit.json', JSON.stringify(entries, null, 1)); console.log('✓ /tmp/override-audit.json'); }
if (STRICT) {
  const dead = entries.filter((e) => e.kind === 'same-value' || e.kind === 'dead-important' || e.kind === 'plain');
  if (dead.length) {
    console.log(`✖ css-overrides: ${dead.length} تصريح ميت (same-value/dead-important/plain)`);
    process.exit(1);
  }
}

if (APPLY) {
  const target = entries.filter((e) => e.kind === 'same-value' || e.kind === 'dead-important');
  const byFile = new Map();
  for (const e of target) {
    if (!byFile.has(e.file)) byFile.set(e.file, []);
    byFile.get(e.file).push(e);
  }
  let removed = 0;
  for (const [file, list] of byFile) {
    let src = readFileSync(file, 'utf8');
    for (const e of list.sort((a, b) => b.deadStart - a.deadStart)) {
      const slice = src.slice(e.deadStart, e.deadEnd);
      if (!slice.includes(':')) continue;
      src = src.slice(0, e.deadStart) + src.slice(e.deadEnd);
      removed++;
    }
    writeFileSync(file, src);
    console.log(`  ✓ ${file}: ${list.length}`);
  }
  console.log(`اتشال: ${removed} تصريح ميت`);
}
