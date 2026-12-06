#!/usr/bin/env node
/**
 * حارس سلامة العرض والتفاعل — فحص ساكن بلا node_modules.
 *
 * يكتشف ثلاث عائلات من الأخطاء الشائعة في هذه الواجهة:
 *   1) `toFixed(` داخل عرض/تصيير (.tsx) — المطلوب أدوات العرض المركزية
 *      (src/lib/display-format.ts / number-format.ts) لا التنسيق اليدوي.
 *   2) setState داخل جسم useEffect — سبب إعادة التصيير اللانهائية/الوميض.
 *   3) زر خام `<button>` بلا معالج ولا tabindex/type=submit — زر ميت.
 *
 * النتائج تُقارَن بخط أساس ratchet: أيfinding جديد يفشل، والاستثناء المنتهي
 * يجب حذفه صراحةً عبر --update (كباقي حراس المشروع).
 *
 * الأوضاع: --json | --update | الافتراضي (guard).
 * قراءة فقط حيال كود التطبيق. يُشغّل عبر: node scripts/tests/render-safety.cjs
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const BASELINE = path.join(ROOT, 'scripts', 'tests', 'render-safety-baseline.json');
const UPDATE = process.argv.includes('--update');
const AS_JSON = process.argv.includes('--json');

const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');
const read = (p) => fs.readFileSync(p, 'utf8');
const lineOf = (src, index) => src.slice(0, index).split('\n').length;

function walk(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, exts, out);
    else if (exts.some((e) => entry.name.endsWith(e))) out.push(full);
  }
  return out;
}

/** إزالة التعليقات مع الإبقاء على مواقع الأسطر (حتى تظل أرقام الأسطر صحيحة). */
function blankComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:])\/\/.*$/gm, (m, p1) => p1 + ' '.repeat(m.length - p1.length));
}

/** استخراج نص متوازن الأقواس بدءًا من فاتحة عند index. */
function balanced(src, openIndex) {
  const open = src[openIndex];
  const close = open === '(' ? ')' : open === '{' ? '}' : ']';
  let depth = 0;
  for (let i = openIndex; i < src.length; i += 1) {
    if (src[i] === open) depth += 1;
    else if (src[i] === close) {
      depth -= 1;
      if (depth === 0) return { text: src.slice(openIndex, i + 1), end: i + 1 };
    }
  }
  return { text: src.slice(openIndex), end: src.length };
}

const tsxFiles = walk(SRC, ['.tsx']);
const findings = [];
const add = (type, file, line, detail, extra = {}) => {
  findings.push({
    type,
    key: `${type}|${rel(file)}|${detail}`, // بلا رقم سطر: تحرير الكود لا يكسر السقاطة
    file: rel(file),
    line,
    detail,
    ...extra,
  });
};

/* ------------------------------------------------------------------ */
/* 1) toFixed في العرض                                                 */
/* ------------------------------------------------------------------ */
// أدوات التحويل المصرَّح بها — ليست findings.
const FORMATTING_HELPERS = new Set([
  'src/lib/decimal.ts',
  'src/lib/number-format.ts',
  'src/lib/display-format.ts',
]);
for (const file of tsxFiles) {
  if (FORMATTING_HELPERS.has(rel(file))) continue;
  const src = blankComments(read(file));
  for (const m of src.matchAll(/\.toFixed\s*\(/g)) {
    const line = lineOf(src, m.index);
    add('toFixed-in-render', file, line, '.toFixed( في ملف تصيير — استخدم أداة العرض المركزية');
  }
}

/* ------------------------------------------------------------------ */
/* 2) setState داخل useEffect                                          */
/* ------------------------------------------------------------------ */
/** دوال غير state رغم أن أسماءها تبدأ بـ set — لا تُعدّ مخالفة. */
const NOT_STATE = new Set([
  'setTimeout', 'setInterval', 'setImmediate', 'setAttribute', 'setCustomValidity',
  'setItem', 'setSelection', 'setSelectionRange', 'setPointerCapture',
  'setRequestHeader', 'setTransform', 'setLength', 'setProperty',
]);
/** حوامل تستقبل callback — setState داخلها ليس متزامنًا في جسم الـeffect. */
const ASYNC_HOSTS = new Set([
  'then', 'catch', 'finally', 'setTimeout', 'setInterval', 'setImmediate',
  'queueMicrotask', 'requestAnimationFrame', 'addEventListener', 'subscribe',
  'onmessage', 'map', 'forEach', 'filter',
]);

/** هل الاستدعاء داخل callback متداخل (لا في جسم useEffect المباشر)؟ */
function insideNestedCallback(prefix) {
  const stack = [];
  let pendingArrow = false;
  for (let i = 0; i < prefix.length; i += 1) {
    const ch = prefix[i];
    if (ch === '{' || ch === '(' || ch === '[') {
      let async = pendingArrow;
      pendingArrow = false;
      if (ch === '(') {
        const before = prefix.slice(0, i).match(/([A-Za-z_$][\w$]*)$/);
        if (before && ASYNC_HOSTS.has(before[1])) async = true;
      }
      stack.push(async);
    } else if (ch === '}' || ch === ')' || ch === ']') {
      stack.pop();
    } else if (ch === '>' && prefix[i - 1] === '=') {
      // جسم الـarrow التالي (أو تعبيره) callback متداخل.
      pendingArrow = true;
    }
  }
  return stack.some(Boolean);
}

for (const file of tsxFiles) {
  const src = blankComments(read(file));
  // أسماء setters المعروفة في الملف من useState/useReducer — إن وُجدت نقتصر عليها.
  const declared = new Set();
  for (const m of src.matchAll(/\[\s*[A-Za-z_$][\w$]*\s*,\s*(set[A-Z][\w$]*)\s*\]\s*=\s*use(?:State|Reducer)/g)) {
    declared.add(m[1]);
  }
  const callRe = /\b(set[A-Z][\w$]*)\s*\(/g;
  for (const m of src.matchAll(/\buseEffect\s*\(/g)) {
    const open = src.indexOf('(', m.index);
    const { text, end } = balanced(src, open);
    const arrow = text.indexOf('=>');
    if (arrow === -1) continue;
    let body = text.slice(arrow + 2);
    let offset = m.index + (text.length - body.length);
    const lead = body.match(/^\s*\{/);
    if (lead) {
      const inner = balanced(body, lead[0].length - 1);
      body = inner.text.slice(1, -1);
      offset += lead[0].length;
    }
    for (const call of body.matchAll(callRe)) {
      const name = call[1];
      if (NOT_STATE.has(name)) continue;
      if (declared.size && !declared.has(name)) continue;
      const prefix = body.slice(0, call.index);
      if (insideNestedCallback(prefix)) continue;
      const line = lineOf(src, offset + call.index);
      add('setState-in-effect', file, line, `${name}( داخل useEffect بشكل متزامن`);
    }
    callRe.lastIndex = 0;
  }
}

/* ------------------------------------------------------------------ */
/* 3) أزرار بلا معالج                                                  */
/* ------------------------------------------------------------------ */
const HANDLER_OR_ROLE = /(?:onClick|onPointerDown|onKeyDown|type\s*=\s*["']submit["']|formAction|tabIndex|asChild|disabled)\b/;
for (const file of tsxFiles) {
  const src = blankComments(read(file));
  for (const m of src.matchAll(/<button\b([^>]*)>/g)) {
    const attrs = m[1];
    if (HANDLER_OR_ROLE.test(attrs)) continue;
    const line = lineOf(src, m.index);
    add('dead-button', file, line, '<button> بلا onClick/type=submit/formAction');
  }
}

findings.sort((a, b) => a.key.localeCompare(b.key) || a.line - b.line);

if (AS_JSON) {
  console.log(JSON.stringify({ files: tsxFiles.length, findings }, null, 2));
  process.exit(0);
}

const baseline = fs.existsSync(BASELINE) ? JSON.parse(read(BASELINE)) : { accepted: [] };
const accepted = new Set(baseline.accepted || []);
const currentKeys = new Set(findings.map((f) => f.key));
const fresh = findings.filter((f) => !accepted.has(f.key));
const stale = [...accepted].filter((k) => !currentKeys.has(k));

if (UPDATE) {
  if (fresh.length) {
    console.error('[render-safety] --update مرفوض: توجد نتائج جديدة غير مقبولة.');
    for (const f of fresh) console.error(`  ✖ ${f.file}:${f.line} — ${f.detail}`);
    process.exit(1);
  }
  fs.writeFileSync(BASELINE, `${JSON.stringify({
    note: 'ديون عرض/تفاعل معروفة (تقلّص فقط). يُحدَّث عبر node scripts/tests/render-safety.cjs --update.',
    accepted: [...accepted].filter((k) => currentKeys.has(k)).sort(),
  }, null, 2)}\n`, 'utf8');
  console.log(`[render-safety] حدَّثت الخط الأساس: ${currentKeys.size} استثناء.`);
  process.exit(0);
}

const byType = {};
for (const f of findings) byType[f.type] = (byType[f.type] || 0) + 1;
console.log(`[render-safety] files=${tsxFiles.length} findings=${findings.length} ${JSON.stringify(byType)} accepted=${accepted.size} fresh=${fresh.length} stale=${stale.length}`);
for (const f of fresh) console.error(`  ✖ ${f.file}:${f.line} [${f.type}] ${f.detail}`);
for (const k of stale) console.error(`  ✖ استثناء منتهٍ — احذفه من render-safety-baseline.json: ${k}`);
if (fresh.length || stale.length) {
  console.error(`[render-safety] فشل: ${fresh.length} جديد + ${stale.length} منتهٍ.`);
  process.exit(1);
}
console.log('[render-safety] نجاح: لا أنماط عرض/تفاعل جديدة خارج خط الأساس.');
