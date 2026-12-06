// ============================================================
// BRAVO — مقياس حل الألوان (Color Resolve Check)
// ------------------------------------------------------------
// الغرض: إثبات إن أي إعادة تنظيم للتوكنات ما غيّرتش ولا قيمة لون واحدة.
// بيقرأ كل تعريفات المتغيرات في src/**/*.css، بيحل كل var() لآخر قيمة
// حرفية، وبيطلّع ملف JSON فيه: كل توكن وقيمته النهائية، وعدد الألوان
// الخام وعدد !important.
//
// ترتيب «آخر تعريف» = ترتيب الشلال الحقيقي من src/app/layout.tsx (بما فيه
// @import الداخلي) وبعده ملفات CSS اللي بتُستورد من المكوّنات — يعني النتيجة
// هي قيمة المتصفح الفعلية، مش ترتيب أبجدي للملفات.
//
// الاستخدام:
//   node scripts/color-resolve-check.mjs --out scripts/color-resolve-baseline.json
//   node scripts/color-resolve-check.mjs --compare scripts/color-resolve-baseline.json
//
// --compare بيرجع كود خروج 1 لو في أي قيمة اتغيرت، أو لو عدد الألوان الخام
// زاد، أو لو عدد !important زاد.
// ============================================================
import fs from 'fs';
import path from 'path';
import { cascadeOrder } from './lib/css-parse.mjs';

const SRC = 'src';
const RAW_COLOR = /#[0-9a-fA-F]{3,8}\b|rgba?\(\s*\d|hsla?\(\s*\d|oklch\(\s*\d/g;

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (['node_modules', '.next', 'out', '.git'].includes(e.name)) continue;
      walk(p, out);
    } else if (e.name.endsWith('.css')) out.push(p);
  }
  return out;
}

/**
 * ترتيب الملفات = **ترتيب الشلال الحقيقي** (layout.tsx + @import الداخلي)، مش
 * ترتيب أبجدي. أي ملف مش داخل شلال الـlayout (زي ستايل شاشة يُستورد من مكوّن)
 * بيتحسب بعده، لأن Next بيحمّل CSS المكوّنات بعد CSS الـlayout.
 * ده يخلّي «آخر تعريف بيفوز» مطابق لما المتصفح بيعمله فعلًا.
 */
function cascadeRankedFiles() {
  const order = cascadeOrder(path.join('src', 'app', 'layout.tsx'));
  const rank = new Map();
  let i = 0;
  for (const [abs] of [...order.entries()].sort((a, b) => a[1] - b[1])) {
    rank.set(path.relative(process.cwd(), abs).replaceAll('\\', '/'), i++);
  }
  return { rank, size: i };
}
const { rank, size: cascadeSize } = cascadeRankedFiles();
const files = walk(SRC).sort((a, b) => {
  const ra = rank.get(a) ?? cascadeSize;
  const rb = rank.get(b) ?? cascadeSize;
  return ra - rb || (a < b ? -1 : a > b ? 1 : 0);
});
const defs = new Map(); // token -> [{ file, raw }]
let rawColors = 0;
let important = 0;
const perFile = {};

for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  const fileRaw = (text.match(RAW_COLOR) || []).length;
  rawColors += fileRaw;
  if (fileRaw) perFile[file] = fileRaw;
  important += (text.match(/!important/g) || []).length;
  for (const m of text.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;{}]+);/g)) {
    const token = m[1];
    const raw = m[2].trim();
    if (!defs.has(token)) defs.set(token, []);
    defs.get(token).push({ file, raw });
  }
}

// آخر تعريف بيفوز عند الحل — بترتيب الشلال الحقيقي المحسوب فوق.
const lastValue = new Map();
for (const [token, list] of defs) lastValue.set(token, list[list.length - 1].raw);

function normalise(value) {
  // مسافات داخل القيمة مش معنى: rgba(0, 0, 0, 0.3) هي نفسها rgba(0,0,0,0.3).
  return typeof value === 'string' ? value.replace(/\s+/g, '') : value;
}

function resolve(value, depth = 0) {
  if (depth > 12 || !value.includes('var(')) return value;
  let out = '';
  let i = 0;
  while (i < value.length) {
    const at = value.indexOf('var(', i);
    if (at === -1) { out += value.slice(i); break; }
    out += value.slice(i, at);
    let d = 0, j = at + 3;
    for (; j < value.length; j++) {
      if (value[j] === '(') d++;
      else if (value[j] === ')') { d--; if (d === 0) break; }
    }
    if (j >= value.length) { out += value.slice(at); break; }
    const inner = value.slice(at + 4, j);
    let dd = 0, comma = -1;
    for (let k = 0; k < inner.length; k++) {
      const c = inner[k];
      if (c === '(') dd++;
      else if (c === ')') dd--;
      else if (c === ',' && dd === 0) { comma = k; break; }
    }
    const name = (comma === -1 ? inner : inner.slice(0, comma)).trim();
    const fallback = comma === -1 ? undefined : inner.slice(comma + 1).trim();
    const v = lastValue.get(name);
    if (v !== undefined) out += resolve(v, depth + 1);
    else if (fallback !== undefined) out += resolve(fallback, depth + 1);
    else out += value.slice(at, j + 1);
    i = j + 1;
  }
  return out;
}

const tokens = {};
for (const [token, list] of [...defs].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  const resolved = [...new Set(list.map((d) => normalise(resolve(d.raw))))].sort();
  tokens[token] = resolved.length === 1 ? resolved[0] : resolved;
}

const snapshot = {
  note: 'BRAVO colour resolver snapshot — compare with --compare, never hand-edit',
  files: files.length,
  definitions: [...defs.values()].reduce((n, l) => n + l.length, 0),
  rawColorLiterals: rawColors,
  importantDeclarations: important,
  perFile,
  tokens,
};

const args = process.argv.slice(2);
const outIdx = args.indexOf('--out');
const cmpIdx = args.indexOf('--compare');

if (cmpIdx !== -1) {
  const basePath = args[cmpIdx + 1];
  if (!basePath || !fs.existsSync(basePath)) {
    console.error(`✖ مفيش ملف أساس: ${basePath}`);
    process.exit(2);
  }
  const base = JSON.parse(fs.readFileSync(basePath, 'utf8'));
  const changes = [];
  const removed = [];
  const added = [];
  const names = new Set([...Object.keys(base.tokens || {}), ...Object.keys(tokens)]);
  for (const name of [...names].sort()) {
    const inBase = Object.prototype.hasOwnProperty.call(base.tokens || {}, name);
    const inNow = Object.prototype.hasOwnProperty.call(tokens, name);
    if (!inBase && inNow) { added.push(name); continue; }
    if (inBase && !inNow) { removed.push(name); continue; }
    const a = JSON.stringify(base.tokens[name]);
    const b = JSON.stringify(tokens[name]);
    if (a !== b) changes.push({ token: name, before: base.tokens[name], after: tokens[name] });
  }
  const budgetPath = 'scripts/color-source-budget.json';
  const budgetProblems = [];
  if (fs.existsSync(budgetPath)) {
    const budget = JSON.parse(fs.readFileSync(budgetPath, 'utf8'));
    for (const [file, count] of Object.entries(perFile)) {
      const allowed = budget[file];
      if (allowed === undefined) budgetProblems.push(`ملف جديد فيه لون خام: ${file} (${count})`);
      else if (count > allowed) budgetProblems.push(`${file}: ${allowed} -> ${count} لون خام`);
    }
  }
  const problems = [];
  if (added.length) console.log(`+ ${added.length} توكن جديد (مش تغيير قيمة)`);
  if (removed.length) problems.push(`${removed.length} توكن اتشال`);
  if (changes.length) problems.push(`${changes.length} توكن اتغيرت قيمته`);
  if (budgetProblems.length) problems.push(...budgetProblems);
  if (snapshot.rawColorLiterals > base.rawColorLiterals) problems.push(`الألوان الخام زادت: ${base.rawColorLiterals} -> ${snapshot.rawColorLiterals}`);
  if (snapshot.importantDeclarations > base.importantDeclarations) problems.push(`!important زاد: ${base.importantDeclarations} -> ${snapshot.importantDeclarations}`);
  for (const c of changes.slice(0, 25)) console.error(`  ${c.token}: ${JSON.stringify(c.before)} -> ${JSON.stringify(c.after)}`);
  if (changes.length > 25) console.error(`  … و${changes.length - 25} غيرهم`);
  console.log(`توكنات: ${Object.keys(tokens).length} | ألوان خام: ${snapshot.rawColorLiterals} (الأساس ${base.rawColorLiterals}) | !important: ${snapshot.importantDeclarations} (الأساس ${base.importantDeclarations})`);
  if (problems.length) {
    console.error(`✖ color-resolve: ${problems.join(' / ')}`);
    process.exit(1);
  }
  console.log('✓ color-resolve: ولا قيمة لون اتغيرت، ومفيش زيادة في الخام أو !important');
  process.exit(0);
}

const budgetIdx = args.indexOf('--out-budget');
if (budgetIdx !== -1) {
  const out = args[budgetIdx + 1];
  if (!out) { console.error('✖ --out-budget محتاج مسار'); process.exit(2); }
  fs.writeFileSync(out, JSON.stringify(Object.fromEntries(Object.entries(perFile).sort()), null, 2) + '\n');
  console.log(`✓ اتكتب ${out}: ${Object.keys(perFile).length} ملف فيه لون خام، ${rawColors} لون`);
  process.exit(0);
}

if (outIdx !== -1) {
  const out = args[outIdx + 1];
  if (!out) {
    console.error('✖ --out محتاج مسار');
    process.exit(2);
  }
  fs.writeFileSync(out, JSON.stringify(snapshot, null, 2) + '\n');
  console.log(`✓ اتكتب ${out}: ${snapshot.files} ملف، ${snapshot.definitions} تعريف، ${Object.keys(tokens).length} توكن، ${snapshot.rawColorLiterals} لون خام، ${snapshot.importantDeclarations} !important`);
  process.exit(0);
}

console.log(`ملفات: ${snapshot.files} | تعريفات: ${snapshot.definitions} | توكنات: ${Object.keys(tokens).length} | ألوان خام: ${snapshot.rawColorLiterals} | !important: ${snapshot.importantDeclarations}`);
