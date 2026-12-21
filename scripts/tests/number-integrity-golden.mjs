/**
 * Golden tests — P0 number-bleeding batch (Phase 0), pure math, no DB.
 * Run: node scripts/tests/number-integrity-golden.mjs
 */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

const SRC = path.join(process.cwd(), 'src', 'lib');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'bravo-p0-'));
for (const f of ['decimal.ts', 'costing-integrity.ts', 'units-server.ts', 'permissions.ts', 'permission-routes.ts']) {
  const code = fs.readFileSync(path.join(SRC, f), 'utf8');
  const js = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText.replace(/(from\s+['"])(\.[^'"]*?)(['"])/g, (m, a, s, b) => a + s + (s.endsWith('.js') ? '' : '.js') + b);
  fs.writeFileSync(path.join(OUT, f.replace(/\.ts$/, '.js')), js, 'utf8');
}
const D = await import(pathToFileURL(path.join(OUT, 'decimal.js')).href);
const C = await import(pathToFileURL(path.join(OUT, 'costing-integrity.js')).href);
const U = await import(pathToFileURL(path.join(OUT, 'units-server.js')).href);
const P = await import(pathToFileURL(path.join(OUT, 'permissions.js')).href);
const PR = await import(pathToFileURL(path.join(OUT, 'permission-routes.js')).href);
const { dec, toFixed } = D;

let pass = 0, fail = 0;
const check = (name, fn) => {
  try { fn(); pass++; console.log('PASS', name); }
  catch (e) { fail++; console.log('FAIL', name, '-', e.message); }
};
const eq = (actual, expected) => {
  const a = typeof actual === 'bigint' ? toFixed(actual, 6) : String(actual);
  const e = typeof expected === 'bigint' ? toFixed(expected, 6) : String(expected);
  if (a !== e) throw new Error(`expected ${e}, got ${a}`);
};

// 1) Shortage PO quantity: 5 kg shortage must be "5.000000", never "5000000".
check('shortage qty formatting (no x1,000,000)', () => {
  eq(C.shortageQuantityString(dec('12.5'), dec('7.5')), '5.000000');
  eq(C.shortageQuantityString(dec('7.5'), dec('12.5')), '0.000000');
  eq(C.decToDbString(dec('250.75')), '250.750000');
});

// 2) Packaging BOM: selected container merges, cap/label/carton stay.
check('packaging BOM merge keeps all components', () => {
  const bom = [
    { packagingItemId: 'bottle', quantity: '1' },
    { packagingItemId: 'cap', quantity: '1' },
    { packagingItemId: 'label', quantity: '1' },
    { packagingItemId: 'carton', quantity: '0.083333' },
  ];
  eq(C.mergeSelectedPackaging(bom, 'bottle').length, 4);
  const merged = C.mergeSelectedPackaging(bom.slice(1), 'bottle');
  eq(merged.length, 4);
  eq(merged.map((r) => r.packagingItemId).join(','), 'cap,label,carton,bottle');
  eq(C.mergeSelectedPackaging(bom, null).length, 4);
});

// 3a) Purchase unit conversion: 1 tonne -> 1000 kg; price per tonne -> per kg.
check('purchase unit conversion tonne->kg', () => {
  const units = U.toUnitMap([
    { id: 'kg', symbol: 'كجم', type: 'weight', conversionFactor: '1', isBase: true },
    { id: 'ton', symbol: 'طن', type: 'weight', conversionFactor: '1000', isBase: false },
    { id: 'g', symbol: 'جم', type: 'weight', conversionFactor: '0.001', isBase: false },
  ]);
  eq(U.convertQuantity(dec('1'), 'ton', 'kg', units), dec('1000'));
  eq(U.convertQuantity(dec('500'), 'g', 'kg', units), dec('0.5'));
  const cost = C.receiptLineCost({
    purchaseQty: dec('1'), unitPrice: dec('50000'), stockQty: dec('1000'), exchangeRate: dec('1'),
  });
  eq(cost.unitCostBase, dec('50')); // 50 EGP/kg, not 50000
  eq(cost.inventoryValueBase, dec('50000'));
});

// 3b) Currency + discount + shipping/customs landed into avg cost.
check('currency/discount/landed receipt cost', () => {
  // 100 kg @ $10, rate 50, line discount $50, order discount $50,
  // shipping+customs $100, tax $140 (excluded from inventory).
  const cost = C.receiptLineCost({
    purchaseQty: dec('100'), unitPrice: dec('10'), stockQty: dec('100'), exchangeRate: dec('50'),
    lineDiscount: dec('50'), orderDiscountShare: dec('50'), landedShare: dec('100'), taxShare: dec('140'),
  });
  // inventory = (1000-100+100)*50 = 50000 ; unit = 500
  eq(cost.inventoryValueBase, dec('50000'));
  eq(cost.unitCostBase, dec('500'));
  // payable = (1000-100+140)*50 = 52000 (no shipping/customs to supplier)
  eq(cost.payableBase, dec('52000'));
});

check('landed allocation by value sums exactly', () => {
  const shares = C.allocateByValue([dec('300'), dec('100')], dec('40'));
  eq(shares[0], dec('30')); eq(shares[1], dec('10'));
  const odd = C.allocateByValue([dec('1'), dec('1'), dec('1')], dec('10'));
  eq(toFixed(odd.reduce((s, v) => s + v, 0n), 6), '10.000000');
});

// 4) Opening balance cost.
check('opening balance cost + moving average', () => {
  eq(C.openingUnitCost({ currentPrice: '80' }), dec('80'));
  eq(C.openingUnitCost({ explicitCost: '65', currentPrice: '80' }), dec('65'));
  // opening 100 @80 then buy 100 @100 -> avg 90 (not diluted by zero-cost opening)
  eq(C.movingAverageCost(dec('100'), dec('80'), dec('100'), dec('100')), dec('90'));
  eq(C.movingAverageCost(dec('0'), dec('0'), dec('50'), dec('70')), dec('70'));
});

// 5) COGS from average + product avg update on production output.
check('product avg on output + COGS from average', () => {
  // stock 100 @ avg 10, new batch 100 @ 20 -> avg 15; COGS uses 15 not 20.
  eq(C.productAvgAfterOutput(dec('100'), dec('10'), dec('100'), dec('20')), dec('15'));
  eq(C.cogsUnitCost({ avgCost: '15', productionCost: '20', purchasePrice: '12' }), dec('15'));
  eq(C.cogsUnitCost({ avgCost: '0', productionCost: '20', purchasePrice: '12' }), dec('20'));
  eq(C.cogsUnitCost({ avgCost: '0', productionCost: '0', purchasePrice: '12' }), dec('12'));
});

// 6) Waste consumption + lab waste.
check('waste consumed; lab waste quantity', () => {
  eq(C.consumptionQuantity(dec('900'), dec('100')), dec('1000'));
  eq(C.consumptionQuantity(dec('900'), dec('0')), dec('900'));
  eq(C.labWastageQuantity(dec('1000'), dec('3')), dec('30'));
  eq(C.labWastageQuantity(dec('1000'), dec('0')), dec('0'));
});

// 7a) Cancelled journal: original (reversed) + reversal (posted) net zero.
check('cancelled entries net zero in reports', () => {
  eq(C.journalStatusCountsInReports('posted'), true);
  eq(C.journalStatusCountsInReports('reversed'), true);
  eq(C.journalStatusCountsInReports('draft'), false);
});

// 7b) Income statement deducts returns.
check('income statement returns deducted', () => {
  const t = C.incomeStatementTotals([
    { code: '4100', type: 'revenue', d: '0', c: '1000', normal_balance: 'credit' },
    { code: '4200', type: 'revenue', d: '200', c: '0', normal_balance: 'debit' },
    { code: '5100', type: 'expense', d: '500', c: '0', normal_balance: 'debit' },
    { code: '5200', type: 'expense', d: '100', c: '0', normal_balance: 'debit' },
  ]);
  eq(t.netSales, dec('800'));
  eq(t.grossProfit, dec('300'));
  eq(t.netProfit, dec('200'));
});

// 7c) Return tax share + return cost unit semantics.
check('return tax share', () => {
  // invoice taxable 1000, tax 140; return net 250 -> tax 35; gross 285.
  eq(C.returnTaxShare(dec('250'), dec('140'), dec('1000')), dec('35'));
  eq(C.returnTaxShare(dec('250'), dec('0'), dec('1000')), dec('0'));
});

// 8) Sales foreign currency: $100 sale @ rate 50, $10 discount, $12.6 tax,
// $50 paid, COGS 2000 EGP -> base total 5130, paid 2500, profit 2500.
check('sales foreign currency conversion to base', () => {
  const b = C.saleAmountsBase({
    subtotal: dec('100'), discount: dec('10'), tax: dec('12.6'),
    paid: dec('50'), costTotal: dec('2000'), exchangeRate: dec('50'),
  });
  eq(b.subtotal, dec('5000')); eq(b.discount, dec('500'));
  eq(b.taxable, dec('4500')); eq(b.tax, dec('630'));
  eq(b.total, dec('5130')); eq(b.paid, dec('2500'));
  eq(b.remaining, dec('2630')); eq(b.profit, dec('2500'));
  // base currency is identity
  const egp = C.saleAmountsBase({
    subtotal: dec('100'), discount: dec('0'), tax: dec('14'),
    paid: dec('114'), costTotal: dec('60'), exchangeRate: dec('1'),
  });
  eq(egp.total, dec('114')); eq(egp.profit, dec('40'));
});

// 9) Warehouse outbound allocation: split across rows, never clamp, null if short.
check('warehouse outbound allocation strict', () => {
  const rows = [
    { warehouseId: 'a', quantity: dec('30'), reservedQuantity: dec('10') },
    { warehouseId: 'b', quantity: dec('50'), reservedQuantity: dec('0') },
  ];
  const alloc = C.allocateWarehouseOutbound(rows, dec('60'));
  eq(alloc.length, 2);
  eq(alloc[0].warehouseId, 'b'); eq(alloc[0].take, dec('50'));
  eq(alloc[1].warehouseId, 'a'); eq(alloc[1].take, dec('10'));
  // available = 70 (80 - 10 reserved); 71 must fail, not clamp
  eq(C.allocateWarehouseOutbound(rows, dec('71')), null);
  // consuming the reservation itself may use the full 80
  const consume = C.allocateWarehouseOutbound(rows, dec('80'), { ignoreReserved: true });
  eq(consume.reduce((sum, x) => sum + x.take, 0n), dec('80'));
});

// 10) Permissions: accounting module, custom role replaces preset, admin bypass.
check('accounting module + custom role respected', () => {
  eq(PR.requirementFor('/api/accounting/journal', 'POST').anyOf.join(','), 'accounting:create');
  eq(PR.requirementFor('/accounting', 'GET').anyOf.join(','), 'accounting:view');
  // accountant can post journals; sales_manager cannot view GL
  eq(P.hasPermission('accountant', [], 'accounting:create'), true);
  eq(P.hasPermission('sales_manager', [], 'accounting:view'), false);
  // custom role replaces preset: sales_manager with a view-only custom role
  // loses sales:delete; extra user permissions still add on top
  eq(P.hasPermission('sales_manager', [], 'sales:delete', ['sales:view']), false);
  eq(P.hasPermission('sales_manager', [], 'sales:view', ['sales:view']), true);
  eq(P.hasPermission('sales_manager', ['reports:view'], 'reports:view', ['sales:view']), true);
  // empty custom role = no preset rights; admin always bypasses (demo admin safe)
  eq(P.hasPermission('manager', [], 'sales:view', []), false);
  eq(P.hasPermission('admin', [], 'accounting:delete', []), true);
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
