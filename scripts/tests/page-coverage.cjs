#!/usr/bin/env node
/**
 * حارس تغطية قوالب الصفحات (المرحلة 6).
 *
 *  1) سلامة الوصفات: كل `PageKind` له وصفة واحدة، ملفها موجود ويصدّر القالب
 *     المعلَن، وكتلة الرأس (إن وُجدت) مسجّلة `active` في سجل الكتل.
 *  2) المرجع المشترك: كل أقسام `SECTIONS` تشير إلى `DEFAULT_PAGE_RECIPES`
 *     بالمرجع — لا مصفوفة وصفات مكرّرة داخل قسم.
 *  3) سقاطة التغطية: كل ملف صفحة قسم أو view قسم يستخدم قالبًا/وصفة/كتلة
 *     مسجّلة، أو هو مُؤجَّل في `page-coverage-baseline.json`. لا استثناء جديد،
 *     والاستثناء الذي انتهى يجب حذفه من الملف (الخط الأساس يتقلّص فقط).
 *
 * النطاق: `src/sections/**\/pages/**` + `src/components/sections/views/**`.
 * صفحات التوجيه في `src/app/**` أغلفة توجيه رقيقة لا تبني شكلًا، ولذلك
 * لا تُفحص هنا (يغطّيها raw-markup ratchet في template-inventory).
 *
 * قراءة فقط افتراضيًا. `--update` يسمح بحذف الاستثناءات المنتهية فقط.
 * يُشغّل عبر: npm run pages:guard
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const RECIPES_FILE = path.join(SRC, 'config', 'page-recipes.ts');
const SECTIONS_FILE = path.join(SRC, 'config', 'sections.ts');
const REGISTRY_FILE = path.join(SRC, 'design', 'blocks', 'registry.ts');
const BASELINE_FILE = path.join(ROOT, 'scripts', 'tests', 'page-coverage-baseline.json');
const UPDATE = process.argv.includes('--update');

const errors = [];
const fail = (msg) => errors.push(msg);
const read = (p) => fs.readFileSync(p, 'utf8');
const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');
const stripComments = (src) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

function walk(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (full.endsWith('.tsx')) out.push(full);
  }
  return out;
}

function quotedStrings(src) {
  return [...src.matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

/** يقرأ حقول كائن وصفة من نصTs بدون تشغيل TypeScript. */
function parseObject(body) {
  const out = {};
  for (const field of ['kind', 'template', 'file', 'headerBlock']) {
    const m = new RegExp(`\\b${field}:\\s*'([^']+)'`).exec(body);
    if (m) out[field] = m[1];
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* 1) سلامة الوصفات                                                    */
/* ------------------------------------------------------------------ */
const recipesSource = fs.existsSync(RECIPES_FILE) ? stripComments(read(RECIPES_FILE)) : '';
const kindMatch = /export\s+type\s+PageKind\s*=\s*([\s\S]*?);/.exec(recipesSource);
const kinds = kindMatch ? quotedStrings(kindMatch[1]) : [];
const catalogMatch = /export\s+const\s+PAGE_RECIPES[^=]*=\s*\{([\s\S]*?)\n\};/.exec(recipesSource);
const recipeBodies = catalogMatch
  ? [...catalogMatch[1].matchAll(/^\s{2}(?:'([^']+)'|([A-Za-z][\w-]*)):\s*\{([\s\S]*?)^\s{2}\},/gm)]
  : [];
const recipes = recipeBodies.map((m) => ({ key: m[1] || m[2], ...parseObject(m[3]) }));

if (!kinds.length) fail('الوصفات: تعرّف PageKind غير موجود في page-recipes.ts');
if (!recipes.length) fail('الوصفات: PAGE_RECIPES فارغ أو تعذّر قراءته');
for (const kind of kinds) {
  const matches = recipes.filter((r) => r.kind === kind);
  if (matches.length !== 1) {
    fail(`الوصفات: "${kind}" له ${matches.length} وصفة (المطلوب واحدة)`);
    continue;
  }
  const r = matches[0];
  if (r.key !== kind) fail(`الوصفات: مفتاح "${r.key}" لا يطابق kind "${kind}"`);
  const file = path.join(ROOT, r.file || '');
  if (!r.file || !fs.existsSync(file)) {
    fail(`الوصفات: ${kind} → ملف القالب غير موجود: ${r.file || '(غير محدد)'}`);
    continue;
  }
  const source = stripComments(read(file));
  const exported =
    new RegExp(`export\\s+(?:default\\s+)?(?:function|const|class|let|var)\\s+${r.template}\\b`).test(source)
    || new RegExp(`export\\s*\\{[^}]*\\b${r.template}\\b`).test(source);
  if (!exported) fail(`الوصفات: ${kind} → ${rel(file)} لا يصدّر "${r.template}"`);
}
for (const r of recipes) {
  if (!kinds.includes(r.kind)) fail(`الوصفات: وصفة "${r.key}" بنوع غير معلن: ${r.kind}`);
}

/* الكتل المسجّلة — مأخوذة من المصدر الحيّ لا من نسخة في هذا الحارس. */
const registrySource = fs.existsSync(REGISTRY_FILE) ? read(REGISTRY_FILE) : '';
const registryEntries = [...registrySource.matchAll(/^\s{2}'([a-z0-9-]+)':\s*\{([\s\S]*?)^\s{2}\},/gm)];
const activeBlocks = new Set(
  registryEntries.filter((m) => /status:\s*'active'/.test(m[2])).map((m) => m[1]),
);
for (const r of recipes) {
  if (r.headerBlock && !activeBlocks.has(r.headerBlock)) {
    fail(`الوصفات: ${r.kind} → كتلة الرأس "${r.headerBlock}" غير مسجّلة كـactive`);
  }
}

/* ------------------------------------------------------------------ */
/* 2) المرجع المشترك في SECTIONS                                       */
/* ------------------------------------------------------------------ */
const sectionsSource = fs.existsSync(SECTIONS_FILE) ? stripComments(read(SECTIONS_FILE)) : '';
const sectionIdMatch = /export\s+type\s+SectionId\s*=\s*([\s\S]*?);/.exec(sectionsSource);
const sectionIds = sectionIdMatch ? quotedStrings(sectionIdMatch[1]) : [];
const hasSharedImport =
  /import\s*\{[\s\S]*?\bDEFAULT_PAGE_RECIPES\b[\s\S]*?\}\s*from\s*['"]@\/config\/page-recipes['"]/.test(sectionsSource);
if (!hasSharedImport) {
  fail('الأقسام: SECTIONS يجب أن يستورد DEFAULT_PAGE_RECIPES من @/config/page-recipes');
}
const sharedRefs = (sectionsSource.match(/\bpageRecipes:\s*DEFAULT_PAGE_RECIPES\s*,/g) || []).length;
// أي إسناد آخر (مصفوفة inline أو مرجع مختلف) يُعدّ نسخة محظورة؛
// إعلان النوع في SectionDef مستثنى لأنه ليس إسنادًا لقسم.
const assignments = [...sectionsSource.matchAll(/\bpageRecipes:\s*([A-Za-z_][\w]*|\[)/g)].map((m) => m[1]);
const otherRefs = assignments.filter((t) => t !== 'DEFAULT_PAGE_RECIPES' && t !== 'PageRecipeSet').length;
if (!sectionIds.length) fail('الأقسام: تعرّف SectionId غير موجود');
if (sharedRefs !== sectionIds.length || otherRefs) {
  fail(
    `الأقسام: ${sharedRefs}/${sectionIds.length} تشير إلى DEFAULT_PAGE_RECIPES `
    + `(إسنادات أخرى: ${otherRefs}) — لا تُكرَّر الوصفات داخل قسم`,
  );
}
if (/\bpageRecipes:\s*\[/.test(sectionsSource)) {
  fail('الأقسام: وصفات مكتوبة inline داخل قسم — استخدم DEFAULT_PAGE_RECIPES بالمرجع');
}

/* ------------------------------------------------------------------ */
/* 3) سقاطة التغطية                                                    */
/* ------------------------------------------------------------------ */
const isSectionPage = (f) => /[\\/]sections[\\/].*[\\/]pages[\\/].*\.tsx$/.test(f);
const isSectionView = (f) => /[\\/]components[\\/]sections[\\/]views[\\/].*\.tsx$/.test(f);
const isCompliant = (file) => {
  const source = stripComments(read(file));
  const imports = [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
  // صفحة القسم يجوز أن تكون غلافًا رقيقًا يُفوّض إلى view/صفحة مسجّلة.
  const delegates = isSectionPage(file)
    && imports.some((p) => /(?:View|Page)$/.test(p) || /\/views\//.test(p));
  return delegates
    || /from\s+['"]@\/components\/templates\//.test(source)
    || /from\s+['"]@\/config\/page-recipes['"]/.test(source)
    || /\bBlockRenderer\b/.test(source);
};

const scoped = walk(SRC).filter((f) => isSectionPage(f) || isSectionView(f));
const uncovered = scoped.filter((f) => !isCompliant(f)).map(rel).sort();

const baseline = fs.existsSync(BASELINE_FILE)
  ? JSON.parse(read(BASELINE_FILE))
  : { files: [] };
const allowed = new Set(baseline.files || []);
for (const file of uncovered) {
  if (!allowed.has(file)) fail(`تغطية: ملف جديد بلا قالب/وصفة/كتلة مسجّلة — ${file}`);
}
for (const file of allowed) {
  if (!uncovered.includes(file)) {
    fail(`تغطية: استثناء منتهٍ — ${file} صار يستخدم قالبًا مسجّلًا؛ احذفه من page-coverage-baseline.json`);
  }
}

/* ------------------------------------------------------------------ */
if (UPDATE) {
  if (errors.length) {
    console.error('[pages-guard] --update مرفوض: السقاطة لا تسمح بنمو الاستثناءات.');
    for (const e of errors) console.error(`  ✖ ${e}`);
    process.exit(1);
  }
  fs.writeFileSync(BASELINE_FILE, `${JSON.stringify({ files: uncovered }, null, 2)}\n`, 'utf8');
  console.log(`[pages-guard] حدَّثت الخط الأساس: ${uncovered.length} استثناء (تقلّص فقط).`);
}

console.log(
  `[pages-guard] recipes=${recipes.length}/${kinds.length} sections=${sectionIds.length} `
  + `blocks=${activeBlocks.size} files=${scoped.length} uncovered=${uncovered.length} allowed=${allowed.size}`,
);
if (errors.length) {
  for (const e of errors) console.error(`  ✖ ${e}`);
  console.error(`[pages-guard] فشل: ${errors.length} خطأ.`);
  process.exit(1);
}
console.log('[pages-guard] نجاح: الوصفات سليمة، والأقسام تشترك بالمرجع، ولا تجاوز جديد للقوالب.');
