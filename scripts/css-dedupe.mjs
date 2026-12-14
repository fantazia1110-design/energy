#!/usr/bin/env node
/**
 * ============================================================
 * BRAVO — توحيد السلوك المكرّرة (Duplicate Selector Consolidation)
 * ------------------------------------------------------------
 * المشكلة: 153+ سلوكًا مكرّرًا بين ملفات CSS (`.table-container` في 6 ملفات،
 * `.stat-card` في 5، `.select-popup` في 4 …). كل نسخة تُعيد كتابة نفس
 * الخصائص، فيصير المصدر الفعلي مجهولًا، ويُضطر المطوّر إلى !important.
 *
 * القاعدة المُثبتة (نفس السلوك + نفس سياق @media):
 *   · الخصوصية متساوية تمامًا → الفاصل الوحيد هو الترتيب.
 *   · لكل خاصية يوجد **فائز واحد فقط**: آخر تصريح ‎!important‎، وإلا آخر تصريح.
 *   · كل تصريح آخر لنفس الخاصية في نفس السلوك **ميت** — لا أثر له إطلاقًا.
 *   · إبقاء الفائز في **موضعه الأخير** يضمن عدم تغيّر ترتيبه أمام أي قاعدة
 *     أخرى لنفس العنصر (المنافسون بين النسخ كانوا يخسرون أمام آخر نسخة،
 *     وسيظلون يخسرون أمامها لأنها لم تتحرك).
 *   · القاعدة التي تفرغ تمامًا تُحذف هي نفسها (لا تبقى `{}`).
 *
 * لا يلمس:
 *   · سلوكيات إحدى نسخها في ملف يُحمَّل داخل مكوّن (ترتيبها يختلف بالصفحة)
 *   · أي سياق @supports / @layer / @container / @scope
 *   · اختلاف أسماء الخصائص (shorthand ≠ longhand) — لكل اسم حساب مستقل
 *
 * الأوضاع:
 *   (بدون علم)         تقرير
 *   --selector=.foo    حصر سلوك واحد
 *   --apply            تنفيذ + إثبات أن القيمة الفعّالة لكل (سلوك × خاصية) لم تتغيّر
 *   --json             مخرج آلي
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { cascadeOrder, parseCss, ruleDeclarations } from './lib/css-parse.mjs';

const root = process.cwd();
const srcDir = path.join(root, 'src');
const layoutPath = path.join(root, 'src', 'app', 'layout.tsx');
const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');
const JSON_OUT = argv.includes('--json');
const onlySel = argv.find((a) => a.startsWith('--selector='))?.split('=')[1];

const rel = (p) => path.relative(root, p).replaceAll('\\', '/');

/* ── ترتيب الشلال (مع حلّ @import) ── */
const order = cascadeOrder(layoutPath);

/* ── الملفات التي تُحمَّل داخل مكوّنات (ترتيبها غير ثابت) ── */
const componentOnly = new Set();
{
  const inSpine = new Set(order.keys());
  const stack = [srcDir];
  while (stack.length) {
    const d = stack.pop();
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, e.name);
      if (e.isDirectory()) stack.push(full);
      else if (/\.(tsx?|mjs)$/.test(e.name)) {
        for (const m of readFileSync(full, 'utf8').matchAll(/['"]([^'"]+\.css)['"]/g)) {
          const t = m[1];
          if (t.startsWith('@/')) componentOnly.add(path.resolve(srcDir, t.slice(2)));
          else if (t.startsWith('.')) componentOnly.add(path.resolve(path.dirname(full), t));
        }
      }
    }
  }
  for (const f of inSpine) componentOnly.delete(f);
}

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

/* ── 1) جمع القواعد بحسب (سياق + سلوك) ── */
const cssFiles = walk(srcDir).sort();
const files = new Map(); // abs → src
const groups = new Map();
const skipped = { component: 0, context: 0, unknownOrder: 0 };

for (const abs of cssFiles) {
  const src = readFileSync(abs, 'utf8');
  files.set(abs, src);
  const fileOrder = order.has(abs) ? order.get(abs) : Number.MAX_SAFE_INTEGER;
  for (const rule of parseCss(src)) {
    if (onlySel && rule.selector !== onlySel) continue;
    if (/@(supports|layer|container|scope|starting-style)/i.test(rule.ctx)) continue;
    const decls = ruleDeclarations(src, rule);
    if (!decls.length) continue;
    const key = `${rule.ctx}\u0000${rule.selector}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ abs, file: rel(abs), order: fileOrder, rule, decls });
  }
}

/* ── 2) لكل مجموعة: فائز واحد لكل خاصية، والباقي ميت ── */
const plan = []; // { selector, ctx, copies, files, deadDecls, deadRules, winners }
for (const [key, list] of groups) {
  if (list.length < 2) continue;
  if (list.some((r) => componentOnly.has(r.abs))) {
    skipped.component++;
    continue;
  }
  if (list.some((r) => r.order === Number.MAX_SAFE_INTEGER)) {
    skipped.unknownOrder++;
    continue;
  }

  const sorted = [...list].sort((a, b) => a.order - b.order || a.rule.bodyStart - b.rule.bodyStart);

  // فائز لكل خاصية (المفتاح = اسم الخاصية حرفيًا)
  const winners = new Map(); // prop → {ruleIdx, decl}
  for (let ri = 0; ri < sorted.length; ri++) {
    for (const d of sorted[ri].decls) {
      const cur = winners.get(d.name);
      if (!cur) {
        winners.set(d.name, { ri, d });
        continue;
      }
      const curImportant = cur.d.important;
      if (d.important) winners.set(d.name, { ri, d });
      else if (!curImportant) winners.set(d.name, { ri, d });
      // cur important + d عادي → يبقى الفائز الحالي
    }
  }

  const deadDecls = [];
  const survivingPerRule = new Map();
  for (let ri = 0; ri < sorted.length; ri++) survivingPerRule.set(ri, 0);
  for (const [prop, w] of winners) survivingPerRule.set(w.ri, (survivingPerRule.get(w.ri) ?? 0) + 1);

  const winDecls = new Set([...winners.values()].map((w) => w.d));
  for (let ri = 0; ri < sorted.length; ri++) {
    for (const d of sorted[ri].decls) {
      if (winDecls.has(d)) continue;
      deadDecls.push({
        abs: sorted[ri].abs,
        file: sorted[ri].file,
        start: d.start,
        end: d.end,
        prop: d.name,
        value: d.value,
        important: d.important,
      });
    }
  }

  // قواعد فرغت تمامًا → تُحذف هي نفسها
  const deadRules = [];
  for (let ri = 0; ri < sorted.length; ri++) {
    if ((survivingPerRule.get(ri) ?? 0) === 0) deadRules.push(sorted[ri]);
  }

  if (!deadDecls.length && !deadRules.length) continue;

  plan.push({
    key,
    selector: sorted[0].rule.selector,
    ctx: sorted[0].rule.ctx,
    copies: sorted.length,
    files: [...new Set(sorted.map((r) => r.file))],
    deadDecls,
    deadRules,
    winners: [...winners.keys()].length,
  });
}

plan.sort((a, b) => b.deadDecls.length + b.deadRules.length - (a.deadDecls.length + a.deadRules.length));

/* ── قواعد فارغة تمامًا (بقايا إزالة التصريحات الميتة) ──
   تُحذف **مع سلوكها** لا الأقواس فقط: حذف `{}` وحدها يترك اسم السلوك
   ملتصقًا بالقاعدة التالية فيعيد تسميتها (هذا سبب انحراف 615 قيمة سابقًا). */
function emptyRuleSpans() {
  const out = [];
  for (const abs of cssFiles) {
    const src = readFileSync(abs, 'utf8');
    for (const rule of parseCss(src)) {
      if (/@keyframes|-keyframes/i.test(rule.ctx)) continue;
      if (onlySel && rule.selector !== onlySel) continue;
      const body = src.slice(rule.bodyStart, rule.bodyEnd).replace(/\/\*[\s\S]*?\*\//g, '').trim();
      if (body) continue;
      let start = rule.start;
      while (start < src.length && /\s/.test(src[start])) start++;
      out.push({ abs, file: rel(abs), start, end: rule.bodyEnd + 1, selector: rule.selector });
    }
  }
  return out;
}
const emptyRules = argv.includes('--prune-empty') ? emptyRuleSpans() : [];

/** بلوك @‑rule فارغ تمامًا (‎@media … { }‎) — لا أثر له إطلاقًا، يُحذف مع سطره. */
function pruneEmptyAtRules() {
  let removed = 0;
  const pat = new RegExp('@(media|supports|container|layer|scope)[^{;]*\\{[\\s/*]*?(?:\\*/[\\s/*]*)*\\}');
  for (const abs of cssFiles) {
    let src = readFileSync(abs, 'utf8');
    const orig = src;
    for (;;) {
      const m = pat.exec(src);
      if (!m) break;
      const lineStart = src.lastIndexOf('\n', m.index - 1) + 1;
      const nl = src.indexOf('\n', m.index + m[0].length);
      const lineEnd = nl < 0 ? src.length : nl;
      if (src.slice(lineStart, m.index).trim() === '' && src.slice(m.index + m[0].length, lineEnd).trim() === '') {
        src = src.slice(0, lineStart) + src.slice(nl < 0 ? src.length : nl + 1);
      } else {
        src = src.slice(0, m.index) + src.slice(m.index + m[0].length);
      }
      removed++;
    }
    if (src !== orig) writeFileSync(abs, src);
  }
  return removed;
}
const prunedAtRules = argv.includes('--prune-empty') ? pruneEmptyAtRules() : 0;

const deadDeclTotal = plan.reduce((n, p) => n + p.deadDecls.length, 0);
const deadRuleTotal = plan.reduce((n, p) => n + p.deadRules.length, 0);

if (JSON_OUT && !APPLY) {
  console.log(
    JSON.stringify(
      {
        groups: plan.length,
        deadDeclarations: deadDeclTotal,
        deadRules: deadRuleTotal,
        emptyRules: emptyRules.length,
        skipped,
        plan: plan.slice(0, 80).map((p) => ({
          selector: p.selector,
          ctx: p.ctx,
          copies: p.copies,
          files: p.files,
          deadDecls: p.deadDecls.length,
          deadRules: p.deadRules.length,
          sampleDead: p.deadDecls.slice(0, 3).map((d) => `${d.prop}: ${d.value}${d.important ? ' !' : ''} (${d.file})`),
        })),
      },
      null,
      2,
    ),
  );
  process.exit(0);
}

/* --check: بوابة صامتة — تفشل عند وجود أي عمل متبقٍ (يُستخدم في lint) */
if (argv.includes('--check')) {
  const pending = deadDeclTotal + deadRuleTotal + emptyRules.length;
  if (pending === 0) {
    console.log('✓ css-dedupe: لا تصريحات ميتة ولا قواعد فارغة');
    process.exit(0);
  }
  console.error(
    `✖ css-dedupe: ${deadDeclTotal} تصريحًا ميتًا · ${deadRuleTotal + emptyRules.length} قاعدة/بلوك فارغ — شغّل: npm run css:dedupe:apply -- --prune-empty`,
  );
  process.exit(1);
}

if (!APPLY) {
  console.log(
    `css-dedupe: ${plan.length} سلوكًا مكرّرًا · ${deadDeclTotal} تصريحًا ميتًا · ${deadRuleTotal} قاعدة فرغت بالكامل`,
  );
  console.log(`  · متخطّى: ${skipped.component} مجموعة بملف مكوّن · ${skipped.unknownOrder} بترتيب مجهول`);
  if (argv.includes('--prune-empty') || emptyRules.length) console.log(`  · قواعد فارغة جاهزة للحذف: ${emptyRules.length}`);
  for (const p of plan.slice(0, 12)) {
    console.log(`  · ${p.selector.slice(0, 70)} — ${p.copies} نسخ · ميت ${p.deadDecls.length} · قواعد ${p.deadRules.length}`);
  }
  console.log('تقرير فقط — استخدم --apply للتنفيذ.');
  process.exit(0);
}

/* ── 3) بصمة القيم الفعّالة قبل التنفيذ ── */
function snapshot() {
  const map = new Map();
  const ordered = [...files.keys()]
    .filter((f) => order.has(f))
    .sort((a, b) => order.get(a) - order.get(b));
  for (const abs of ordered) {
    const src = readFileSync(abs, 'utf8');
    for (const rule of parseCss(src)) {
      if (onlySel && rule.selector !== onlySel) continue;
      const base = `${rule.ctx}\u0000${rule.selector}\u0000`;
      for (const d of ruleDeclarations(src, rule)) {
        const k = base + d.name;
        const prev = map.get(k);
        if (!prev || d.important || !prev.endsWith('|1')) map.set(k, `${d.value}|${d.important ? 1 : 0}`);
      }
    }
  }
  return map;
}

const before = snapshot();

/* ── 4) التنفيذ: حذف التصريحات الميتة والقواعد التي فرغت ── */
const perFile = new Map(); // abs → { spans: [{start,end}] }
const pushSpan = (abs, span) => {
  if (!perFile.has(abs)) perFile.set(abs, []);
  perFile.get(abs).push(span);
};

/* بداية السلوك الفعلية: أول حرف غير فراغ بعد آخر `}`/`{` سابق */
function selectorVisualStart(src, ruleStart) {
  let i = ruleStart;
  while (i < src.length && /\s/.test(src[i])) i++;
  return i;
}

for (const e of emptyRules) pushSpan(e.abs, { start: e.start, end: e.end, isRule: true });
for (const p of plan) {
  for (const r of p.deadRules) {
    pushSpan(r.abs, { start: selectorVisualStart(files.get(r.abs) ?? readFileSync(r.abs, 'utf8'), r.rule.start), end: r.rule.bodyEnd + 1, isRule: true });
  }
  for (const d of p.deadDecls) pushSpan(d.abs, { start: d.start, end: d.end, isRule: false });
}

let removedDecls = 0;
let removedRules = 0;
for (const [abs, spans] of perFile) {
  let src = readFileSync(abs, 'utf8');
  // نستبعد أي تصريح يقع داخل قاعدة محذوفة
  const ruleSpans = spans.filter((s) => s.isRule);
  const declSpans = spans.filter((s) => !s.isRule && !ruleSpans.some((r) => s.start >= r.start && s.end <= r.end));
  const all = [...ruleSpans, ...declSpans].sort((a, b) => b.start - a.start);
  for (const s of all) {
    // حذف تصريح: نحذف السطر كاملًا إن كان وحده
    const lineStart = src.lastIndexOf('\n', s.start - 1) + 1;
    const nl = src.indexOf('\n', s.end);
    const lineEnd = nl < 0 ? src.length : nl;
    const aloneOnLine = src.slice(lineStart, s.start).trim() === '' && src.slice(s.end, lineEnd).trim() === '';
    if (aloneOnLine) {
      src = src.slice(0, lineStart) + src.slice(nl < 0 ? src.length : nl + 1);
    } else if (s.isRule) {
      // قاعدة على سطر واحد مع غيرها: نحذف مداها فقط
      src = src.slice(0, s.start) + src.slice(s.end);
    } else {
      let end = s.end;
      while (end < src.length && (src[end] === ' ' || src[end] === '\t')) end++;
      src = src.slice(0, s.start) + src.slice(end);
    }
  }
  writeFileSync(abs, src);
  removedDecls += declSpans.length;
  removedRules += ruleSpans.length;
}

/* ── 5) الإثبات ── */
const after = snapshot();
const drift = [];
for (const k of new Set([...before.keys(), ...after.keys()])) {
  if (before.get(k) !== after.get(k)) drift.push({ k, before: before.get(k), after: after.get(k) });
}

const broken = [];
for (const abs of walk(srcDir)) {
  const src = readFileSync(abs, 'utf8');
  const open = (src.match(/\{/g) || []).length;
  const close = (src.match(/\}/g) || []).length;
  if (open !== close) broken.push({ file: rel(abs), open, close });
}

console.log(
  `css-dedupe: ${plan.length} سلوكًا مكرّرًا · حُذف ${removedDecls} تصريحًا ميتًا و${removedRules} قاعدة (منها ${emptyRules.length} فارغة) و${prunedAtRules} بلوك @ فارغ.`,
);
console.log(`  · القيم الفعّالة متطابقة (${before.size} مفتاحًا): ${drift.length === 0 ? 'نعم ✓' : 'لا ✗'}`);
console.log(`  · أقواس متوازنة: ${broken.length === 0 ? 'نعم ✓' : 'لا ✗'}`);
for (const d of drift.slice(0, 12)) console.log(`    ! ${d.k.replaceAll('\u0000', ' | ').slice(0, 110)}\n        ${d.before} → ${d.after}`);
for (const b of broken) console.log(`    ! ${b.file}: ${b.open} '{' / ${b.close} '}'`);
process.exit(drift.length === 0 && broken.length === 0 ? 0 : 1);
