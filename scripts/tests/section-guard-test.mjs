import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import ts from 'typescript';

// Load the real helper (transpiled) — logic under test, not a copy.
const src = readFileSync(new URL('../../src/lib/api-section.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const mod = await import(`data:text/javascript,${encodeURIComponent(js)}`);
const { requestedSection, invalidSectionParam, sectionGuardFails, isSectionMove } = mod;

const req = (url, referer) => ({
  nextUrl: new URL(url, 'http://x.test'),
  headers: new Headers(referer ? { referer } : {}),
});

// explicit ?section= wins; referer section is the fallback; global page = no guard
assert.equal(requestedSection(req('/api/products/1?section=perfumes', 'http://x.test/detergents/products')), 'perfumes');
assert.equal(requestedSection(req('/api/products/1', 'http://x.test/cosmetics/products/1')), 'cosmetics');
assert.equal(requestedSection(req('/api/products/1', 'http://x.test/products/1')), null);
assert.equal(requestedSection(req('/api/products/1')), null);
assert.equal(invalidSectionParam(req('/api/products/1?section=nope')), true);
assert.equal(invalidSectionParam(req('/api/products/1?section=detergents')), false);

// other-section record hidden; same-section and shared (null) shown
assert.equal(sectionGuardFails('cosmetics', 'detergents'), true);
assert.equal(sectionGuardFails('detergents', 'detergents'), false);
assert.equal(sectionGuardFails(null, 'detergents'), false);
assert.equal(sectionGuardFails('cosmetics', null), false);

// section is immutable on update; assigning a shared record is not a move
assert.equal(isSectionMove('detergents', 'cosmetics'), true);
assert.equal(isSectionMove('detergents', 'detergents'), false);
assert.equal(isSectionMove('detergents', undefined), false);
assert.equal(isSectionMove('detergents', null), true);
assert.equal(isSectionMove(null, 'cosmetics'), false);

// Wiring: every section-bearing detail route uses the guard; print/reports org-scoped;
// production list honours a date filter and rejects an invalid section.
const root = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const detailRoutes = [
  'src/app/api/products/[id]/route.ts', 'src/app/api/customers/[id]/route.ts',
  'src/app/api/suppliers/[id]/route.ts', 'src/app/api/raw-materials/[id]/route.ts',
  'src/app/api/formulas/[id]/route.ts', 'src/app/api/invoices/[id]/route.ts',
  'src/app/api/expenses/[id]/route.ts', 'src/app/api/categories/[id]/route.ts',
  'src/app/api/warehouses/[id]/route.ts', 'src/app/api/price-lists/[id]/route.ts',
  'src/app/api/production-batches/[id]/route.ts', 'src/app/api/purchase-orders/[id]/route.ts',
  'src/app/api/goods-receipts/[id]/route.ts', 'src/app/api/cheques/[id]/route.ts',
  'src/app/api/purchase-returns/[id]/route.ts', 'src/app/api/pos/held/[id]/route.ts',
  'src/app/api/pos/shifts/[id]/route.ts', 'src/app/api/customers/[id]/payments/route.ts',
  'src/app/api/suppliers/[id]/payments/route.ts', 'src/app/api/invoices/[id]/returns/route.ts',
  'src/app/api/products/[id]/barcodes/route.ts', 'src/app/api/products/[id]/packaging/route.ts',
  'src/app/api/raw-materials/[id]/prices/route.ts',
  'src/app/api/production-batches/[id]/availability/route.ts',
];
for (const p of detailRoutes) {
  assert.ok(existsSync(new URL(p, root)), p);
  assert.match(read(p), /sectionGuardFails/, `${p} must guard by section`);
}
for (const p of [
  'src/app/print/invoice/[id]/page.tsx',
  'src/app/print/purchase-order/[id]/page.tsx',
  'src/app/print/production-shortage/[id]/page.tsx',
]) {
  const s = read(p);
  assert.match(s, /getSessionFromRequest/, `${p} must require a session`);
  assert.match(s, /organizationId/, `${p} must scope by organization`);
  assert.doesNotMatch(s, /getOrganizationProfile\(\)/, `${p} must not print the first org`);
}
const reports = read('src/app/api/reports/summary/route.ts');
assert.match(reports, /getSessionFromRequest/);
assert.ok((reports.match(/orgScope\(/g) || []).length >= 8, 'reports summary org-scopes every query');
const prod = read('src/app/api/production-batches/route.ts');
assert.match(prod, /dateFrom/);
assert.match(prod, /coalesce\(\$\{productionBatches\.plannedStartDate\}/);
assert.match(prod, /القسم غير صالح/);

console.log('section-guard-test: OK');
