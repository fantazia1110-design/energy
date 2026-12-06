#!/usr/bin/env node
/**
 * حراس نظام الكتل (م7).
 *
 *  1) تسجيل إجباري: كل مجلد كتلة له مدخل في registry.ts والعكس.
 *  2) منع الألوان: hex / rgb() / hsl() / style={{…}} داخل src/design/blocks/** .
 *     تُعفى ملفات الهوية المعلنة (*.palette.ts) — هي الأصل الوحيد للألوان.
 *  3) منع الاستيراد المباشر: لا `from '@/design/blocks/<id>'` خارج المجلد
 *     (عدا index.ts و BlockRenderer.tsx — نقطة التركيب الوحيدة).
 *  4) منع الاستنساخ (الإلزام الشامل): أي ملف خارج مجلد الكتلة يحمل بصمتها
 *     ⇒ فشل، إلا إذا كان مذكورًا صراحةً في scripts/tests/blocks-coverage.json
 *     كنسخة مؤجلة للترحيل. الاستثناء الذي لم يعد يحمل البصمة ⇒ فشل أيضًا،
 *     فتقلص القائمة إلزامي مع كل ترحيل. الكتل الرقيقة (مثل overlay) تؤخذ
 *     بصمتها من الـprimitive الذي تغلّفه، والـprimitives نفسها مستثناة.
 *
 * قراءة فقط. يُشغّل عبر: npm run blocks:guards
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const BLOCKS = path.join(SRC, 'design', 'blocks');
const REGISTRY = path.join(BLOCKS, 'registry.ts');
const RENDERER = path.join(BLOCKS, 'BlockRenderer.tsx');
const PUBLIC_INDEX = path.join(BLOCKS, 'index.ts');

let failed = false;
const errors = [];
const warnings = [];
const fail = (msg) => { failed = true; errors.push(msg); };
const warn = (msg) => warnings.push(msg);
const read = (p) => fs.readFileSync(p, 'utf8');
const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');

function walk(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, exts));
    else if (exts.some((e) => entry.name.endsWith(e))) out.push(full);
  }
  return out;
}

/** إزالة التعليقات حتى لا تُحتسب كلمة hex داخل شرح ك Flag. */
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

/* ------------------------------------------------------------------ */
/* 1) التسجيل                                                          */
/* ------------------------------------------------------------------ */
const registrySource = fs.existsSync(REGISTRY) ? read(REGISTRY) : '';
const folderNames = fs.existsSync(BLOCKS)
  ? fs.readdirSync(BLOCKS, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
  : [];
const entryIds = [...registrySource.matchAll(/^\s{2}'([a-z0-9-]+)':\s*\{/gm)].map((m) => m[1]);

for (const folder of folderNames) {
  if (!entryIds.includes(folder)) fail(`تسجيل: مجلد كتلة بلا مدخل سجل — src/design/blocks/${folder}`);
}
for (const id of entryIds) {
  if (!folderNames.includes(id)) fail(`تسجيل: مدخل سجل بلا مجلد كتلة — "${id}"`);
}

/* ------------------------------------------------------------------ */
/* 2) منع الألوان                                                      */
/* ------------------------------------------------------------------ */
const blockSources = walk(BLOCKS, ['.ts', '.tsx']);
let colorFindings = 0;
for (const file of blockSources) {
  if (file.endsWith('.palette.ts') || file.endsWith('.palette.tsx')) continue; // ملف هوية معلن
  const src = stripComments(read(file));
  const checks = [
    [/#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g, 'hex'],
    [/\b(?:rgba?|hsla?)\s*\(/gi, 'rgb/hsl'],
    [/style\s*=\s*\{\{/g, 'inline style'],
  ];
  for (const [re, label] of checks) {
    for (const m of src.matchAll(re)) {
      const line = src.slice(0, m.index).split('\n').length;
      fail(`ألوان: ${rel(file)}:${line} — ${label} خارج ملف الهوية المعلن`);
      colorFindings += 1;
    }
  }
}

/* ------------------------------------------------------------------ */
/* 3) منع الاستيراد المباشر                                            */
/* ------------------------------------------------------------------ */
const directImportRe = /(?:from\s*|import\s*\()\s*['"][^'"]*\/design\/blocks\/[^'"]+['"]/g;
const allSources = walk(SRC, ['.ts', '.tsx']);
for (const file of allSources) {
  if (file.startsWith(BLOCKS + path.sep)) {
    if (file === RENDERER || file === PUBLIC_INDEX) continue;
  }
  const src = stripComments(read(file));
  for (const m of src.matchAll(directImportRe)) {
    const line = src.slice(0, m.index).split('\n').length;
    fail(`استيراد مباشر: ${rel(file)}:${line} — استخدم BlockRenderer أو @/design/blocks فقط`);
  }
}

/* ------------------------------------------------------------------ */
/* 4) منع الاستنساخ                                                    */
/* ------------------------------------------------------------------ */
const UTILITY = new Set([
  'items-center', 'justify-between', 'justify-center', 'flex-wrap', 'flex-col',
  'space-y-4', 'space-y-2', 'grid-cols-3', 'grid-cols-1', 'text-xs', 'text-sm',
  'font-extrabold', 'font-bold', 'transition-all', 'duration-300', 'rounded-xl',
  'rounded-2xl', 'w-full', 'h-full', 'input-group', 'input-label', 'form-tinted',
  'hover:-translate-y-0.5', 'block', 'inline-flex', 'grid', 'flex', 'gap-2',
]);

function classTokens(src) {
  const tokens = new Set();
  const patterns = [
    /className\s*=\s*"([^"]*)"/g,
    /className\s*=\s*'([^']*)'/g,
    /className\s*=\s*`([^`]*)`/g,
  ];
  for (const re of patterns) {
    for (const m of src.matchAll(re)) {
      for (const raw of m[1].split(/[\s{}'"`]+/)) {
        const token = raw.trim();
        if (
          token.length >= 6 &&
          token.includes('-') &&
          /^[a-z][a-z0-9-]*$/.test(token) &&
          !UTILITY.has(token)
        ) tokens.add(token);
      }
    }
  }
  return [...tokens];
}

function signatureFor(id, indexFile) {
  let tokens = classTokens(read(indexFile));
  // كتلة رقيقة بلا classNames خاصة (مثل overlay): خذ بصمة الـprimitive الذي تغلّفه.
  if (tokens.length < 2) {
    const src = read(indexFile);
    const imports = [...src.matchAll(/from\s+['"]@\/design\/primitives\/([^'"]+)['"]/g)];
    for (const imp of imports) {
      const base = path.join(SRC, 'design', 'primitives', imp[1]);
      const candidates = [`${base}.tsx`, path.join(base, 'index.tsx'), `${base}.ts`];
      const found = candidates.find((p) => fs.existsSync(p));
      if (found) tokens.push(...classTokens(read(found)));
    }
  }
  // احتفظ بالرموز الخاصة بالكتلة فقط، واستبعد الأسماء العامة جدًا.
  tokens = [...new Set(tokens)]
    .filter((t) => !/^(btn|input|form|modal)-(primary|secondary|ghost|sm|md|lg)$/.test(t))
    .slice(0, 14);
  return tokens;
}

/**
 * primitives هي اللبنات المشتركة التي تُفوِّض إليها الكتل الرقيقة (مثل overlay
 * → Modal). وجود بصمتها فيها متوقَّع بحكم التصميم، وليس استنساخًا.
 */
const PRIMITIVES = path.join(SRC, 'design', 'primitives') + path.sep;
const outsideSources = allSources.filter(
  (f) => !f.startsWith(BLOCKS + path.sep) && !f.startsWith(PRIMITIVES),
);

/** سقاطة التغطية — الاستثناءات المؤجلة فقط، لا تُضاف إدخالات جديدة. */
const COVERAGE_FILE = path.join(ROOT, 'scripts', 'tests', 'blocks-coverage.json');
const coverage = fs.existsSync(COVERAGE_FILE) ? JSON.parse(read(COVERAGE_FILE)) : { exceptions: {} };
let allowedCopies = 0;

for (const id of entryIds) {
  const indexFile = path.join(BLOCKS, id, 'index.tsx');
  if (!fs.existsSync(indexFile)) continue;
  const signature = signatureFor(id, indexFile);
  if (process.env.BLOCKS_GUARDS_DEBUG) console.log(`  · signature ${id}: ${signature.join(' ')}`);
  if (signature.length < 3) continue; // لا بصمة قابلة للفحص

  // اشتراط تطابق بنيوي عالٍ: لا يكفي ظهور ٣ كلاسات مشتركة (مثل form-card-head-*)
  // في ملف عابر؛ يجب أن يحمل الملف معظم البصمة ليُعدَّ نسخة من الكتلة.
  const needed = Math.max(4, Math.ceil(signature.length * 0.7));
  const allowed = new Set((coverage.exceptions?.[id] || []).map((e) => e.file));
  const hits = new Set();
  for (const file of outsideSources) {
    const src = read(file);
    const matched = signature.filter((token) => src.includes(token));
    if (matched.length >= needed) {
      if (process.env.BLOCKS_GUARDS_DEBUG) console.log(`    hit ${id} ${rel(file)}: ${matched.join(' ')}`);
      hits.add(rel(file));
    }
  }

  // استثناء انتهى: رُحِّل ملفه أو تغيّرت بصمته ⇒ يجب حذفه من القائمة.
  for (const file of allowed) {
    if (!hits.has(file)) {
      fail(`استثناء منتهي: ${file} لم يعد يحمل بصمة "${id}" — احذف الإدخال من blocks-coverage.json`);
    } else {
      allowedCopies += 1;
    }
  }
  // نسخة غير مسموحة — حتى لو كانت في ملف واحد فقط.
  for (const file of hits) {
    if (!allowed.has(file)) {
      fail(`استنساخ غير مسموح: ${file} يحمل بصمة "${id}" — ركّب عبر BlockRenderer أو سجّل استثناءً مبررًا`);
    }
  }
}

console.log(
  `[blocks-guards] blocks=${entryIds.length} files=${blockSources.length} colors=${colorFindings} copies: illegal=${errors.filter((e) => e.startsWith('استنساخ')).length} allowed=${allowedCopies}`,
);
for (const w of warnings) console.log(`  ! ${w}`);
if (failed) {
  for (const e of errors) console.error(`  ✖ ${e}`);
  console.error(`[blocks-guards] فشل: ${errors.length} خطأ.`);
  process.exit(1);
}
console.log('[blocks-guards] نجاح: التسجيل والألوان والاستيراد والاستنساخ سليمة.');
