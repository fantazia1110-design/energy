#!/usr/bin/env node
/**
 * BRAVO — فحص تعارضات --ds-*
 * ---------------------------------------------------------------------------
 * التعارض الحقيقي = نفس التوكن معرّف مرتين **في نفس السياق** (نفس السلكتور ونفس
 * الـ@media) بقيمتين مختلفتين → آخر تعريف بيكسب بشكل غير مقصود.
 * التعريف في سياق مختلف (media query، أو سلكتور أضيق زي `.bravo-stat-card`)
 * مش تعارض — هو override مقصود، وبنسجّله للمراجعة.
 *
 *   node scripts/ds-conflicts.mjs           # تقرير
 *   node scripts/ds-conflicts.mjs --strict  # يفشل لو فيه تعارض حقيقي
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const STRICT = process.argv.includes('--strict');
const dirs = ['src/design/styles', 'src/design/screens'];
const files = dirs.flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.css')).map((f) => join(d, f)));

/** بيرجّع [{token, value, context, file, line}] لكل تعريف --ds-*. */
function definitions(file) {
  const src = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  const out = [];
  const stack = [];
  let at = '';
  let buf = '';
  let line = 1;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '\n') line++;
    if (c === '{') {
      const head = buf.trim();
      if (head.startsWith('@')) at = head;
      stack.push(head);
      buf = '';
      continue;
    }
    if (c === '}') {
      stack.pop();
      if (!stack.length) at = '';
      buf = '';
      continue;
    }
    if (c === ';') {
      const decl = buf.trim();
      const m = decl.match(/^(--ds-[a-zA-Z0-9_-]+)\s*:\s*([\s\S]+)$/);
      if (m) {
        const sel = stack.filter((h) => !h.startsWith('@')).join(' ');
        out.push({ token: m[1], value: m[2].replace(/\s+/g, ' ').trim(), context: `${at} | ${sel}`, file, line });
      }
      buf = '';
      continue;
    }
    buf += c;
  }
  return out;
}

const all = files.flatMap(definitions);
const byToken = new Map();
for (const d of all) {
  if (!byToken.has(d.token)) byToken.set(d.token, []);
  byToken.get(d.token).push(d);
}

const real = [];
const scoped = [];
for (const [token, list] of byToken) {
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      if (a.value === b.value) {
        if (a.context === b.context) real.push({ token, a, b, kind: 'تكرار بنفس القيمة ونفس السياق' });
        continue;
      }
      if (a.context === b.context) real.push({ token, a, b, kind: 'قيمتين مختلفتين في نفس السياق' });
      else scoped.push({ token, a, b });
    }
  }
}

console.log(`--ds-* معرّفة: ${byToken.size} توكن · تعريفات: ${all.length}`);
console.log(`تعارض حقيقي: ${real.length} · overrides بسكوب مختلف: ${scoped.length}`);
for (const r of real) {
  console.log(`  ✖ ${r.token} — ${r.kind}`);
  console.log(`     ${r.a.file}:${r.a.line} = ${r.a.value.slice(0, 60)}  [${r.a.context}]`);
  console.log(`     ${r.b.file}:${r.b.line} = ${r.b.value.slice(0, 60)}  [${r.b.context}]`);
}
if (STRICT && real.length) {
  console.log('✖ ds-conflicts: فيه تعارض حقيقي');
  process.exit(1);
}
console.log('✓ ds-conflicts: صفر تعارض حقيقي' + (scoped.length ? ` (${scoped.length} override مقصود بسياق مختلف)` : ''));
