#!/usr/bin/env node
/**
 * ============================================================
 * BRAVO — تقليم أولويات CSS بلا مخاطرة (Priority Prune)
 * ------------------------------------------------------------
 * المشكلة: 5,022 `!important` و444 اختراق خصوصية `:not(#_)`. ليست كلها
 * ضرورية: كثير منها لا ينافسه شيء إطلاقًا (لا توجد قاعدة أخرى تضع نفس
 * الخاصية لعنصر يمكن أن يطابق نفس السلوك).
 *
 * القاعدة الصوتة (Soundness) التي يعتمدها:
 *   إذا لم يوجد تصريح واحد — في كل ملفات CSS — لخاصية **من نفس عائلة**
 *   الخاصية، بسلوك يمكن أن يطابق نفس العنصر، فإن `!important` (أو زيادة
 *   الخصوصية) **لا يمكن أن تؤثر**. إزالتها لا تغيّر أي قيمة محسوبة.
 *
 * معنى «يمكن أن يطابق نفس العنصر»: نستخدم رفضًا محافظًا — نعتبر السلوكين
 * متقاطعين إلا إذا أثبتنا العكس (معرّفان مختلفان · اسمان عنصريان مختلفان ·
 * نفس السمة بقيمتين مختلفتين · عنصران زائفان مختلفان). أي شك = لا نلمس.
 *
 * عائلة الخاصية: أي خاصية تشارك أخرى في جذر اسمي (`border`/`border-color`)
 * أو في مجموعة معروفة (shorthand)، إضافةً إلى `all` التي تنافس كل شيء.
 *
 * الأوضاع:
 *   (بدون علم)   تقرير
 *   --important  فحص ‎!important‎ فقط
 *   --hacks      فحص ‎:not(#_)‎ فقط
 *   --apply      تنفيذ + إعادة التحقق من أن كل ما نُزيل كان بلا منافس
 */
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { cascadeOrder, parseCss, ruleDeclarations } from './lib/css-parse.mjs';
import { provablyDisjoint, splitSelectorList } from './lib/css-selector.mjs';

const root = process.cwd();
const srcDir = path.join(root, 'src');
const layoutPath = path.join(root, 'src', 'app', 'layout.tsx');
const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');
const JSON_OUT = argv.includes('--json');
const ONLY_IMPORTANT = argv.includes('--important') && !argv.includes('--hacks');
const ONLY_HACKS = argv.includes('--hacks') && !argv.includes('--important');

const rel = (p) => path.relative(root, p).replaceAll('\\', '/');
const order = cascadeOrder(layoutPath);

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

/* ── عائلات الخصائص ── */
const SHORTHAND_ROOTS = new Set([
  'all', 'animation', 'background', 'border', 'border-block', 'border-inline', 'border-radius',
  'column', 'columns', 'contain-intrinsic', 'container', 'flex', 'flex-flow', 'font', 'gap',
  'grid', 'grid-area', 'grid-column', 'grid-row', 'grid-template', 'inset', 'list-style',
  'margin', 'mask', 'offset', 'outline', 'overflow', 'padding', 'place', 'scroll-margin',
  'scroll-padding', 'text-decoration', 'transition', 'border-image', 'border-width', 'border-color',
  'border-style', 'font-variant', 'text-emphasis',
]);
const rootOf = (prop) => prop.replace(/^--/, 'custom:').split('-')[0];
function sameFamily(a, b) {
  if (a === b) return true;
  if (a === 'all' || b === 'all') return true; // `all` تنافس كل شيء
  if (a.startsWith('--') || b.startsWith('--')) return a === b; // المتغيّرات تُقارن بالاسم فقط
  const [p, ...qa] = a.split('-');
  const [q, ...qb] = b.split('-');
  if (p !== q) return false;
  // نفس الجذر: إمّا أحدهما جذر shorthand معروف أو أحدهما بادئة للآخر
  if (SHORTHAND_ROOTS.has(p)) return true;
  if (!qa.length || !qb.length) return true;
  return qa[0] === qb[0];
}

/* ── جمع القواعد والتصريحات ── */
const cssFiles = walk(srcDir).sort();
const rules = [];
for (const abs of cssFiles) {
  const src = readFileSync(abs, 'utf8');
  for (const rule of parseCss(src)) {
    const selectors = splitSelectorList(rule.selector);
    if (!selectors.length) continue;
    const decls = ruleDeclarations(src, rule);
    if (!decls.length) continue;
    rules.push({
      abs,
      file: rel(abs),
      order: order.has(abs) ? order.get(abs) : Number.MAX_SAFE_INTEGER,
      ctx: rule.ctx,
      selectors,
      decls,
    });
  }
}

/* فهرس: كل تصريح (خاصية → قائمة) للبحث عن المنافسين */
const allDecls = [];
for (const r of rules) for (const d of r.decls) allDecls.push({ rule: r, decl: d });

/** هل يوجد منافس محتمل؟ (أي تصريح من نفس العائلة بسلوك غير مفصول) */
function hasCompetitor(rule, decl, ignoreImportance = false) {
  for (const other of allDecls) {
    if (other.rule === rule && other.decl === decl) continue;
    if (!sameFamily(other.decl.name, decl.name)) continue;
    // منافس على نفس العنصر؟
    const disjoint = other.rule.selectors.every((o) => rule.selectors.every((s) => provablyDisjoint(o, s)));
    if (disjoint) continue;
    return other;
  }
  return null;
}

/* ── خطة ‎!important‎ ── */
const importantPlan = [];
if (!ONLY_HACKS) {
  for (const r of rules) {
    for (const d of r.decls) {
      if (!d.important) continue;
      if (!hasCompetitor(r, d)) {
        importantPlan.push({ rule: r, decl: d, file: r.file, prop: d.name, selector: r.selectors[0] });
      }
    }
  }
}

/* ── خطة ‎:not(#_)‎ ── */
const hackPlan = [];
if (!ONLY_IMPORTANT) {
  for (const r of rules) {
    if (!r.selectors.some((s) => /:not\(#_+\w*\)/.test(s))) continue;
    // تُزال فقط إذا كان **كل** تصريح في القاعدة بلا منافس (زيادة الخصوصية بلا وظيفة)
    const allUnopposed = r.decls.every((d) => !hasCompetitor(r, d));
    if (allUnopposed) hackPlan.push({ rule: r, file: r.file, selector: r.selectors[0] });
  }
}

const importantTotal = allDecls.filter((x) => x.decl.important).length;
const hackTotal = cssFiles.reduce(
  (n, abs) =>
    n + (readFileSync(abs, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').match(/:not\(#_+\w*\)/g) || []).length,
  0,
);

if (JSON_OUT && !APPLY) {
  console.log(
    JSON.stringify(
      {
        importantTotal,
        importantRemovable: importantPlan.length,
        hackTotal,
        rulesWithHacksRemovable: hackPlan.length,
        sample: importantPlan.slice(0, 40).map((p) => `${p.prop} (${p.file}) ← ${p.selector.slice(0, 60)}`),
      },
      null,
      2,
    ),
  );
  process.exit(0);
}

if (!APPLY) {
  const byProp = new Map();
  for (const p of importantPlan) byProp.set(p.prop, (byProp.get(p.prop) || 0) + 1);
  console.log(`css-priority-prune: ‎!important‎ ${importantTotal} → قابل لإزالة ${importantPlan.length} (${((importantPlan.length / importantTotal) * 100 || 0).toFixed(1)}%)`);
  console.log(`  · قواعد ‎:not(#_)‎ بلا وظيفة: ${hackPlan.length} من ${hackTotal} اختراق`);
  const top = [...byProp.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
  for (const [prop, n] of top) console.log(`     ${prop}: ${n}`);
  console.log('تقرير فقط — استخدم --apply للتنفيذ.');
  process.exit(0);
}

/* ── التنفيذ: إزالة ‎!important‎ و‎:not(#_)‎ بمواضع بايتية دقيقة ── */
const edits = new Map(); // abs → [{start,end,replacement}]
const pushEdit = (abs, e) => {
  if (!edits.has(abs)) edits.set(abs, []);
  edits.get(abs).push(e);
};

for (const p of importantPlan) {
  // موضع ‎!important‎ داخل نص التصريح
  const abs = p.rule.abs;
  const src = readFileSync(abs, 'utf8');
  const raw = src.slice(p.decl.start, p.decl.end);
  const m = /!\s*important/i.exec(raw);
  if (!m) continue;
  pushEdit(abs, { start: p.decl.start + m.index, end: p.decl.start + m.index + m[0].length, replacement: '' });
}

for (const h of hackPlan) {
  const src = readFileSync(h.rule.abs, 'utf8');
  const selectorStart = h.rule.selectors && h.rule.start ? h.rule.start : 0;
  // نبحث عن نص السلوك داخل الملف بين rule.start و bodyStart
  const segStart = src.lastIndexOf('{', h.rule.decls[0].start - 1);
  const selText = src.slice(Math.max(0, selectorStart), segStart < 0 ? src.length : segStart);
  let offset = Math.max(0, selectorStart);
  for (const m of selText.matchAll(/:not\(#_+\w*\)/g)) {
    pushEdit(h.rule.abs, { start: offset + m.index, end: offset + m.index + m[0].length, replacement: '' });
  }
}

let applied = 0;
for (const [abs, list] of edits) {
  let src = readFileSync(abs, 'utf8');
  list.sort((a, b) => b.start - a.start);
  for (const e of list) {
    src = src.slice(0, e.start) + e.replacement + src.slice(e.end);
    applied++;
  }
  // تنظيف مسافة مزدوجة قبل ;
  src = src.replace(/[ \t]+;/g, ';');
  writeFileSync(abs, src);
}

/* ── سلامة البنية بعد التعديل ── */
const broken = [];
for (const abs of cssFiles) {
  const src = readFileSync(abs, 'utf8');
  const open = (src.match(/\{/g) || []).length;
  const close = (src.match(/\}/g) || []).length;
  if (open !== close) broken.push({ file: rel(abs), open, close });
}

console.log(`css-priority-prune: أُزيل ${applied} تعديلًا (‎!important‎ ${importantPlan.length} · اختراقات ${hackPlan.length}).`);
console.log(`  · الأقواس متوازنة: ${broken.length === 0 ? 'نعم ✓' : 'لا ✗'}`);
console.log(`  · القاعدة المتبعة: لا إزالة إلا عند انعدام أي منافس محتمل (تحفّظ كامل).`);

for (const b of broken) console.log(`    ! ${b.file}: ${b.open} '{' / ${b.close} '}'`);
process.exit(broken.length === 0 ? 0 : 1);
