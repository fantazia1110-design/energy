#!/usr/bin/env node
/**
 * كاشف الدوال المكرّرة — يكمّل duplicates-guard الذي يفحص بصمات CSS فقط.
 *
 * يحسب بصمة (hash) لجسم كل دالة/دالة سهمية في src/**\/*.{ts,tsx} بعد إزالة
 * التعليقات والفراغات، ويُبلغ عن جسم متطابق في ملفين أو أكثر (نسخ/لصق).
 * الدوال القصيرة/المولّدة/الاختبارية تُستبعد لأن تشابهها متوقَّع.
 *
 * الأوضاع: --json | --update | الافتراضي (guard مع خط أساس ratchet).
 * لا يلمس كود التطبيق. يُشغّل عبر: node scripts/tests/duplicate-functions.cjs
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { createHash } = require('crypto');

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const BASELINE = path.join(ROOT, 'scripts', 'tests', 'duplicate-functions-baseline.json');
const UPDATE = process.argv.includes('--update');
const AS_JSON = process.argv.includes('--json');

const MIN_LEN = 120;
const MAX_LEN = 6000;
const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');
const read = (p) => fs.readFileSync(p, 'utf8');
const lineOf = (src, index) => src.slice(0, index).split('\n').length;

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function balanced(src, openIndex) {
  let depth = 0;
  for (let i = openIndex; i < src.length; i += 1) {
    if (src[i] === '{') depth += 1;
    else if (src[i] === '}') {
      depth -= 1;
      if (depth === 0) return { text: src.slice(openIndex, i + 1), end: i + 1 };
    }
  }
  return null;
}

const groups = new Map();
for (const file of walk(SRC)) {
  const src = stripComments(read(file));
  const defs = [];
  for (const m of src.matchAll(/(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{/g)) {
    const open = src.indexOf('{', m.index + m[0].length - 1);
    const block = balanced(src, open);
    if (block) defs.push({ name: m[1], body: block.text, line: lineOf(src, m.index) });
  }
  for (const m of src.matchAll(/(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\([^)]*\)\s*(?::[^=]*?)?=>\s*\{/g)) {
    const open = src.indexOf('{', m.index + m[0].length - 1);
    const block = balanced(src, open);
    if (block) defs.push({ name: m[1], body: block.text, line: lineOf(src, m.index) });
  }
  for (const def of defs) {
    const norm = def.body.replace(/\s+/g, '');
    if (norm.length < MIN_LEN || norm.length > MAX_LEN) continue;
    const hash = createHash('sha1').update(norm).digest('hex').slice(0, 12);
    if (!groups.has(hash)) groups.set(hash, []);
    groups.get(hash).push({ file: rel(file), name: def.name, line: def.line });
  }
}

const findings = [];
for (const [hash, sites] of groups) {
  const files = [...new Set(sites.map((s) => s.file))];
  if (files.length < 2) continue;
  findings.push({
    type: 'duplicate-function',
    key: `duplicate-function|${hash}`,
    hash,
    sites: sites.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line),
    detail: `${files.length} ملفات تشترك بنفس جسم الدالة: ${sites.map((s) => `${s.file}:${s.line} ${s.name}`).join(' , ')}`,
  });
}
findings.sort((a, b) => a.key.localeCompare(b.key));

if (AS_JSON) {
  console.log(JSON.stringify({ files: walk(SRC).length, groups: groups.size, findings }, null, 2));
  process.exit(0);
}

const baseline = fs.existsSync(BASELINE) ? JSON.parse(read(BASELINE)) : { accepted: [] };
const accepted = new Set(baseline.accepted || []);
const currentKeys = new Set(findings.map((f) => f.key));
const fresh = findings.filter((f) => !accepted.has(f.key));
const stale = [...accepted].filter((k) => !currentKeys.has(k));

if (UPDATE) {
  if (fresh.length) {
    console.error('[duplicate-functions] --update مرفوض: توجد مجموعات جديدة غير مقبولة.');
    for (const f of fresh) console.error(`  ✖ ${f.detail}`);
    process.exit(1);
  }
  fs.writeFileSync(BASELINE, `${JSON.stringify({
    note: 'نسخ دوال معروفة (تقلّص فقط). غيّر الجسم ⇒ يختفي الهاش ويجب حذف الإدخال.',
    accepted: [...accepted].filter((k) => currentKeys.has(k)).sort(),
  }, null, 2)}\n`, 'utf8');
  console.log(`[duplicate-functions] حدَّثت الخط الأساس: ${currentKeys.size} استثناء.`);
  process.exit(0);
}

console.log(`[duplicate-functions] files=${walk(SRC).length} groups=${groups.size} findings=${findings.length} accepted=${accepted.size} fresh=${fresh.length} stale=${stale.length}`);
for (const f of fresh) console.error(`  ✖ ${f.detail}`);
for (const k of stale) console.error(`  ✖ استثناء منتهٍ — احذفه من duplicate-functions-baseline.json: ${k}`);
if (fresh.length || stale.length) {
  console.error(`[duplicate-functions] فشل: ${fresh.length} جديد + ${stale.length} منتهٍ.`);
  process.exit(1);
}
console.log('[duplicate-functions] نجاح: لا دوال مكرّرة جديدة خارج خط الأساس.');
