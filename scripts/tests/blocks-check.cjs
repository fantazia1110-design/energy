#!/usr/bin/env node
/**
 * حارس بنية الكتل (م3).
 *
 * يتحقق من:
 *   1) كل مجلد كتلة تحت src/design/blocks له مدخل في السجل.
 *   2) كل مدخل له id مطابق للمجلد ومعرّف kebab-case.
 *   3) كل كتلة `active` لها ملف تنفيذ موجود ويحتوي `export default`.
 *   4) variants/states/tones/placements غير فارغة.
 *   5) لا كتلة `active` بلا مدخل، ولا مدخل `active` بلا ملف.
 *
 * قراءة فقط. يُشغّل عبر: npm run blocks:check
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const BLOCKS_DIR = path.join(ROOT, 'src/design/blocks');
const REGISTRY_FILE = path.join(BLOCKS_DIR, 'registry.ts');

let failed = false;
const errors = [];
const warnings = [];
const fail = (msg) => {
  failed = true;
  errors.push(msg);
};
const warn = (msg) => warnings.push(msg);

if (!fs.existsSync(REGISTRY_FILE)) {
  console.error('[blocks] سجل الكتل غير موجود: src/design/blocks/registry.ts');
  process.exit(1);
}

const registrySource = fs.readFileSync(REGISTRY_FILE, 'utf8');

/**
 * قراءة بسيطة للسجل من المصدر: نبحث عن كتل `'<id>': { ... }` ثم نقرأ
 * implementationPath/status/variants/states/tones/placements من نص الكائن.
 * لا نستورد TypeScript هنا (السكربت يعمل قبل البناء).
 */
function extractEntries(source) {
  const entries = [];
  const entryRe = /^\s{2}'([a-z0-9-]+)':\s*\{/gm;
  let m;
  const starts = [];
  while ((m = entryRe.exec(source))) starts.push({ id: m[1], index: m.index });
  for (let i = 0; i < starts.length; i += 1) {
    const start = starts[i].index;
    const end = i + 1 < starts.length ? starts[i + 1].index : source.length;
    const body = source.slice(start, end);
    const read = (key) => {
      const re = new RegExp(`${key}:\\s*'([^']+)'`, 'm');
      const hit = body.match(re);
      return hit ? hit[1] : null;
    };
    const readList = (key) => {
      const re = new RegExp(`${key}:\\s*\\[([^\\]]*)\\]`, 'm');
      const hit = body.match(re);
      if (!hit) return [];
      return hit[1]
        .split(',')
        .map((s) => s.trim().replace(/^'|'$/g, ''))
        .filter(Boolean);
    };
    entries.push({
      id: starts[i].id,
      implementationPath: read('implementationPath'),
      status: read('status'),
      variants: readList('variants'),
      states: readList('states'),
      tones: readList('tones'),
      placements: readList('placements'),
    });
  }
  return entries;
}

const entries = extractEntries(registrySource);
if (entries.length === 0) {
  warn('السجل لا يحتوي أي مدخل كتلة بعد.');
}

const blockFolders = fs
  .readdirSync(BLOCKS_DIR, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name);

const registryById = new Map(entries.map((e) => [e.id, e]));

for (const folder of blockFolders) {
  if (!registryById.has(folder)) {
    fail(`مجلد كتلة بلا مدخل في السجل: src/design/blocks/${folder}`);
  }
}

for (const entry of entries) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.id)) {
    fail(`معرّف كتلة غير kebab-case: "${entry.id}"`);
  }
  if (!entry.implementationPath) fail(`الكتلة "${entry.id}" بلا implementationPath.`);
  if (!entry.status) fail(`الكتلة "${entry.id}" بلا status.`);
  if (entry.variants.length === 0) fail(`الكتلة "${entry.id}" بلا variants — ممنوع.`);
  if (entry.states.length === 0) fail(`الكتلة "${entry.id}" بلا states — ممنوع.`);
  if (entry.tones.length === 0) fail(`الكتلة "${entry.id}" بلا tones — ممنوع.`);
  if (entry.placements.length === 0) fail(`الكتلة "${entry.id}" بلا placements — يجب توثيق موضع التركيب.`);

  if (entry.implementationPath) {
    const expected = `src/design/blocks/${entry.id}/index.tsx`;
    if (entry.implementationPath !== expected) {
      fail(`الكتلة "${entry.id}": المسار يجب أن يكون ${expected} (وجد ${entry.implementationPath}).`);
    }
    const abs = path.join(ROOT, entry.implementationPath);
    if (entry.status === 'active') {
      if (!fs.existsSync(abs)) {
        fail(`الكتلة "${entry.id}" نشطة لكن ملفها غير موجود: ${entry.implementationPath}`);
      } else {
        const src = fs.readFileSync(abs, 'utf8');
        if (!/export\s+default\s+/.test(src)) {
          fail(`الكتلة "${entry.id}" نشطة لكن ملفها لا يصدّر default: ${entry.implementationPath}`);
        }
      }
    } else if (entry.status === 'planned' && fs.existsSync(abs)) {
      warn(`الكتلة "${entry.id}" ما زالت planned مع أن ملفها موجود — راجع السجل.`);
    } else if (entry.status === 'deprecated' && !fs.existsSync(abs)) {
      warn(`الكتلة "${entry.id}" deprecated وملفها محذوف — وثّق البديل.`);
    }
  }
}

const active = entries.filter((e) => e.status === 'active').length;
const planned = entries.filter((e) => e.status === 'planned').length;
const deprecated = entries.filter((e) => e.status === 'deprecated').length;

console.log(`[blocks] folders=${blockFolders.length} entries=${entries.length} active=${active} planned=${planned} deprecated=${deprecated}`);
for (const w of warnings) console.log(`  ! ${w}`);
if (failed) {
  for (const e of errors) console.error(`  ✖ ${e}`);
  console.error(`[blocks] فشل: ${errors.length} خطأ.`);
  process.exit(1);
}
console.log('[blocks] نجاح: السجل ومجلدات الكتل متطابقة.');
