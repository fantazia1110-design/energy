/**
 * اختبار واجهتي مرتجعات الشراء والشيكات — بلا قاعدة بيانات:
 * 1) دوال التسميات والحالات النقية (purchase-returns-cheques-ui).
 * 2) ربط التنقل والمسارات والشاشات بنقاط الـAPI الموجودة فعلًا.
 * التشغيل: node scripts/tests/purchase-returns-cheques-ui-test.mjs
 */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'bravo-pr-cheques-ui-'));
const code = read('src/lib/purchase-returns-cheques-ui.ts');
fs.writeFileSync(
  path.join(OUT, 'ui.js'),
  ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText,
  'utf8'
);
const UI = await import(pathToFileURL(path.join(OUT, 'ui.js')).href);

let pass = 0;
let fail = 0;
const check = (name, fn) => {
  try {
    fn();
    pass++;
    console.log('PASS', name);
  } catch (e) {
    fail++;
    console.log('FAIL', name, '-', e.message);
  }
};
const eq = (actual, expected) => {
  if (actual !== expected) throw new Error(`expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
};
const includes = (haystack, needle, label) => {
  if (!haystack.includes(needle)) throw new Error(`${label} missing: ${needle}`);
};

/* ── التسميات والحالات ── */
check('cheque status labels differ by direction', () => {
  eq(UI.chequeStatusLabel('issued', 'issued'), 'قيد الصرف');
  eq(UI.chequeStatusLabel('received', 'received'), 'قيد التحصيل');
  eq(UI.chequeStatusLabel('issued', 'cleared'), 'صُرف من البنك');
  eq(UI.chequeStatusLabel('received', 'cleared'), 'حُصّل في البنك');
  eq(UI.chequeStatusLabel('issued', 'bounced'), 'مرتد');
  eq(UI.chequeStatusLabel('received', 'cancelled'), 'ملغي');
  eq(UI.chequeDirectionLabel('issued'), 'صادر لمورد');
  eq(UI.chequeDirectionLabel('received'), 'وارد من عميل');
  eq(UI.chequeActionLabel('issued', 'clear'), 'صرف الشيك');
  eq(UI.chequeActionLabel('received', 'clear'), 'تحصيل الشيك');
});

check('pending and overdue follow server lifecycle', () => {
  eq(UI.isChequePending('issued', 'issued'), true);
  eq(UI.isChequePending('received', 'received'), true);
  eq(UI.isChequePending('issued', 'cleared'), false);
  eq(UI.isChequeOverdue('issued', 'issued', '2026-12-20', '2026-12-21'), true);
  eq(UI.isChequeOverdue('issued', 'issued', '2026-12-21', '2026-12-21'), false);
  eq(UI.isChequeOverdue('received', 'cleared', '2026-12-20', '2026-12-21'), false);
});

check('purchase return labels and remaining quantity', () => {
  eq(UI.purchaseReturnStatusLabel('posted'), 'مُرحّل');
  eq(UI.refundMethodLabel('balance'), 'خصم من رصيد المورد');
  eq(UI.refundMethodLabel('cash'), 'استرداد نقدي');
  eq(UI.remainingReturnable('10', '4'), 6);
  eq(UI.remainingReturnable('5', '7'), 0);
  eq(UI.remainingReturnable('2.5', '0.25'), 2.25);
});

/* ── ربط الشاشات بالـAPI ── */
check('purchase returns view uses existing endpoints and fields', () => {
  const view = read('src/components/sections/views/PurchaseReturnsView.tsx');
  includes(view, '/api/purchase-returns', 'list/create endpoint');
  includes(view, '/api/goods-receipts', 'receipts endpoint');
  includes(view, 'receiptLineId', 'return line link');
  includes(view, 'refundMethod', 'settlement method');
  includes(view, 'landedRecovered', 'landed recovery');
  includes(view, "status === 'posted'", 'posted receipts only');
});

check('cheques view uses existing endpoints and transitions', () => {
  const view = read('src/components/sections/views/ChequesView.tsx');
  includes(view, '/api/cheques', 'cheques endpoint');
  includes(view, '/transition', 'transition endpoint');
  for (const action of ["'clear'", "'bounce'", "'cancel'"]) includes(view, action, 'cheque action');
  includes(view, 'supplierId', 'issued party');
  includes(view, 'customerId', 'received party');
  includes(view, 'dueDate', 'due date');
});

/* ── التنقل والمسارات ── */
check('navigation and routes are wired inside sections', () => {
  const nav = read('src/config/navigation.ts');
  includes(nav, "path: '/purchases/returns'", 'returns nav child');
  includes(nav, "key: 'cheques'", 'cheques nav item');
  includes(nav, "path: '/cheques'", 'cheques nav path');
  for (const rel of [
    'src/app/purchases/returns/page.tsx',
    'src/app/[section]/purchases/returns/page.tsx',
    'src/app/cheques/page.tsx',
    'src/app/[section]/cheques/page.tsx',
  ]) {
    if (!exists(rel)) throw new Error(`route missing: ${rel}`);
  }
  includes(read('src/app/[section]/purchases/returns/page.tsx'), 'defaultTab="returns"', 'returns tab route');
  includes(read('src/app/[section]/cheques/page.tsx'), 'ChequesView', 'cheques section route');
});

check('purchases tab renders returns view embedded', () => {
  includes(read('src/components/sections/views/PurchasesView.types.ts'), "'returns'", 'PurchasesTab');
  const purchases = read('src/components/sections/views/PurchasesView.tsx');
  includes(purchases, "label: 'مرتجعات الشراء'", 'returns tab label');
  includes(purchases, '<PurchaseReturnsView sectionId={sectionId} embedded />', 'embedded returns view');
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
