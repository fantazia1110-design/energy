/**
 * Lots wiring tests — receiving creates lots, production consumes FEFO and
 * outputs its own lot, and the lots UI is wired into nav/tabs/routes.
 * Pure source assertions, no DB. Run: node scripts/tests/lots-wiring-test.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
let pass = 0, fail = 0;
const check = (name, fn) => {
  try { fn(); pass++; console.log('PASS', name); }
  catch (e) { fail++; console.log('FAIL', name, '-', e.message); }
};
const has = (src, needle) => { if (!src.includes(needle)) throw new Error(`missing: ${needle}`); };

const purchasing = read('src/lib/purchasing-service.ts');
const production = read('src/lib/production-service.ts');
const view = read('src/components/sections/views/LotsView.tsx');

check('receiving passes batch/expiry/manufacture as lot to moveStock', () => {
  has(purchasing, 'lot: hasLotData({ lotNumber: line.batchNumber, expiryDate: line.expiryDate, manufactureDate: line.manufactureDate })');
  has(purchasing, "sourceType: 'goods_receipt'");
  has(purchasing, 'unitCost: line.unitCostBase');
  has(purchasing, 'supplierId,');
});

check('receiving writes created lotId back to the receipt line', () => {
  has(purchasing, '.set({ lotId: moved.lotId })');
  has(purchasing, 'eq(goodsReceiptLines.id, line.lineId)');
});

check('duplicate PO lines with different lots are not merged', () => {
  has(purchasing, "line.batchNumber?.trim() ?? '', line.expiryDate ?? '', line.manufactureDate ?? ''");
});

check('invalid lot dates rejected as PurchaseError, not 500', () => {
  has(purchasing, 'const lotInvalid = validateLotInput({');
  has(purchasing, 'if (lotInvalid) throw new PurchaseError(');
});

check('production reserves FEFO lots in the consumption warehouse', () => {
  has(production, "warehouseId: line.kind==='packaging'?(plan.packagingWarehouseId||batch.consumptionWarehouseId):batch.consumptionWarehouseId");
  has(production, 'warehouseId: plan.packagingWarehouseId||batch.consumptionWarehouseId');
});

check('production consumption records FEFO allocations per line', () => {
  has(production, 'const consumedMove = await moveProductionStock(tx, {');
  has(production, 'lotAllocations: consumedMove.lotAllocations.map(');
  has(production, 'quantity: toFixed(a.take, 4)');
  has(production, 'lotShortage: toFixed(consumedMove.lotShortage, 4)');
});

check('finished product enters stock as a lot named by batch number', () => {
  has(production, 'lotNumber: batch.batchNumber');
  has(production, "sourceType: 'production_batch'");
  has(production, 'outputLotId: outputMove.lotId');
});

check('lots view uses central primitives and the lots API', () => {
  has(view, "from '@/components/templates/FormTemplates'");
  has(view, "from '@/design/primitives/table/DataTable'");
  has(view, "from '@/design/primitives/Badge'");
  has(view, '/api/inventory/lots?');
  has(view, 'اللوتات والصلاحية');
  if (/bg-white|#fff\b|#ffffff/i.test(view)) throw new Error('hardcoded white background (white-on-white risk)');
});

check('navigation, tab, hub card and routes wired', () => {
  has(read('src/config/navigation.ts'), "{ key: 'inv-lots', label: 'اللوتات والصلاحية', path: '/inventory/lots', icon: Layers }");
  const tabs = read('src/components/sections/InventoryWarehousesTabs.tsx');
  has(tabs, "key: 'lots', label: 'اللوتات والصلاحية'");
  has(tabs, '<LotsView sectionId={sectionId} />');
  has(read('src/components/sections/views/InventoryView.tsx'), "href: `${base}/inventory/lots`");
  has(read('src/app/inventory/lots/page.tsx'), 'InventoryLotsViewPage');
  has(read('src/app/[section]/inventory/lots/page.tsx'), 'InventoryLotsViewPage sectionId={sectionId}');
  has(read('src/sections/inventory/pages/index.ts'), "export { default as InventoryLotsViewPage } from './lots';");
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
