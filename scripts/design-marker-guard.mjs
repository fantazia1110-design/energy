/**
 * BRAVO — حارس علامات التصميم (design markers)
 * ------------------------------------------------------------------
 * يضمن أن أي كلاس `bravo-*` مستخدم في JSX له قاعدة CSS فعلية،
 * وأن كل قاعدة CSS لها مستخدم (أو عائلة معدّلات شرعية)،
 * وأن ملفات `_scratch*.css` المؤقتة لا تتسرّب إلى المستودع.
 *
 * التشغيل:
 *   node scripts/design-marker-guard.mjs
 *
 * لا يعدّل أي ملف. الأخطاء → exit 1، التحذيرات → exit 0.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const srcDir = path.join(root, 'src');

/* اسم العلامة: bravo-x-y (بدون شرطة بادئة، حتى لا تُلتقط الخصائص المخصّصة --bravo-*) */
const MARKER_RE = /(?<!-)\bbravo-[a-z0-9]+(?:-[a-z0-9]+)*/g;

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

function relative(file) {
  return path.relative(root, file).replaceAll('\\', '/');
}

/* إزالة تعليقات JS/CSS مع الحفاظ على أرقام الأسطر (نستبدل المحتوى بمسافات). */
function stripComments(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:])\/\/[^\n]*/g, (match, lead) => lead + ' '.repeat(match.length - lead.length));
}

function lineAt(text, index) {
  let line = 1;
  for (let i = 0; i < index; i += 1) if (text.charCodeAt(i) === 10) line += 1;
  return line;
}

/**
 * يستخرج نصوص className فقط من ملف TSX.
 * يتجاهل: id="" و list="" والنصوص العادية مثل 'bravo-design.json'.
 */
function extractClassExpressions(text) {
  const results = [];
  const needle = 'className';
  let cursor = 0;

  while ((cursor = text.indexOf(needle, cursor)) !== -1) {
    let i = cursor + needle.length;
    while (i < text.length && /\s/.test(text[i])) i += 1;
    /* يدعم className="..." في JSX و className: "..." في كائنات props المشتركة. */
    if (text[i] !== '=' && text[i] !== ':') {
      cursor = i;
      continue;
    }
    i += 1;
    while (i < text.length && /\s/.test(text[i])) i += 1;

    if (text[i] === '"' || text[i] === "'") {
      const quote = text[i];
      const end = text.indexOf(quote, i + 1);
      if (end === -1) break;
      results.push({ start: i + 1, body: text.slice(i + 1, end), at: i + 1 });
      cursor = end + 1;
      continue;
    }

    if (text[i] === '{') {
      let depth = 0;
      let j = i;
      for (; j < text.length; j += 1) {
        const ch = text[j];
        if (ch === '{') depth += 1;
        else if (ch === '}') {
          depth -= 1;
          if (depth === 0) break;
        }
      }
      results.push({ start: i + 1, body: text.slice(i + 1, j), at: i + 1 });
      cursor = j + 1;
      continue;
    }

    /* className={cond ? 'a' : 'b'} قد يأتي عبر متغيّر — نتخطّاه بهدوء. */
    cursor = i;
  }

  return results;
}

const files = walk(srcDir);
const tsxFiles = files.filter((f) => f.endsWith('.tsx'));
const cssFiles = files.filter((f) => f.endsWith('.css'));

/** كلاس → [{ file, line }] */
const usedInTsx = new Map();
/** كلاس → [{ file, line }] */
const definedInCss = new Map();

for (const file of tsxFiles) {
  const clean = stripComments(readFileSync(file, 'utf8'));
  for (const expression of extractClassExpressions(clean)) {
    for (const match of expression.body.matchAll(MARKER_RE)) {
      const marker = match[0];
      const line = lineAt(clean, expression.at + match.index);
      const list = usedInTsx.get(marker) ?? [];
      list.push({ file: relative(file), line });
      usedInTsx.set(marker, list);
    }
  }
}

for (const file of cssFiles) {
  const clean = stripComments(readFileSync(file, 'utf8'));
  const lines = clean.split(/\r?\n/);
  lines.forEach((line, index) => {
    for (const match of line.matchAll(/\.(bravo-[a-z0-9]+(?:-[a-z0-9]+)*)/g)) {
      const marker = match[1];
      const list = definedInCss.get(marker) ?? [];
      list.push({ file: relative(file), line: index + 1 });
      definedInCss.set(marker, list);
    }
  });
}

const errors = [];
const warnings = [];

/* كلاس له قاعدة، أو ينتمي لعائلة معدّلات: .marker-* / .marker--* */
function hasCss(marker) {
  if (definedInCss.has(marker)) return true;
  for (const name of definedInCss.keys()) {
    if (name.startsWith(`${marker}-`)) return true;
  }
  return false;
}

/* 1) كلاس مستخدم في TSX بدون قاعدة CSS = فقد بصري صامت */
for (const [marker, usages] of usedInTsx) {
  if (hasCss(marker)) continue;
  const where = usages.slice(0, 3).map((u) => `${u.file}:${u.line}`).join(', ');
  errors.push(`كلاس بدون قاعدة CSS: .${marker}  (${where}${usages.length > 3 ? ' …' : ''})`);
}

/* 2) قاعدة CSS بدون مستخدم = CSS ميت (تعديلات --modifier مستثناة) */
for (const [marker, defs] of definedInCss) {
  if (usedInTsx.has(marker)) continue;
  if (marker.includes('--')) {
    const base = marker.slice(0, marker.indexOf('--'));
    if (usedInTsx.has(base) || definedInCss.has(base)) continue;
  }
  /* عائلة معدّلات: يكفي أن يكون الأساس مستخدمًا */
  const familyBase = [...usedInTsx.keys()].some((used) => marker.startsWith(`${used}-`));
  if (familyBase) continue;

  const where = defs.slice(0, 3).map((d) => `${d.file}:${d.line}`).join(', ');
  warnings.push(`قاعدة CSS بدون مستخدم: .${marker}  (${where})`);
}

/* 3) ملفات scratch مؤقتة ممنوعة في المستودع */
const scratch = files.filter((f) => /(^|[\\/])_scratch[^\\/]*\.css$/i.test(f));
for (const file of scratch) {
  errors.push(`ملف scratch ممنوع في المستودع: ${relative(file)} — ادمجه في motion.css ثم احذفه.`);
}

process.stdout.write(
  `[design-markers] tsx=${usedInTsx.size} css=${definedInCss.size} errors=${errors.length} warnings=${warnings.length}\n`,
);
for (const message of errors) process.stdout.write(`  ✗ ${message}\n`);
for (const message of warnings.slice(0, 30)) process.stdout.write(`  ! ${message}\n`);
if (warnings.length > 30) process.stdout.write(`  ! … و${warnings.length - 30} تحذيرًا آخر\n`);

if (errors.length) {
  process.stdout.write('[design-markers] فشل: أصلح الأخطاء أعلاه.\n');
  process.exitCode = 1;
} else {
  process.stdout.write('[design-markers] نجاح: كل العلامات موصولة بقواعد CSS.\n');
}
