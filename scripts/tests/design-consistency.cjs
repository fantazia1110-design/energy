#!/usr/bin/env node
/**
 * حارس التناسق البصري والمقاسات — فحص ساكن لملفات CSS وTSX.
 *
 * تراقب ثلاث عائلات كانت سببًا في انحرافات سابقة بالواجهة:
 *   1) blur/scale على الشارات والأزرار المصغّرة (badge/chip/pill/count) —
 *      الحركة المعتمدة هي translateY + shine، لا تغيير حجم/ضبابية.
 *   2) ظل/blur بلون hardcoded داخل قاعدة شارة — المفروض أن يُشتقّ لون الظل
 *      من متغير لون الشارة (var(--…)) حتى يتبع لون القسم.
 *   3) مقاسات عرض/ارتفاع ثابتة بالبكسل على حاويات الشارات/البطاقات —
 *      تكسر التخطيط عند تغيير الخط أو المقاس (RTL/موبايل).
 *
 * الأوضاع: --json | --update | الافتراضي (guard مع خط أساس ratchet).
 * قراءة فقط حيال كود التطبيق. يُشغّل عبر: node scripts/tests/design-consistency.cjs
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const BASELINE = path.join(ROOT, 'scripts', 'tests', 'design-consistency-baseline.json');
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

function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:])\/\/.*$/gm, (m, p1) => p1 + ' '.repeat(m.length - p1.length));
}

/** شارة/زر مصغّر — الكلمات التي تدل على عائلة الشارات في هذا المشروع. */
const BADGE = /badge|chip|pill|count|label|tag/i;
/** ملاحظة: بعض الأسماء تطابق "count" لكنها حاوية إحصاء لا شارة مستقلة. */
const findings = [];
const add = (type, file, line, detail, extra = {}) => {
  findings.push({
    type,
    key: `${type}|${rel(file)}|${detail}`,
    file: rel(file),
    line,
    detail,
    ...extra,
  });
};

const cssFiles = walk(SRC, ['.css']);
for (const file of cssFiles) {
  const src = stripComments(read(file));
  for (const rule of src.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = rule[1].trim().replace(/\s+/g, ' ');
    if (!BADGE.test(selector)) continue;
    const body = rule[2];
    const line = lineOf(src, rule.index + rule[0].indexOf('{'));

    // 1) blur / scale على الشارة
    if (/\bfilter\s*:\s*[^;]*\bblur\s*\(/i.test(body)) {
      add('badge-blur', file, line, `${selector} → filter: blur()`);
    }
    for (const t of body.matchAll(/\btransform\s*:\s*[^;]*\bscale\s*\(([^)]*)\)/gi)) {
      const value = t[1].trim();
      if (/^1(?:\.0+)?$/.test(value)) continue; // scale(1) محايد
      add('badge-scale', file, line, `${selector} → transform scale(${value})`);
    }

    // 2) لون ظل/blur hardcoded داخل شارة
    const shadowDecl = (body.match(/\bbox-shadow\s*:\s*([^;]+)/i) || [])[1] || '';
    if (shadowDecl && /rgba?\(|#[0-9a-fA-F]{3,8}\b/i.test(shadowDecl)) {
      add('badge-shadow-hardcoded-color', file, line, `${selector} → box-shadow بلون ثابت بدل var(--…)`);
    }
    if (/\bfilter\s*:\s*[^;]*drop-shadow\s*\(/i.test(body) && /rgba?\(|#[0-9a-fA-F]{3,8}\b/i.test(body)) {
      add('badge-shadow-hardcoded-color', file, line, `${selector} → drop-shadow بلون ثابت بدل var(--…)`);
    }

    // 3) مقاس ثابت بالبكسل على شارة
    for (const d of body.matchAll(/(?:^|[;\s])(width|height)\s*:\s*(\d+(?:\.\d+)?)px\b/gi)) {
      add('badge-fixed-dimension', file, line, `${selector} → ${d[1]}: ${d[2]}px`);
    }
  }
}

/* المقاسات الثابتة في JSX على عناصر شارة/بطاقة — نفس المنطق ولكن Tailwind. */
const tsxFiles = walk(SRC, ['.tsx']);
const FIXED_UTILITY = /\b(w|h|size)-\[(\d+(?:\.\d+)?)px\]/g;
for (const file of tsxFiles) {
  const src = stripComments(read(file));
  for (const m of src.matchAll(FIXED_UTILITY)) {
    const line = lineOf(src, m.index);
    const context = src.slice(Math.max(0, m.index - 220), m.index + 120);
    if (!BADGE.test(context)) continue; // حاوية عامة — ليست شارة
    add('badge-fixed-dimension', file, line, `${m[1]}-[${m[2]}px] على عنصر شارة`);
  }
}

findings.sort((a, b) => a.key.localeCompare(b.key) || a.line - b.line);

if (AS_JSON) {
  console.log(JSON.stringify({ cssFiles: cssFiles.length, tsxFiles: tsxFiles.length, findings }, null, 2));
  process.exit(0);
}

const baseline = fs.existsSync(BASELINE) ? JSON.parse(read(BASELINE)) : { accepted: [] };
const accepted = new Set(baseline.accepted || []);
const currentKeys = new Set(findings.map((f) => f.key));
const fresh = findings.filter((f) => !accepted.has(f.key));
const stale = [...accepted].filter((k) => !currentKeys.has(k));

if (UPDATE) {
  if (fresh.length) {
    console.error('[design-consistency] --update مرفوض: توجد نتائج جديدة غير مقبولة.');
    for (const f of fresh) console.error(`  ✖ ${f.file}:${f.line} — ${f.detail}`);
    process.exit(1);
  }
  fs.writeFileSync(BASELINE, `${JSON.stringify({
    note: 'انحرافات تناسق/مقاسات معروفة (تقلّص فقط). راجع QA-FINDINGS.md قبل حذف أي إدخال.',
    accepted: [...accepted].filter((k) => currentKeys.has(k)).sort(),
  }, null, 2)}\n`, 'utf8');
  console.log(`[design-consistency] حدَّثت الخط الأساس: ${currentKeys.size} استثناء.`);
  process.exit(0);
}

const byType = {};
for (const f of findings) byType[f.type] = (byType[f.type] || 0) + 1;
console.log(`[design-consistency] css=${cssFiles.length} tsx=${tsxFiles.length} findings=${findings.length} ${JSON.stringify(byType)} accepted=${accepted.size} fresh=${fresh.length} stale=${stale.length}`);
for (const f of fresh) console.error(`  ✖ ${f.file}:${f.line} [${f.type}] ${f.detail}`);
for (const k of stale) console.error(`  ✖ استثناء منتهٍ — احذفه من design-consistency-baseline.json: ${k}`);
if (fresh.length || stale.length) {
  console.error(`[design-consistency] فشل: ${fresh.length} جديد + ${stale.length} منتهٍ.`);
  process.exit(1);
}
console.log('[design-consistency] نجاح: لا انحرافات تناسق/مقاسات جديدة خارج خط الأساس.');
