#!/usr/bin/env node
/**
 * ============================================================
 * BRAVO — إزالة التصريحات الميتة في السلوك المكرّرة (Dead-Decl Prune)
 * ------------------------------------------------------------
 * المشكلة: 153 سلوكًا مكرّرًا بين ملفات CSS (`.table-container` في 6 ملفات،
 * `.stat-card` في 5، `.select-popup` في 4 …). كل نسخة تُعيد كتابة خصائص
 * موجودة في نسخة أحدث، فالنسخة القديمة تصبح **ميتة تمامًا** — لكنها تبقى
 * في الملف تُضلّل القراءة وتخفي مصدر القيمة الفعلية.
 *
 * القاعدة التي يعتمدها (مُثبتة في شلال CSS):
 *   لو نفس السلوك **بنفس سياق @media** ورد في ملفين، فالنسخة الأحدث تفوز
 *   دائمًا لنفس الخاصية — الخصوصية متساوية، والترتيب هو الفاصل الوحيد.
 *   إذن تصريح الخاصية في النسخة الأقدم **لا أثر له إطلاقًا**.
 *
 * تحفّظات مقصودة (لا يلمسها):
 *   · `!important` في النسخة الأقدم مع نسخة أحدث عادية → الأقدم يفوز → يُترك
 *   · اختلاف اسم الخاصية (shorthand مثل background مقابل background-color)
 *     → لا يُعتبر تكرارًا أبدًا
 *   · أي سلوك إحدى نسخه في ملف يُحمَّل داخل مكوّن (ترتيبه غير ثابت) → يُترك
 *   · أي سياق @supports/@layer/@container → يُترك
 *
 * الأوضاع:
 *   (بدون علم)        تقرير
 *   --selector=.card  حصر سلوك واحد
 *   --apply           تنفيذ + إثبات أن القيمة الفعّالة لكل خاصية لم تتغيّر
 *   --json            مخرج آلي
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseCss, ruleDeclarations } from './lib/css-parse.mjs';

const root = process.cwd();
const srcDir = path.join(root, 'src');
const layoutPath = path.join(root, 'src', 'app', 'layout.tsx');
const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');
const JSON_OUT = argv.includes('--json');
const onlySel = argv.find((a) => a.startsWith('--selector='))?.split('=')[1];

const rel = (p) => path.relative(root, p).replaceAll('\\', '/');

/* ── ترتيب الشلال = ترتيب استيراد layout.tsx ── */
function loadOrder() {
  const order = new Map();
  if (!existsSync(layoutPath)) return order;
  let i = 0;
  for (const m of readFileSync(layoutPath, 'utf8').matchAll(/import\s+'([^']+\.css)'/g)) {
    const abs = path.resolve(path.dirname(layoutPath), m[1]);
    if (!order.has(abs)) order.set(abs, i++);
  }
  return order;
}
const order = loadOrder();

/* ── ملفات تُحمَّل داخل مكوّنات (ترتيبها يختلف حسب الصفحة) ── */
function componentOnlyFiles() {
  const set = new Set();
  const spine = new Set(order.keys());
  for (const dir of [srcDir]) {
    const stack = [dir];
    while (stack.length) {
      const d = stack.pop();
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const full = path.join(d, e.name);
        if (e.isDirectory()) stack.push(full);
        else if (/\.(tsx?|mjs)$/.test(e.name)) {
          for (const m of readFileSync(full, 'utf8').matchAll(/['"]([^'"]+\.css)['"]/g)) {
            const t = m[1];
            if (t.startsWith('@/')) set.add(path.resolve(srcDir, t.slice(2)));
            else if (t.startsWith('.')) set.add(path.resolve(path.dirname(full), t));
          }
        }
      }
    }
  }
  for (const f of spine) set.delete(f);
  return set;
}
const componentOnly = componentOnlyFiles();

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

/* ── جمع القواعد ── */
const cssFiles = walk(srcDir).sort();
const groups = new Map(); // key → [{file, abs, order, rule, decls}]
const skippedContexts = new Set();

for (const abs of cssFiles) {
  const src = readFileSync(abs, 'utf8');
  const fileOrder = order.has(abs) ? order.get(abs) : Number.MAX_SAFE_INTEGER;
  for (const rule of parseCss(src)) {
    if (onlySel && rule.selector !== onlySel) continue;
    if (/@(supports|layer|container|scope|starting-style)/i.test(rule.ctx)) {
      skippedContexts.add(rule.ctx);
      continue;
    }
    const key = `${rule.ctx}\u0000${rule.selector}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({
      file: rel(abs),
      abs,
      order: fileOrder,
      rule,
      decls: ruleDeclarations(src, rule),
    });
  }
}

/* ── حساب التصريحات الميتة ── */
const plan = []; // { key, selector, ctx, files, dead: [{abs,file,line,prop,value,keptBy}] }
let skippedGroups = 0;

for (const [key, list] of groups) {
  if (list.length < 2) continue;
  // أي ملف بمكوّن أو غير معروف الترتيب = نترك المجموعة كاملة
  if (list.some((r) => componentOnly.has(r.abs) || r.order === Number.MAX_SAFE_INTEGER)) {
    skippedGroups++;
    continue;
  }
  const sorted = [...list].sort((a, b) => a.order - b.order || a.rule.bodyStart - b.rule.bodyStart);
  const dead = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const current = sorted[i];
    for (const decl of current.decls) {
      // هل يوجد تصريح لاحق بنفس اسم الخاصية؟
      let keptBy = null;
      for (let j = i + 1; j < sorted.length && !keptBy; j++) {
        const sameProp = sorted[j].decls.filter((d) => d.name === decl.name);
        if (!sameProp.length) continue;
        // داخل نفس القاعدة: ‎!important‎ يفوز، وإلا فالأخير
        const later = sameProp.find((d) => d.important) ?? sameProp[sameProp.length - 1];
        // الأقدم بـ !important واللاحق عادي → الأقدم يفوز، اتركه
        if (decl.important && !later.important) continue;
        keptBy = { file: sorted[j].file, line: sorted[j].rule.bodyStart, value: later.value, important: later.important };
      }
      if (!keptBy) continue;
      dead.push({
        abs: current.abs,
        file: current.file,
        start: decl.start,
        end: decl.end,
        prop: decl.name,
        value: decl.value,
        important: decl.important,
        keptBy,
        line: 0,
      });
    }
  }
  if (!dead.length) continue;
  plan.push({
    key,
    selector: list[0].rule.selector,
    ctx: list[0].rule.ctx,
    copies: list.length,
    files: [...new Set(list.map((r) => r.file))],
    dead,
  });
}

// ترتيب: الأكثر تصريحات ميتة أولًا (عمل ملموس أولًا)
plan.sort((a, b) => b.dead.length - a.dead.length || b.copies - a.copies);

const deadTotal = plan.reduce((n, p) => n + p.dead.length, 0);

if (JSON_OUT && !APPLY) {
  console.log(
    JSON.stringify(
      {
        groups: plan.length,
        deadDeclarations: deadTotal,
        skippedGroups,
        skippedContextSamples: [...skippedContexts].slice(0, 5),
        plan: plan.slice(0, 60).map((p) => ({
          selector: p.selector,
          ctx: p.ctx,
          copies: p.copies,
          files: p.files,
          dead: p.dead.length,
          sample: p.dead.slice(0, 3).map((d) => `${d.prop}: ${d.value} (${d.file})`),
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
    `css-dedupe: ${plan.length} سلوكًا مكرّرًا فيه تصريحات ميتة · ${deadTotal} تصريحًا بلا أثر (~${deadTotal} سطرًا)`,
  );
  console.log(`  · مجموعات متخطّاة للأمان (ملف بمكوّن/سياق خاص): ${skippedGroups}`);
  for (const p of plan.slice(0, 12)) {
    console.log(`  · ${p.selector} — ${p.copies} نسخ في ${p.files.length} ملف · ${p.dead.length} ميت`);
  }
  console.log('تقرير فقط — استخدم --apply للتنفيذ.');
  process.exit(0);
}

/* ── الإثبات: نأخذ بصمة القيم الفعّالة **قبل** أي تعديل، ثم نقارنها بعده ── */
function effectiveSnapshot() {
  const map = new Map();
  const ordered = walk(srcDir)
    .filter((f) => order.has(f))
    .sort((a, b) => order.get(a) - order.get(b));
  for (const abs of ordered) {
    const src = readFileSync(abs, 'utf8');
    for (const rule of parseCss(src)) {
      if (onlySel && rule.selector !== onlySel) continue;
      const base = `${rule.ctx}\u0000${rule.selector}\u0000`;
      for (const decl of ruleDeclarations(src, rule)) {
        const k = base + decl.name;
        const prev = map.get(k);
        if (!prev || decl.important || !prev.endsWith('|1')) {
          map.set(k, `${decl.value}|${decl.important ? 1 : 0}`);
        }
      }
    }
  }
  return map;
}

const beforeEff = effectiveSnapshot();

/** حذف القواعد التي صارت فارغة تمامًا بعد إزالة تصريحاتها (لا أثر لها). */
function pruneEmptyRules() {
  let pruned = 0;
  for (const abs of walk(srcDir)) {
    let src = readFileSync(abs, 'utf8');
    for (let pass = 0; pass < 3; pass++) {
      const empty = parseCss(src)
        .filter((r) => src.slice(r.bodyStart, r.bodyEnd).replace(/\/\*[\s\S]*?\*\//g, '').trim() === '')
        .map((r) => ({ start: src.lastIndexOf('{', r.bodyStart), end: r.bodyEnd + 1 }))
        .sort((a, b) => b.start - a.start);
      if (!empty.length) break;
      for (const e of empty) {
        let start = e.start;
        while (start > 0 && /[ \t]/.test(src[start - 1])) start--;
        const lineStart = src.lastIndexOf('\n', start - 1) + 1;
        const nl = src.indexOf('\n', e.end);
        const lineEnd = nl < 0 ? src.length : nl;
        if (src.slice(lineStart, start).trim() === '' && src.slice(e.end, lineEnd).trim() === '') {
          src = src.slice(0, lineStart) + src.slice(nl < 0 ? src.length : nl + 1);
        } else {
          src = src.slice(0, start) + src.slice(e.end);
        }
        pruned++;
      }
    }
    writeFileSync(abs, src);
  }
  return pruned;
}

/* ── التنفيذ ── */
const byFile = new Map();
for (const p of plan) {
  for (const d of p.dead) {
    if (!byFile.has(d.abs)) byFile.set(d.abs, []);
    byFile.get(d.abs).push(d);
  }
}

let removedCount = 0;
for (const [abs, list] of byFile) {
  let src = readFileSync(abs, 'utf8');
  // من النهاية للبداية حتى تبقى المواضع صحيحة
  list.sort((a, b) => b.start - a.start);
  for (const d of list) {
    const lineStart = src.lastIndexOf('\n', d.start - 1) + 1;
    const nl = src.indexOf('\n', d.end);
    const lineEnd = nl < 0 ? src.length : nl;
    if (src.slice(lineStart, d.start).trim() === '' && src.slice(d.end, lineEnd).trim() === '') {
      src = src.slice(0, lineStart) + src.slice(nl < 0 ? src.length : nl + 1);
    } else {
      let end = d.end;
      while (end < src.length && (src[end] === ' ' || src[end] === '\t')) end++;
      src = src.slice(0, d.start) + src.slice(end);
    }
    removedCount++;
  }
  writeFileSync(abs, src);
}

/* حذف القواعد الفارغة **اختياري** (--prune): آمن عند CSS سليم، لكن هذا المستودع
   فيه سلوكيات ملتصقة (فاصلة ناقصة) تجعل حذف `{}` يعيد ترتيب نص القواعد.
   القياس أثبت انحرافًا 615 قيمة → فالقيمة الافتراضية: لا. */
const prunedRules = argv.includes('--prune') ? pruneEmptyRules() : 0;
const afterEff = effectiveSnapshot();
const drift = [];
const predictable = new Set();
for (const p of plan) for (const d of p.dead) predictable.add(`${p.ctx}\u0000${p.selector}\u0000${d.prop}`);
for (const k of predictable) {
  if (beforeEff.get(k) !== afterEff.get(k)) drift.push({ k, expected: beforeEff.get(k), actual: afterEff.get(k) });
}

const broken = [];
for (const abs of walk(srcDir)) {
  const src = readFileSync(abs, 'utf8');
  const open = (src.match(/\{/g) || []).length;
  const close = (src.match(/\}/g) || []).length;
  if (open !== close) broken.push({ file: rel(abs), open, close });
}

console.log(`css-dedupe: حُذف ${removedCount} تصريحًا ميتًا من ${plan.length} سلوكًا مكرّرًا · ${prunedRules} قاعدة فارغة.`);
console.log(`  · القيم الفعّالة متطابقة: ${drift.length === 0 ? 'نعم ✓' : 'لا ✗'}`);
console.log(`  · أقواس متوازنة: ${broken.length === 0 ? 'نعم ✓' : 'لا ✗'}`);
for (const d of drift.slice(0, 10)) console.log(`    ! ${d.k.replaceAll('\u0000', ' | ')}: ${d.expected} → ${d.actual}`);
for (const b of broken) console.log(`    ! ${b.file}: ${b.open} '{' / ${b.close} '}'`);
process.exit(drift.length === 0 && broken.length === 0 ? 0 : 1);
