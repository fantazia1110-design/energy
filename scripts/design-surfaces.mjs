/**
 * BRAVO — ميزانية أسطح التصميم (design surfaces ratchet)
 * ------------------------------------------------------------------
 * الهدف: منع أي شاشة قديمة من إضافة عناصر HTML/أنماط يدوية جديدة،
 * وإجبار أي كود جديد على استخدام طبقة src/design.
 *
 * القاعدة:
 *   1) أي ملف غير مسجَّل في scripts/design-surfaces.json يجب أن يكون نظيفًا
 *      (صفر عناصر HTML خام، صفر style={{…}}، صفر ألوان hex/rgba).
 *   2) أي ملف مسجَّل لا يجوز أن يتجاوز أرقامه المحفوظة (الميزانية تنقص فقط).
 *
 * التشغيل:
 *   node scripts/design-surfaces.mjs            # تقرير فقط
 *   node scripts/design-surfaces.mjs --ratchet   # يفشل عند أي زيادة (بوابة CI)
 *   node scripts/design-surfaces.mjs --update    # يخفض الميزانية للوضع الحالي
 *
 * لا يعدّل أي كود. `--update` يعدّل ملف الميزانية فقط.
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const srcDir = path.join(root, 'src');
const budgetPath = path.join(root, 'scripts', 'design-surfaces.json');
const ratchet = process.argv.includes('--ratchet');
const update = process.argv.includes('--update');

/** الطبقة المركزية مستثناة: هي المصدر المسموح للأنماط والعناصر الخام. */
const EXEMPT_PREFIXES = ['src/design/'];
/** ملفات توليد/أدوات لا تُحسب. */
const EXEMPT_FILES = new Set([
  'src/app/globals.css',
  // التنفيذ المرجعي الوحيد للجدول — يُستهلك عبر src/design/primitives/Table.
  'src/components/ui/DataTable.tsx',
  // التنفيذ المرجعي الوحيد للحقل ذاتي التمدد — يُستهلك عبر هذا المسار.
  'src/components/ui/AutoGrowTextarea.tsx',
  // مولّد HTML نصّي لملف عرض التسعير المطبوع (لا JSX) — مصدره الوحيد.
  'src/lib/pricing-deck.ts',
]);

const RAW_TAGS = 'input|select|textarea|button|table|thead|tbody|tr|th|td';
const TAG_RE = new RegExp(`<(${RAW_TAGS})\\b`, 'g');
const STYLE_RE = /style=\{\{/g;
const HEX_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\(/g;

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

function count(re, text) {
  re.lastIndex = 0;
  let total = 0;
  while (re.exec(text)) total += 1;
  return total;
}

const files = walk(srcDir).filter((file) => /\.(tsx?|jsx?)$/.test(file));
const measured = new Map();

for (const file of files) {
  const rel = relative(file);
  if (EXEMPT_PREFIXES.some((prefix) => rel.startsWith(prefix)) || EXEMPT_FILES.has(rel)) continue;
  const content = readFileSync(file, 'utf8');
  const entry = {
    rawControls: count(TAG_RE, content),
    inlineStyles: count(STYLE_RE, content),
    hexLiterals: count(HEX_RE, content),
  };
  if (entry.rawControls || entry.inlineStyles || entry.hexLiterals) measured.set(rel, entry);
}

const previous = existsSync(budgetPath) ? JSON.parse(readFileSync(budgetPath, 'utf8')) : { files: {} };
const budget = previous.files ?? {};

const findings = [];
const gains = [];

for (const [file, entry] of measured) {
  const allowed = budget[file];
  if (!allowed) {
    findings.push(`ملف غير مسجَّل يستخدم أسطحًا يدوية: ${file} ${JSON.stringify(entry)} — استخدم مكوّنات src/design أو سجّل الملف في الميزانية.`);
    continue;
  }
  for (const key of ['rawControls', 'inlineStyles', 'hexLiterals']) {
    if (entry[key] > (allowed[key] ?? 0)) {
      findings.push(`${file}: ${key} زاد إلى ${entry[key]} (الميزانية ${allowed[key] ?? 0}).`);
    }
  }
}

for (const [file, allowed] of Object.entries(budget)) {
  if (!measured.has(file)) gains.push(`${file}: أُفرغ تمامًا (${JSON.stringify(allowed)}) — احذفه من الميزانية بـ --update.`);
}

const totals = { files: measured.size };
for (const entry of measured.values()) {
  for (const key of ['rawControls', 'inlineStyles', 'hexLiterals']) totals[key] = (totals[key] ?? 0) + entry[key];
}

console.log(`[design-surfaces] files=${totals.files} rawControls=${totals.rawControls} inlineStyles=${totals.inlineStyles} hexLiterals=${totals.hexLiterals}`);
console.log(`[design-surfaces] budget files=${Object.keys(budget).length} mode=${update ? 'update' : ratchet ? 'ratchet' : 'report'}`);
for (const gain of gains.slice(0, 20)) console.log(`[design-surfaces] CLEANED ${gain}`);
for (const finding of findings.slice(0, 40)) console.log(`[design-surfaces] FINDING ${finding}`);
if (findings.length > 40) console.log(`[design-surfaces] … و${findings.length - 40} ملاحظة أخرى`);

if (update) {
  const next = {
    note: 'ميزانية أسطح التصميم: الأرقام تنقص فقط. شغّل node scripts/design-surfaces.mjs --update بعد كل ترحيل ناجح.',
    files: Object.fromEntries([...measured.entries()].sort(([a], [b]) => a.localeCompare(b))),
  };
  writeFileSync(budgetPath, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  console.log(`[design-surfaces] تم تحديث ${relative(budgetPath)} (${measured.size} ملفًا).`);
} else if (ratchet && findings.length > 0) {
  console.log('[design-surfaces] فشل: الأسطح اليدوية زادت عن الميزانية.');
  process.exitCode = 1;
} else {
  console.log(findings.length === 0 ? '[design-surfaces] نجاح: لا زيادة في الأسطح اليدوية.' : '[design-surfaces] تقرير فقط — استخدم --ratchet للبوابة.');
}
