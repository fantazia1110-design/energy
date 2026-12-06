#!/usr/bin/env node
/**
 * حارس سلامة الاستيراد/التصدير — فحص ساكن بلا node_modules ولا TypeScript.
 *
 * يكتشف:
 *   1) استيرادًا من وحدة محلية غير موجودة (مسار `@/…` أو مسار نسبي داخل src).
 *   2) استيرادًا لاسم لا تصدّره الوحدة المستهدَفة (named/default).
 *   3) تصديرًا re-export من وحدة محلية غير موجودة.
 *
 * لا يُشغّل tsc: يقرأ المصدر كنص ويحلّل مسارات tsconfig (@/* → src/*).
 * الوحدات الخارجية (react/next/pg/...) والأنماط الديناميكية/الجانبية تُستبعد،
 * وكذلك الوحدات التي تعتمد `export *` (لا يمكن حسم أسمائها دون تجميع).
 *
 * الأوضاع:
 *   --json          اطبع كل النتائج (لتوليد/مراجعة خط الأساس).
 *   --update        اكتب خط الأساس: module-integrity-baseline.json (تقلّص فقط).
 *   الافتراضي       قارن بخط الأساس وافشل عند أيFinding جديد أو استثناء منتهٍ.
 *
 * قراءة فقط حيال كود التطبيق. يُشغّل عبر: node scripts/tests/module-integrity.cjs
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const BASELINE = path.join(ROOT, 'scripts', 'tests', 'module-integrity-baseline.json');
const UPDATE = process.argv.includes('--update');
const AS_JSON = process.argv.includes('--json');

const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');

function walk(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, exts, out);
    else if (exts.some((e) => entry.name.endsWith(e))) out.push(full);
  }
  return out;
}

const read = (p) => fs.readFileSync(p, 'utf8');
const stripComments = (src) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

const EXTENSIONS = ['.ts', '.tsx', '.d.ts', '.js', '.jsx', '.mjs', '.cjs', '.json', '.css', '.scss'];
const NON_CODE = /\.(?:css|scss|json|svg|png|jpe?g|gif|webp|woff2?|ttf|eot)$/i;

/**
 * وحدات يملكها المستخدم (ملفات مجمدة) وتexist فقط في نسخة الدمج النهائية،
 * لا في worktree المراجعة. تُستبعد من "وحدة غير موجودة" هنا ويُوثَّق أمرها في
 * QA-FINDINGS.md؛ عند الدمج تresolve طبيعيًا ولا تحتاج تعديل خط أساس.
 */
const DEFERRED_USER_MODULES = new Set(['@/config/category-filter']);

/** حلّ مسار الاستيراد المحلي إلى ملف فعلي، أو null إن لم يُوجد. */
function resolveLocal(fromFile, spec) {
  const clean = spec.split('?')[0].split('#')[0];
  let base;
  if (clean.startsWith('@/')) base = path.join(SRC, clean.slice(2));
  else if (clean.startsWith('.')) base = path.resolve(path.dirname(fromFile), clean);
  else return null; // حزمة خارجية

  const candidates = [base];
  for (const ext of EXTENSIONS) candidates.push(`${base}${ext}`);
  for (const ext of ['.ts', '.tsx', '.d.ts', '.js', '.jsx', '.mjs', '.cjs']) {
    candidates.push(path.join(base, `index${ext}`));
  }
  for (const candidate of candidates) {
    try {
      if (fs.statSync(candidate).isFile()) return candidate;
    } catch { /* لا شيء */ }
  }
  return null;
}

/** خريطة أسماء التصدير المعروفة في ملف، مع علم `star` عند وجود export *. */
function exportsOf(file) {
  const src = stripComments(read(file));
  const names = new Set();
  let hasDefault = false;
  let star = false;

  for (const m of src.matchAll(/export\s+(?:declare\s+)?(?:async\s+)?(?:function|const|class|let|var|type|interface|enum)\s+([A-Za-z_$][\w$]*)/g)) {
    names.add(m[1]);
  }
  for (const m of src.matchAll(/export\s+default\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/g)) {
    names.add(m[1]);
    hasDefault = true;
  }
  if (/\bexport\s+default\b/.test(src)) hasDefault = true;
  // `export { … }` و`export type { … }` — قد تكون على عدة أسطر أو re-export.
  for (const m of src.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g)) {
    for (const raw of m[1].split(',')) {
      const parts = raw.trim().replace(/^type\s+/, '').split(/\s+as\s+/);
      const exported = (parts.length > 1 ? parts[1] : parts[0]).trim();
      if (!/^[A-Za-z_$][\w$]*$/.test(exported)) continue;
      if (exported === 'default') hasDefault = true;
      else names.add(exported);
    }
  }
  if (/\bexport\s+\*/.test(src)) star = true;
  if (/\bmodule\.exports\b|\bexport\s*=/.test(src)) star = true; // CommonJS — لا نحسم أسماءه
  return { names, hasDefault, star, empty: names.size === 0 && !hasDefault && !star };
}

/** تحليل بند الاستيراد إلى { defaultName, named[], namespace, typeOnly }. */
function parseClause(clause) {
  const typeOnly = /^type\s+/.test(clause.trim());
  const body = clause.replace(/^type\s+/, '');
  const out = { defaultName: null, named: [], namespace: false, typeOnly };
  const brace = body.indexOf('{');
  if (brace === -1) {
    const head = body.trim();
    if (/^\*\s+as\s+/.test(head)) out.namespace = true;
    else if (/^[A-Za-z_$][\w$]*$/.test(head)) out.defaultName = head;
    return out;
  }
  const head = body.slice(0, brace).trim().replace(/,$/, '').trim();
  if (head && /^[A-Za-z_$][\w$]*$/.test(head)) out.defaultName = head;
  const end = body.indexOf('}', brace);
  const list = body.slice(brace + 1, end === -1 ? undefined : end);
  for (const raw of list.split(',')) {
    const piece = raw.trim().replace(/^type\s+/, '');
    if (!piece) continue;
    const [imported] = piece.split(/\s+as\s+/);
    if (/^[A-Za-z_$][\w$]*$/.test(imported.trim())) out.named.push(imported.trim());
  }
  return out;
}

const files = walk(SRC, ['.ts', '.tsx']);
const findings = [];

for (const file of files) {
  const src = read(file);
  const source = rel(file);

  // استيرادات ثابتة
  const importRe = /\bimport\s+(?:type\s+)?([\s\S]*?)\s+from\s*['"]([^'"]+)['"]/g;
  for (const m of src.matchAll(importRe)) {
    const clause = m[1].trim();
    const spec = m[2];
    const target = resolveLocal(file, spec);
    if (!target) continue; // خارجي
    const targetRel = rel(target);
    const info = NON_CODE.test(target) ? null : exportsOf(target);
    const key = `${source} → ${targetRel}`;
    if (clause.startsWith('*')) continue; // import * as ns — لا اسم مطلوبًا
    if (/^['"]?\s*$/.test(clause)) continue;
    const parsed = parseClause(clause);
    if (parsed.namespace && !parsed.named.length && !parsed.defaultName) continue;
    if (!info) continue; // CSS/JSON/صورة — لا أسماء تُحقق

    if (parsed.defaultName && !info.hasDefault && !info.star && !info.empty) {
      findings.push({
        type: 'missing-default',
        key: `${key} :: default`,
        source,
        target: targetRel,
        symbol: 'default',
        detail: `${source} يستورد default من ${targetRel} لكنه لا يصدّر default`,
      });
    }
    if (info.star) continue; // لا يمكن حسم الأسماء عبر re-export
    for (const name of parsed.named) {
      if (!info.names.has(name)) {
        findings.push({
          type: 'missing-named',
          key: `${key} :: ${name}`,
          source,
          target: targetRel,
          symbol: name,
          detail: `${source} يستورد "${name}" من ${targetRel} لكنه غير مصدَّر`,
        });
      }
    }
  }

  // re-export من وحدة محلية: تحقّق من وجود الملف فقط (الأسماء تُسجَّل كتصديرات هنا)
  const reExportRe = /\bexport\s+(?:\*|\{[^}]*\})\s+from\s*['"]([^'"]+)['"]/g;
  for (const m of src.matchAll(reExportRe)) {
    if (!resolveLocal(file, m[1])) {
      findings.push({
        type: 'unresolved-reexport',
        key: `${source} → ${m[1]}`,
        source,
        target: m[1],
        symbol: '*',
        detail: `${source} يعيد تصدير وحدة غير موجودة: ${m[1]}`,
      });
    }
  }
}

// استيراد وحدة محلية غير موجودة — يُكتشف بشكل مستقل عن تحليل الأسماء
for (const file of files) {
  const src = read(file);
  const source = rel(file);
  for (const m of src.matchAll(/(?:\bfrom|\bimport\s*\()\s*['"]([^'"]+)['"]/g)) {
    const spec = m[1];
    if (!spec.startsWith('@/') && !spec.startsWith('.')) continue;
    if (DEFERRED_USER_MODULES.has(spec)) continue;
    if (resolveLocal(file, spec)) continue;
    findings.push({
      type: 'unresolved-module',
      key: `${source} → ${spec}`,
      source,
      target: spec,
      symbol: '*',
      detail: `${source} يستورد وحدة غير موجودة: ${spec}`,
    });
  }
}

// إزالة التكرار مع الحفاظ على الترتيب
const seen = new Set();
const unique = findings.filter((f) => (seen.has(f.key) ? false : (seen.add(f.key), true)));
unique.sort((a, b) => a.key.localeCompare(b.key));

if (AS_JSON) {
  console.log(JSON.stringify({ files: files.length, findings: unique }, null, 2));
  process.exit(0);
}

const baseline = fs.existsSync(BASELINE) ? JSON.parse(read(BASELINE)) : { accepted: [] };
const accepted = new Set(baseline.accepted || []);
const currentKeys = new Set(unique.map((f) => f.key));
const fresh = unique.filter((f) => !accepted.has(f.key));
const stale = [...accepted].filter((k) => !currentKeys.has(k));

if (UPDATE) {
  // ratchet: لا يُسمح إلا بحذف الاستثناءات المنتهية
  if (fresh.length) {
    console.error('[module-integrity] --update مرفوض: توجد نتائج جديدة غير مقبولة.');
    for (const f of fresh) console.error(`  ✖ ${f.detail}`);
    process.exit(1);
  }
  fs.writeFileSync(BASELINE, `${JSON.stringify({
    note: 'استثناءات معروفة لفاحص الاستيراد/التصدير (تقلّص فقط).',
    accepted: [...accepted].filter((k) => currentKeys.has(k)).sort(),
  }, null, 2)}\n`, 'utf8');
  console.log(`[module-integrity] حدَّثت الخط الأساس: ${currentKeys.size} استثناء.`);
  process.exit(0);
}

console.log(
  `[module-integrity] files=${files.length} findings=${unique.length} accepted=${accepted.size} fresh=${fresh.length} stale=${stale.length}`,
);
for (const f of unique) {
  const flag = accepted.has(f.key) ? '·' : '✖';
  console.log(`  ${flag} [${f.type}] ${f.detail}`);
}
for (const k of stale) console.error(`  ✖ استثناء منتهٍ — احذفه من module-integrity-baseline.json: ${k}`);
if (fresh.length || stale.length) {
  console.error(`[module-integrity] فشل: ${fresh.length} جديد + ${stale.length} منتهٍ.`);
  process.exit(1);
}
console.log('[module-integrity] نجاح: لا استيرادات مكسورة خارج خط الأساس.');
