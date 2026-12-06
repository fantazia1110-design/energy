#!/usr/bin/env node
/**
 * لوحة مراجعة QA الموحّدة — تشغّل كل الفحوص الساكنة في scripts/tests دون
 * الحاجة إلى node_modules أو سيرفر أو قاعدة بيانات.
 *
 *   node scripts/tests/qa-audit.cjs
 *
 * المجموعات:
 *   سلامة الكود   module-integrity.cjs, reports-debug.mjs (syntax)
 *   سلامة العرض   render-safety.cjs, design-consistency.cjs
 *   التغطية       page-coverage.cjs, route-coverage.cjs
 *   البنية        blocks-check.cjs, blocks-guards.cjs, template-inventory.cjs
 *   التكرار       duplicates-guard.cjs
 *   التصميم       guard-design.mjs (تقرير غير مُلزِم — route drift من صفحة المستخدم)
 *
 * يخرج بصفر فقط إن نجحت كل الفحوص المُلزمة. لا يعدّل أي ملف.
 */
'use strict';

const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = process.cwd();
const TESTS = path.join(ROOT, 'scripts', 'tests');
const SCRIPTS = path.join(ROOT, 'scripts');

const CHECKS = [
  { group: 'سلامة الكود', name: 'module-integrity', file: path.join(TESTS, 'module-integrity.cjs') },
  { group: 'سلامة الكود', name: 'reports-debug syntax', file: path.join(TESTS, 'reports-debug.mjs'), args: ['--check'], directNode: true },
  { group: 'سلامة العرض', name: 'render-safety', file: path.join(TESTS, 'render-safety.cjs') },
  { group: 'سلامة العرض', name: 'design-consistency', file: path.join(TESTS, 'design-consistency.cjs') },
  { group: 'التغطية', name: 'page-coverage', file: path.join(TESTS, 'page-coverage.cjs') },
  { group: 'التغطية', name: 'route-coverage', file: path.join(TESTS, 'route-coverage.cjs') },
  { group: 'البنية', name: 'blocks-check', file: path.join(TESTS, 'blocks-check.cjs') },
  { group: 'البنية', name: 'blocks-guards', file: path.join(TESTS, 'blocks-guards.cjs') },
  { group: 'البنية', name: 'template-inventory', file: path.join(TESTS, 'template-inventory.cjs') },
  { group: 'التكرار', name: 'duplicates-guard', file: path.join(TESTS, 'duplicates-guard.cjs') },
  { group: 'التكرار', name: 'duplicate-functions', file: path.join(TESTS, 'duplicate-functions.cjs') },
  { group: 'التصميم (تقرير)', name: 'design-guard', file: path.join(SCRIPTS, 'guard-design.mjs'), advisory: true },
];

let failures = 0;
const summary = [];
for (const check of CHECKS) {
  // --check يجب أن يسبق اسم الملف، وإلا يمرَّر كوسيطة للسكربط نفسه.
  const args = check.directNode ? [...(check.args || []), check.file] : [check.file, ...(check.args || [])];
  const result = spawnSync(process.execPath, args, {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    env: { ...process.env },
  });
  const ok = result.status === 0 && !result.error;
  const tag = ok ? '✔' : '✖';
  const output = `${result.stdout || ''}${result.stderr || ''}`.trim().split('\n');
  const headline = output.find((l) => l.includes('[qa') || l.includes('success') || l.includes('نجاح') || l.includes('فشل') || l.includes('findings=') || l.includes('findings')) || output[0] || '';
  console.log(`${tag} [${check.group}] ${check.name}${headline ? ` — ${headline.slice(0, 160)}` : ''}`);
  if (!ok) {
    failures += 1;
    for (const line of output.slice(-6)) console.log(`    ${line}`);
  }
  summary.push({ name: check.name, ok, advisory: !!check.advisory });
}

const advisoryDrift = summary.filter((s) => s.advisory && !s.ok).map((s) => s.name);
console.log(`[qa-audit] total=${CHECKS.length} failed=${failures}${advisoryDrift.length ? ` advisory=${advisoryDrift.join(',')}` : ''}`);
if (failures) {
  console.error('[qa-audit] فشل: راجع الفحوص المُشار إليها بـ ✖ أعلاه.');
  process.exit(1);
}
console.log('[qa-audit] نجاح: كل الفحوص الساكنة المُلزمة مرّت.');
