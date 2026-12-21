/**
 * Golden tests — Phase 4 purchase returns + cheques + ETA foundation, pure, no DB.
 * Run: node scripts/tests/purchase-returns-cheques-eta-golden.mjs
 */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

const SRC = path.join(process.cwd(), 'src', 'lib');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'bravo-pr-cheque-eta-'));
for (const f of ['decimal.ts', 'purchase-return-core.ts', 'cheque-core.ts', 'eta-core.ts', 'permissions.ts', 'permission-routes.ts']) {
  const code = fs.readFileSync(path.join(SRC, f), 'utf8');
  const js = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText.replace(/(from\s+['"])(\.[^'"]*?)(['"])/g, (m, a, s, b) => a + s + (s.endsWith('.js') ? '' : '.js') + b);
  fs.writeFileSync(path.join(OUT, f.replace(/\.ts$/, '.js')), js, 'utf8');
}
const load = (n) => import(pathToFileURL(path.join(OUT, n + '.js')).href);
const D = await load('decimal');
const PR = await load('purchase-return-core');
const CH = await load('cheque-core');
const ETA = await load('eta-core');
const PERM = await load('permission-routes');
const { dec, toFixed, add } = D;

let pass = 0, fail = 0;
const check = (name, fn) => {
  try { fn(); pass++; console.log('PASS', name); }
  catch (e) { fail++; console.log('FAIL', name, '-', e.message); }
};
const eq = (actual, expected) => {
  const a = typeof actual === 'bigint' ? toFixed(actual, 2) : String(actual);
  const e = typeof expected === 'bigint' ? toFixed(expected, 2) : String(expected);
  if (a !== e) throw new Error(`expected ${e}, got ${a}`);
};

// ---------- Purchase returns ----------
// Receipt: line A 10u inventory 660 (net 600 + landed 60), line B 5u 440
// (net 400 + landed 40); totals inventory 1100, landed 100, tax 140 (14%).
check('purchase return amounts reverse receipt cost proportionally', () => {
  const a = PR.receiptLineReturnAmounts({
    receiptLineQuantity: '10', receiptLineInventoryValue: '660',
    receiptInventoryTotal: '1100', receiptTaxTotal: '140', receiptLandedTotal: '100',
    returnQuantity: '4',
  });
  eq(a.inventory, dec('264')); eq(a.netGoods, dec('240'));
  eq(a.landed, dec('24')); eq(a.tax, dec('33.60')); eq(a.payable, dec('273.60'));
  const full = PR.receiptLineReturnAmounts({
    receiptLineQuantity: '5', receiptLineInventoryValue: '440',
    receiptInventoryTotal: '1100', receiptTaxTotal: '140', receiptLandedTotal: '100',
    returnQuantity: '5',
  });
  eq(full.payable, dec('456')); // net 400 + tax 56
});

check('purchase return settlement caps balance and refunds excess cash', () => {
  const s = PR.settlePurchaseReturn({
    payable: '273.60', landed: '24', landedRecovered: false,
    refundMethod: 'balance', supplierBalance: '100',
  });
  eq(s.balanceApplied, dec('100')); eq(s.cashRefund, dec('173.60')); eq(s.landedExpense, dec('24'));
  // Journal balance: debits (balance+cash+expense) = credits (inventory+tax)
  eq(add(s.balanceApplied, s.cashRefund, s.landedExpense), dec('297.60'));
  const cash = PR.settlePurchaseReturn({
    payable: '273.60', landed: '24', landedRecovered: true,
    refundMethod: 'cash', supplierBalance: '9999',
  });
  eq(cash.balanceApplied, dec('0')); eq(cash.cashRefund, dec('297.60')); eq(cash.landedExpense, dec('0'));
  const negative = PR.settlePurchaseReturn({
    payable: '50', landed: '0', landedRecovered: false,
    refundMethod: 'balance', supplierBalance: '-20',
  });
  eq(negative.balanceApplied, dec('0')); eq(negative.cashRefund, dec('50'));
});

check('purchase return caps and avg-cost reversal', () => {
  eq(PR.maxReturnableQuantity('10', '4'), dec('6'));
  eq(PR.maxReturnableQuantity('10', '12'), dec('0'));
  eq(PR.avgCostAfterReturn({ currentQuantity: '100', currentAvg: '10', returnStockQuantity: '20', returnUnitCost: '12' }), dec('9.50'));
  eq(PR.avgCostAfterReturn({ currentQuantity: '20', currentAvg: '10', returnStockQuantity: '20', returnUnitCost: '12' }), dec('10'));
  eq(PR.avgCostAfterReturn({ currentQuantity: '21', currentAvg: '10', returnStockQuantity: '20', returnUnitCost: '12' }), dec('0'));
});

// ---------- Cheques ----------
check('cheque lifecycle transitions', () => {
  eq(CH.nextChequeStatus('issued', 'issued', 'clear'), 'cleared');
  eq(CH.nextChequeStatus('issued', 'issued', 'bounce'), 'bounced');
  eq(CH.nextChequeStatus('received', 'received', 'cancel'), 'cancelled');
  eq(CH.nextChequeStatus('issued', 'cleared', 'bounce'), 'null');
  eq(CH.nextChequeStatus('received', 'bounced', 'clear'), 'null');
  eq(CH.isPendingCheque('issued', 'issued'), 'true');
  eq(CH.isPendingCheque('issued', 'cleared'), 'false');
});

check('cheque journal lines balance for every event', () => {
  for (const direction of ['issued', 'received']) {
    for (const event of ['create', 'clear', 'bounce', 'cancel']) {
      const lines = CH.chequeJournalLines({
        direction, event, amount: '500', supplierId: 's1', customerId: 'c1',
      });
      const debit = lines.reduce((s, l) => add(s, l.debit ?? dec(0)), dec(0));
      const credit = lines.reduce((s, l) => add(s, l.credit ?? dec(0)), dec(0));
      eq(debit, dec('500')); eq(credit, dec('500'));
    }
  }
  const issue = CH.chequeJournalLines({ direction: 'issued', event: 'create', amount: '500', supplierId: 's1' });
  eq(issue[0].account, 'ap_suppliers'); eq(issue[1].account, 'cheques_payable');
  const receive = CH.chequeJournalLines({ direction: 'received', event: 'create', amount: '500', customerId: 'c1' });
  eq(receive[0].account, 'cheques_receivable'); eq(receive[1].account, 'ar_customers');
  const clear = CH.chequeJournalLines({ direction: 'received', event: 'clear', amount: '500', customerId: 'c1' });
  eq(clear[0].account, 'bank');
});

check('cheque party balance deltas', () => {
  eq(CH.chequePartyBalanceDelta('create', '500'), dec('-500'));
  eq(CH.chequePartyBalanceDelta('clear', '500'), dec('0'));
  eq(CH.chequePartyBalanceDelta('bounce', '500'), dec('500'));
  eq(CH.chequePartyBalanceDelta('cancel', '500'), dec('500'));
});

// ---------- ETA ----------
const issuer = {
  type: 'B', id: '123456789', name: 'برافو للمنظفات',
  address: { branchID: '0', country: 'EG', governate: 'القاهرة', regionCity: 'مدينة نصر', street: 'شارع مصطفى النحاس', buildingNumber: '12' },
};
const receiver = {
  type: 'B', id: '987654321', name: 'عميل الجملة',
  address: { country: 'EG', governate: 'الجيزة', regionCity: 'الدقي', street: 'شارع التحرير', buildingNumber: '5' },
};

check('ETA builder computes consistent totals', () => {
  const { payload, validation } = ETA.buildEtaDocument({
    issuer, receiver,
    taxpayerActivityCode: '4690',
    internalID: 'INV-2026-0001',
    dateTimeIssued: '2026-12-21T10:00:00Z',
    extraDiscountAmount: '20',
    lines: [
      { description: 'منظف', itemType: 'GS1', itemCode: '6221234567890', unitType: 'EA', quantity: 10, unitValueEgp: 100, discountAmount: 50, taxRate: 14 },
      { description: 'معطر', itemType: 'EGS', itemCode: 'EGS-123456789-PRF1', unitType: 'LTR', quantity: 2, unitValueEgp: 50, taxRate: 14 },
    ],
  });
  eq(payload.totalSalesAmount, '1100');
  eq(payload.totalDiscountAmount, '50');
  eq(payload.netAmount, '1050');
  eq(payload.taxTotals[0].amount, '144.2');
  eq(payload.totalAmount, '1174.2');
  eq(payload.invoiceLines[0].netTotal, '950');
  eq(payload.invoiceLines[0].taxableItems[0].amount, '130.47');
  if (validation.errors.length) throw new Error(JSON.stringify(validation.errors));
  if (!validation.warnings.some((w) => w.code === 'signature_missing')) {
    throw new Error('signature warning missing');
  }
});

check('ETA builder without tax and foreign currency line', () => {
  const { payload, validation } = ETA.buildEtaDocument({
    issuer, receiver,
    taxpayerActivityCode: '4690', internalID: 'INV-2', dateTimeIssued: '2026-12-21T10:00:00Z',
    lines: [{
      description: 'خامة', itemType: 'GS1', itemCode: '6221234567890', unitType: 'KGM',
      quantity: 3, unitValueEgp: 500, currencySold: 'USD', amountSold: 10, currencyExchangeRate: 50,
    }],
  });
  eq(payload.totalAmount, '1500');
  eq(payload.invoiceLines[0].unitValue.amountSold, '10');
  if (validation.errors.length) throw new Error(JSON.stringify(validation.errors));
});

check('ETA validation catches structural and arithmetic defects', () => {
  const good = ETA.buildEtaDocument({
    issuer, receiver, taxpayerActivityCode: '4690', internalID: 'INV-3',
    dateTimeIssued: '2026-12-21T10:00:00Z',
    lines: [{ description: 'منظف', itemType: 'GS1', itemCode: '6221234567890', unitType: 'EA', quantity: 1, unitValueEgp: 100, taxRate: 14 }],
  }).payload;
  const codes = (mutate) => {
    const copy = JSON.parse(JSON.stringify(good));
    mutate(copy);
    return ETA.validateEtaDocument(copy).errors.map((e) => e.code);
  };
  if (!codes((p) => { p.issuer.id = '123'; }).includes('tax_id')) throw new Error('tax id');
  if (!codes((p) => { delete p.receiver.address.governate; }).includes('address_field')) throw new Error('governate');
  if (!codes((p) => { p.invoiceLines[0].itemCode = 'ABC'; }).includes('gs1_code')) throw new Error('gs1');
  if (!codes((p) => { p.invoiceLines[0].unitType = 'XX'; }).includes('unit_type')) throw new Error('unit');
  if (!codes((p) => { p.totalAmount = 999; }).includes('total_amount')) throw new Error('total');
  if (!codes((p) => { p.taxpayerActivityCode = '46'; }).includes('activity_code')) throw new Error('activity');
  if (!codes((p) => { p.invoiceLines[0].taxableItems[0].amount = 1; }).includes('tax_calc')) throw new Error('tax calc');
  if (!codes((p) => {
    p.invoiceLines[0].unitValue.currencySold = 'USD';
  }).includes('foreign_value')) throw new Error('foreign');
  eq(ETA.validateEtaDocument(null).errors.length, '1');
  eq(ETA.etaUnitTypeForSymbol('كجم'), 'KGM');
  eq(ETA.etaUnitTypeForSymbol('قطعة'), 'EA');
  eq(ETA.etaUnitTypeForSymbol('وحدة غريبة'), 'null');
});

// ---------- Wiring ----------
check('new API families are permission-mapped', () => {
  eq(PERM.isKnownApiFamily('/api/purchase-returns'), 'true');
  eq(PERM.requirementFor('/api/purchase-returns', 'POST').anyOf.join(','), 'purchases:create');
  eq(PERM.requirementFor('/api/cheques', 'POST').anyOf.join(','), 'accounting:create');
  eq(PERM.requirementFor('/api/eta/documents', 'GET').anyOf.join(','), 'accounting:view');
});

check('migration 025 is additive and complete', () => {
  const sql = fs.readFileSync(path.join(process.cwd(), 'scripts/migrations/025_purchase_returns_cheques_eta.sql'), 'utf8');
  for (const table of ['purchase_returns', 'purchase_return_lines', 'cheques', 'cheque_events', 'eta_documents']) {
    if (!sql.includes(`CREATE TABLE IF NOT EXISTS ${table}`)) throw new Error(`missing ${table}`);
  }
  if (/DROP TABLE|DROP COLUMN/i.test(sql)) throw new Error('up migration must be additive');
  const down = fs.readFileSync(path.join(process.cwd(), 'scripts/migrations/025_purchase_returns_cheques_eta.down.sql'), 'utf8');
  if (!down.includes('DROP TABLE IF EXISTS eta_documents')) throw new Error('down migration incomplete');
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
