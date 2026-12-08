#!/usr/bin/env node
/**
 * حارس مصدر إعدادات الصفحات (وحدة إعدادات الصفحات + PageRenderer).
 *
 * يثبت أن هُوية الشاشات المُدارة تُعرَّف في مكان واحد فقط:
 *   - `src/config/page-settings.ts` يحمل العنوان/الوصف/الأيقونة/المسارات.
 *   - كل شاشة مُدارة تستخدم `PageRenderer` ولا تمرّر `title`/`icon` بنفسها.
 *   - كل مسار معلَن في الإعدادات له `page.tsx` يخدم الشاشة الصحيحة.
 *   - لا يوجد `PageRenderer` بمعرّف غير مسجَّل، ولا شاشة مُدارة ما زالت
 *     تستورد `PageHeader` (نظامان لنفس الوظيفة).
 *
 * قراءة فقط. يُشغّل عبر: npm run settings:guard
 */
'use strict';

const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const SETTINGS_FILE = path.join(SRC, 'config', 'page-settings.ts');
const RENDERER_FILE = path.join(SRC, 'components', 'shell', 'PageRenderer.tsx');
const VIEWS_DIR = path.join(SRC, 'components', 'sections', 'views');

const errors = [];
const fail = (msg) => errors.push(msg);
const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');

/** يقرأ التصديرات الحقيقية لملف الإعدادات دون تشغيل سلسلة الاستيراد كاملة. */
function loadSettings() {
  const source = fs.readFileSync(SETTINGS_FILE, 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const stub = new Proxy({}, { get: () => function Icon() {} });
  const mod = { exports: {} };
  const run = new Function('exports', 'require', 'module', js);
  run(
    mod.exports,
    (id) => (id === 'lucide-react' ? stub : require(id)),
    mod,
  );
  return mod.exports;
}

if (!fs.existsSync(SETTINGS_FILE)) {
  console.error(`✗ missing ${rel(SETTINGS_FILE)}`);
  process.exit(1);
}
if (!fs.existsSync(RENDERER_FILE)) {
  console.error(`✗ missing ${rel(RENDERER_FILE)}`);
  process.exit(1);
}

const { PAGE_SETTINGS = {}, MANAGED_PAGE_PATHS = [] } = loadSettings();
const ids = Object.keys(PAGE_SETTINGS);

if (!ids.length) fail(`${rel(SETTINGS_FILE)}: PAGE_SETTINGS فارغ`);

/** 1) اتساق التعريف: المعرّف = المفتاح، والحقول المطلوبة موجودة. */
const declaredPaths = [];
for (const id of ids) {
  const s = PAGE_SETTINGS[id];
  if (s.id !== id) fail(`PAGE_SETTINGS['${id}'].id = '${s.id}'`);
  for (const field of ['title', 'section']) {
    if (!s[field]) fail(`PAGE_SETTINGS['${id}'].${field} مفقود`);
  }
  if (typeof s.icon !== 'function') fail(`PAGE_SETTINGS['${id}'].icon ليس أيقونة`);
  if (!Array.isArray(s.paths) || !s.paths.length) fail(`PAGE_SETTINGS['${id}'].paths مفقودة`);
  declaredPaths.push(...(s.paths || []));
}

/** 2) لا مسار مكرّر بين شاشتين، والإجمالي يطابق التصدير المشتق. */
const dupes = declaredPaths.filter((p, i) => declaredPaths.indexOf(p) !== i);
if (dupes.length) fail(`مسارات مكرّرة بين الشاشات: ${[...new Set(dupes)].join(' · ')}`);
if (declaredPaths.length !== MANAGED_PAGE_PATHS.length) {
  fail(`عدد المسارات: concrete=${declaredPaths.length} MANAGED_PAGE_PATHS=${MANAGED_PAGE_PATHS.length}`);
}

/** 3) كل مسار معلَن له غلاف Next.js موجود. */
for (const p of declaredPaths) {
  const pageFile = path.join(SRC, 'app', p, 'page.tsx');
  if (!fs.existsSync(pageFile)) fail(`مسار معلَن بلا غلاف: ${p} → ${rel(pageFile)}`);
}

/** 4) لكل شاشة ملف واحد يستخدم PageRenderer، ولا يعيد تعريف العنوان/الأيقونة. */
const viewFiles = fs.readdirSync(VIEWS_DIR).filter((f) => f.endsWith('.tsx'));
/** نص وسم JSX من بدايته حتى إغلاقه (مع احتساب الأقواس والنصوص). */
function jsxTag(src, start) {
  let depth = 0;
  for (let i = start; i < src.length; i += 1) {
    const ch = src[i];
    if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    else if (ch === '>' && depth === 0) return src.slice(start, i + 1);
  }
  return src.slice(start);
}

/** أسماء خصائص وسم JSX في مستواه الأعلى فقط (تتجاهل ما داخل {…}). */
function topLevelProps(tag) {
  const names = [];
  let depth = 0;
  let buffer = '';
  for (const ch of tag) {
    if (ch === '{') { depth += 1; continue; }
    if (ch === '}') { depth -= 1; continue; }
    if (depth > 0) continue;
    if (/[\w:-]/.test(ch)) buffer += ch;
    else {
      if (buffer && ch === '=') names.push(buffer);
      buffer = '';
    }
  }
  return names;
}

const rendererUsers = new Map(); // id -> [file]
for (const file of viewFiles) {
  const full = path.join(VIEWS_DIR, file);
  const src = fs.readFileSync(full, 'utf8');
  if (!src.includes('<PageRenderer')) continue;
  const tags = [...src.matchAll(/<PageRenderer\b/g)].map((m) => jsxTag(src, m.index));
  const usedIds = tags.map((t) => (/(?:^|\s)page="([^"]+)"/.exec(t) || [])[1]).filter(Boolean);
  if (!usedIds.length) {
    fail(`${rel(full)}: <PageRenderer> بلا page="…"`);
    continue;
  }
  for (const id of usedIds) {
    rendererUsers.set(id, [...(rendererUsers.get(id) || []), full]);
    if (!PAGE_SETTINGS[id]) fail(`${rel(full)}: page="${id}" غير مسجَّل في PAGE_SETTINGS`);
  }
  if (tags.some((t) => topLevelProps(t).some((n) => n === 'title' || n === 'icon'))) {
    fail(`${rel(full)}: يمرّر title/icon — الهُوية تُدار من PAGE_SETTINGS فقط`);
  }
  if (/from '@\/components\/shell\/PageHeader'/.test(src)) {
    fail(`${rel(full)}: يستورد PageHeader وPageRenderer معًا — نظامان لنفس الوظيفة`);
  }
}

for (const id of ids) {
  const users = rendererUsers.get(id) || [];
  if (users.length === 0) fail(`PAGE_SETTINGS['${id}'] لا يستخدمه أي شاشة`);
  if (users.length > 1) fail(`PAGE_SETTINGS['${id}'] يستخدمه أكثر من شاشة: ${users.map(rel).join(' · ')}`);
}

/** 5) غلاف كل مسار يخدم الشاشة المالكة لذلك المسار. */
for (const id of ids) {
  const owner = rendererUsers.get(id);
  if (!owner || !owner.length) continue;
  const viewName = path.basename(owner[0], '.tsx');
  for (const p of PAGE_SETTINGS[id].paths || []) {
    const pageFile = path.join(SRC, 'app', p, 'page.tsx');
    if (!fs.existsSync(pageFile)) continue;
    if (!fs.readFileSync(pageFile, 'utf8').includes(`/${viewName}`)) {
      fail(`${rel(pageFile)} لا يخدم ${viewName} (المسار معلَن لـ'${id}')`);
    }
  }
}

/** 6) لا PageRenderer خارج الشاشات المُدارة (نطاق الوحدة محصور). */
function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(tsx|ts)$/.test(entry.name)) out.push(full);
  }
  return out;
}
for (const full of walk(SRC)) {
  if (full === RENDERER_FILE) continue;
  const src = fs.readFileSync(full, 'utf8');
  if (!src.includes('<PageRenderer')) continue;
  if (full.startsWith(VIEWS_DIR + path.sep)) continue;
  fail(`${rel(full)}: يستخدم PageRenderer خارج src/components/sections/views — أضِفه للنطاق أو اتركه PageHeader`);
}

if (errors.length) {
  console.error(`✗ page-settings: ${errors.length} ملاحظة`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(
  `✓ page-settings: ${ids.length} شاشة · ${declaredPaths.length} مسار · كل الهُوية من مصدر واحد`,
);
