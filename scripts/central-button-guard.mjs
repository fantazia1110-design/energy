/**
 * BRAVO ERP — حارس الأزرار المركزية.
 *
 * يمنع الأشكال اليدوية للأزرار/البطاقات ويُبقي كل تنسيق في المصادر المركزية:
 *   1) variant="ghost" على HeaderActionButton مسموح فقط بالعدد المجمّد في الـ baseline.
 *   2) كلاسات الأشكال المباشرة (hdr-action-btn / bravo-stat-card /
 *      bravo-quick-action / btn ) ممنوعة خارج src/design.
 *   3) className أو style مباشران على HeaderActionButton ممنوعان خارج src/design.
 *
 * التشغيل: node scripts/central-button-guard.mjs
 * لا يعدّل أي ملف. المخالفات → exit 1، السلامة → exit 0، خطأ إعداد → exit 2.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const calibrate = argv.includes('--calibrate');

const root = process.cwd();
const srcDir = path.join(root, 'src');
const baselinePath = path.join(root, 'scripts', 'central-button-baseline.json');
/* أشكال ممنوعة Outside src/design؛ المطابقة بالكلمة الكاملة عشان
   className="btn" أو {'btn'} ما يفوّتش، وتُفحص على كل وسوم JSX. */
const RAW_MARKERS = [
  { name: 'hdr-action-btn', test: /hdr-action-btn/ },
  { name: 'bravo-stat-card', test: /bravo-stat-card/ },
  { name: 'bravo-quick-action', test: /bravo-quick-action/ },
  { name: 'btn-back', test: /(?:^|[\s'"`])btn-back(?=[\s'"`]|$)/ },
  { name: 'btn-save', test: /(?:^|[\s'"`])btn-save(?=[\s'"`]|$)/ },
  { name: 'rm-action-btn', test: /(?:^|[\s'"`])rm-action-btn(?=[\s'"`]|$)/ },
  { name: 'pp-pres-bar-btn', test: /(?:^|[\s'"`])pp-pres-bar-btn(?=[\s'"`]|$)/ },
  { name: 'hw-btn', test: /(?:^|[\s'"`])hw-btn(?=[\s'"`]|$)/ },
  { name: 'btn', test: /(?:^|[\s'"`])btn(?=[\s'"`]|$)/ },
];

const rel = (file) => path.relative(root, file).replaceAll('\\', '/');
const lineAt = (text, index) => {
  let line = 1;
  for (let i = 0; i < index; i += 1) if (text.charCodeAt(i) === 10) line += 1;
  return line;
};

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

/* إزالة التعليقات مع الحفاظ على أرقام الأسطر، حتى لا نُحصي كودًا معطّلًا. */
function stripComments(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:])\/\/[^\n]*/g, (match, lead) => lead + ' '.repeat(match.length - lead.length));
}

/* نهاية مجموعة {...} بدءًا من الفتاحة، مع تجاهل الأقواس داخل النصوص. */
function skipBalanced(text, start) {
  let depth = 0;
  let quote = null;
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return text.length;
}

/* وسوم JSX الافتتاحية فقط؛ [{ name, body, at }]. */
function jsxTags(text) {
  const tags = [];
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] !== '<') continue;
    const match = /^<([A-Za-z][\w.:-]*)/.exec(text.slice(i, i + 80));
    if (!match) continue;
    let j = i + 1 + match[1].length;
    let brace = 0;
    let quote = null;
    for (; j < text.length; j += 1) {
      const ch = text[j];
      if (quote) {
        if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
      if (ch === '{') { brace += 1; continue; }
      if (ch === '}') { brace = Math.max(0, brace - 1); continue; }
      if (ch === '>' && brace === 0) { j += 1; break; }
    }
    tags.push({ name: match[1], body: text.slice(i, j), at: i });
    /* لا نتخطّى الوسم: قد يحتوي تعبير prop على وسوم JSX متداخلة. */
  }
  return tags;
}

/* الخصائص على مستوى الوسم فقط؛ لا ننظر داخل تعابير icon={...} مثلًا. */
function attributes(body) {
  const attrs = new Map();
  let i = 1;
  while (i < body.length && body[i] !== '>') {
    if (/\s/.test(body[i]) || body[i] === '/') { i += 1; continue; }
    if (body[i] === '{') { i = skipBalanced(body, i); continue; }
    const nameMatch = /^[A-Za-z_][\w:.-]*/.exec(body.slice(i));
    if (!nameMatch) { i += 1; continue; }
    const name = nameMatch[0];
    i += name.length;
    while (i < body.length && /\s/.test(body[i])) i += 1;
    if (body[i] !== '=') {
      attrs.set(name, { value: '', raw: name });
      continue;
    }
    i += 1;
    while (i < body.length && /\s/.test(body[i])) i += 1;
    const start = i;
    if (body[i] === '"' || body[i] === "'") {
      const quote = body[i];
      i += 1;
      while (i < body.length && body[i] !== quote) i += 1;
      const end = i;
      if (i < body.length) i += 1;
      attrs.set(name, { value: body.slice(start + 1, end), raw: body.slice(start, i) });
    } else if (body[i] === '{') {
      i = skipBalanced(body, i);
      attrs.set(name, { value: '', raw: body.slice(start, i) });
    } else {
      while (i < body.length && !/[\s>]/.test(body[i])) i += 1;
      attrs.set(name, { value: body.slice(start, i), raw: body.slice(start, i) });
    }
  }
  return attrs;
}

function normalizeVariant(raw) {
  let value = raw.slice(raw.indexOf('=') + 1).trim();
  if (value.startsWith('{') && value.endsWith('}')) value = value.slice(1, -1).trim();
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    value = value.slice(1, -1);
  }
  return value.trim();
}

function loadBaseline() {
  const parsed = JSON.parse(readFileSync(baselinePath, 'utf8').replace(/\r\n/g, '\n'));
  if (parsed?.version !== 1 || !parsed.rules || typeof parsed.rules !== 'object') {
    throw new Error('صيغة ملف الأساس غير صالحة');
  }
  for (const key of ['ghostVariant', 'rawShapeClasses', 'headerInlineProps']) {
    if (!parsed.rules[key] || typeof parsed.rules[key] !== 'object' || Array.isArray(parsed.rules[key])) {
      throw new Error(`قاعدة الأساس مفقودة: ${key}`);
    }
  }
  return parsed.rules;
}

/* الإدخالات القديمة المسموح بها:File -> Marker -> عدد ثابت.
   لا تُضاف إدخالات جديدة؛ أي ملف أو زيادة تُرفض. */
function allowedRawCount(baselineRaw, file, marker) {
  const perFile = baselineRaw[file];
  if (!perFile || typeof perFile !== 'object' || Array.isArray(perFile)) return 0;
  return Math.max(0, Number(perFile[marker]) || 0);
}

if (!existsSync(srcDir)) {
  process.stdout.write('[buttons-guard] خطأ: مجلد src/ غير موجود.\n');
  process.exit(2);
}

let baseline;
try {
  baseline = loadBaseline();
} catch (error) {
  process.stdout.write(`[buttons-guard] خطأ في الإعداد: ${error.message}\n`);
  process.exit(2);
}

const files = walk(srcDir)
  .filter((file) => file.endsWith('.tsx'))
  .map(rel)
  .filter((file) => !file.startsWith('src/design/'))
  .sort();

const findings = [];
const ghostByFile = new Map();
const rawSeen = new Map();
let allowedGhost = 0;

for (const file of files) {
  const text = stripComments(readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n'));
  const ghosts = [];

  for (const tag of jsxTags(text)) {
    const attrs = attributes(tag.body);
    const line = lineAt(text, tag.at);

    if (tag.name === 'HeaderActionButton') {
      const variant = attrs.get('variant');
      if (variant && normalizeVariant(variant.raw) === 'ghost') ghosts.push(line);
      if (attrs.has('className') || attrs.has('style')) {
        findings.push({ type: 'inline', file, line, message: 'تنسيق مباشر على HeaderActionButton' });
      }
    } else {
      const className = attrs.get('className');
      if (className) {
        const marker = RAW_MARKERS.find((item) => item.test.test(className.raw));
        if (marker) {
          const key = `${file}|${marker.name}`;
          rawSeen.set(key, (rawSeen.get(key) || 0) + 1);
          if (rawSeen.get(key) > allowedRawCount(baseline.rawShapeClasses, file, marker.name)) {
            findings.push({ type: 'raw', file, line, message: `كلاس يدوي إضافي .${marker.name}` });
          }
        }
      }
    }
  }

  if (ghosts.length) ghostByFile.set(file, ghosts);
}

for (const [file, lines] of [...ghostByFile].sort(([a], [b]) => a.localeCompare(b))) {
  const allowed = Math.max(0, Number(baseline.ghostVariant[file]) || 0);
  allowedGhost += allowed;
  for (const line of lines.slice(allowed)) {
    findings.push({ type: 'ghost', file, line, message: `زر ghost غير مسموح (المسموح: ${allowed})` });
  }
}

findings.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.type.localeCompare(b.type));

if (calibrate) {
  const rawShapeClasses = {};
  for (const [key, count] of [...rawSeen].sort(([a], [b]) => a.localeCompare(b))) {
    const [file, marker] = key.split('|');
    (rawShapeClasses[file] ??= {})[marker] = count;
  }
  const ghostVariant = {};
  for (const [file, lines] of ghostByFile) ghostVariant[file] = lines.length;
  const next = {
    version: 1,
    note: 'استثناءات موروثة فقط؛ لا تُضف إدخالات جديدة. التنسيق المباشر على HeaderActionButton ممنوع بلا استثناءات (headerInlineProps يبقى فارغاً).',
    rules: { ghostVariant, rawShapeClasses, headerInlineProps: {} },
  };
  writeFileSync(baselinePath, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  process.stdout.write(`[buttons-guard] معايرة: ${Object.keys(rawShapeClasses).length} ملفات أشكال يدوية، ${Object.keys(ghostVariant).length} ملفات ghost.\n`);
  process.exit(0);
}

process.stdout.write(`[buttons-guard] فحص ${files.length} ملف tsx خارج src/design.\n`);
for (const finding of findings) {
  process.stdout.write(`  ✗ ${finding.message}: ${finding.file}:${finding.line}\n`);
}

const ghost = findings.filter((f) => f.type === 'ghost').length;
const raw = findings.filter((f) => f.type === 'raw').length;
const inline = findings.filter((f) => f.type === 'inline').length;

if (findings.length) {
  process.stdout.write(`[buttons-guard] النتيجة: فشل — ${findings.length} مخالفة (ghost: ${ghost}، أشكال يدوية: ${raw}، تنسيق مباشر: ${inline}).\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(`[buttons-guard] النتيجة: نجاح — صفر مخالفات (ghost مسموح: ${allowedGhost}).\n`);
}
