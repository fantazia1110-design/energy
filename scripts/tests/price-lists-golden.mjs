/**
 * Golden tests — Phase 2 price lists / effective wholesale price, pure, no DB.
 * Run: node scripts/tests/price-lists-golden.mjs
 */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

const SRC = path.join(process.cwd(), 'src', 'lib');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'bravo-price-'));
for (const f of ['decimal.ts', 'price-resolution.ts', 'price-list-input.ts', 'permissions.ts', 'permission-routes.ts']) {
  const code = fs.readFileSync(path.join(SRC, f), 'utf8');
  const js = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText.replace(/(from\s+['"])(\.[^'"]*?)(['"])/g, (m, a, s, b) => a + s + (s.endsWith('.js') ? '' : '.js') + b);
  fs.writeFileSync(path.join(OUT, f.replace(/\.ts$/, '.js')), js, 'utf8');
}
const D = await import(pathToFileURL(path.join(OUT, 'decimal.js')).href);
const P = await import(pathToFileURL(path.join(OUT, 'price-resolution.js')).href);
const I = await import(pathToFileURL(path.join(OUT, 'price-list-input.js')).href);
const PR = await import(pathToFileURL(path.join(OUT, 'permission-routes.js')).href);
const { dec, toFixed } = D;

let pass = 0, fail = 0;
const check = (name, fn) => {
  try { fn(); pass++; console.log('PASS', name); }
  catch (e) { fail++; console.log('FAIL', name, '-', e.message); }
};
const eq = (actual, expected) => {
  const a = typeof actual === 'bigint' ? toFixed(actual, 4) : String(actual);
  const e = typeof expected === 'bigint' ? toFixed(expected, 4) : String(expected);
  if (a !== e) throw new Error(`expected ${e}, got ${a}`);
};

const product = { id: 'p1', wholesalePrice: '80', retailPrice: '100' };
const now = new Date('2026-12-21T12:00:00Z');
const lists = [
  { id: 'retail-default', kind: 'retail', section: 'detergents', isDefault: true, isActive: true },
  { id: 'wholesale-default', kind: 'wholesale', section: 'detergents', isDefault: true, isActive: true },
  { id: 'vip', kind: 'custom', section: null, isDefault: false, isActive: true },
  { id: 'expired', kind: 'wholesale', section: 'detergents', isDefault: false, isActive: true, effectiveTo: '2026-01-01T00:00:00Z' },
  { id: 'future', kind: 'wholesale', section: 'detergents', isDefault: false, isActive: true, effectiveFrom: '2027-01-01T00:00:00Z' },
  { id: 'perfumes-only', kind: 'wholesale', section: 'perfumes', isDefault: false, isActive: true },
];

// 1) Wholesale is no longer dead; '0' means unset (old ?? fallback never fired).
check('effective product price by type with zero fallback', () => {
  eq(P.effectiveProductPrice(product, 'wholesale').price, dec('80'));
  eq(P.effectiveProductPrice(product, 'wholesale').source, 'product_wholesale');
  eq(P.effectiveProductPrice(product, 'retail').price, dec('100'));
  eq(P.effectiveProductPrice({ wholesalePrice: '0', retailPrice: '100' }, 'wholesale').price, dec('100'));
  eq(P.effectiveProductPrice({ wholesalePrice: '80', retailPrice: '0' }, 'retail').price, dec('80'));
  eq(P.effectiveProductPrice({ wholesalePrice: '0', retailPrice: '0' }, 'retail').price, dec('0'));
});

// 2) Quantity tiers: highest reached min_quantity wins; zero-price rows ignored.
check('quantity tier picking', () => {
  const items = [
    { productId: 'p1', minQuantity: '1', unitPrice: '90' },
    { productId: 'p1', minQuantity: '12', unitPrice: '75' },
    { productId: 'p1', minQuantity: '50', unitPrice: '0' },
    { productId: 'other', minQuantity: '1', unitPrice: '1' },
  ];
  eq(P.pickPriceListItem(items, 'p1', dec('1')).unitPrice, '90');
  eq(P.pickPriceListItem(items, 'p1', dec('11.5')).unitPrice, '90');
  eq(P.pickPriceListItem(items, 'p1', dec('12')).unitPrice, '75');
  eq(P.pickPriceListItem(items, 'p1', dec('100')).unitPrice, '75');
  eq(P.pickPriceListItem(items, 'missing', dec('100')), 'null');
});

// 3) List precedence: explicit > customer > default-by-type > none.
check('price list precedence', () => {
  const base = { section: 'detergents', at: now };
  eq(P.choosePriceList(lists, { ...base, requestedId: 'vip', customerListId: 'wholesale-default', priceType: 'retail' }).list.id, 'vip');
  eq(P.choosePriceList(lists, { ...base, customerListId: 'vip', priceType: 'wholesale' }).list.id, 'vip');
  eq(P.choosePriceList(lists, { ...base, priceType: 'wholesale' }).list.id, 'wholesale-default');
  eq(P.choosePriceList(lists, { ...base }).list.id, 'retail-default');
  eq(P.choosePriceList(lists, { ...base, section: 'cosmetics', priceType: 'wholesale' }).list, 'null');
  // A wholesale list makes the invoice wholesale even if retail was requested.
  eq(P.choosePriceList(lists, { ...base, requestedId: 'wholesale-default', priceType: 'retail' }).priceType, 'wholesale');
});

// 4) Explicit bad list errors loudly; expired customer list falls back.
check('explicit list errors, assigned expiry falls back', () => {
  const base = { section: 'detergents', at: now };
  if (!P.choosePriceList(lists, { ...base, requestedId: 'nope' }).error) throw new Error('missing list must error');
  if (!P.choosePriceList(lists, { ...base, requestedId: 'expired' }).error) throw new Error('expired list must error');
  if (!P.choosePriceList(lists, { ...base, requestedId: 'future' }).error) throw new Error('future list must error');
  if (!P.choosePriceList(lists, { ...base, requestedId: 'perfumes-only' }).error) throw new Error('wrong section must error');
  eq(P.choosePriceList(lists, { ...base, customerListId: 'expired', priceType: 'wholesale' }).list.id, 'wholesale-default');
});

// 5) End-to-end default resolution: list tier beats product wholesale.
check('resolve default unit price base', () => {
  const items = [{ productId: 'p1', minQuantity: '12', unitPrice: '75' }];
  const bulk = P.resolveDefaultUnitPriceBase({ product, priceType: 'wholesale', listItems: items, quantity: dec('24') });
  eq(bulk.priceBase, dec('75')); eq(bulk.source, 'price_list');
  const small = P.resolveDefaultUnitPriceBase({ product, priceType: 'wholesale', listItems: items, quantity: dec('2') });
  eq(small.priceBase, dec('80')); eq(small.source, 'product_wholesale');
  const retail = P.resolveDefaultUnitPriceBase({ product, priceType: 'retail', listItems: [], quantity: dec('2') });
  eq(retail.priceBase, dec('100')); eq(retail.source, 'product_retail');
});

// 6) Input validation: no zero prices, no duplicate tiers, sane window.
check('price list input validation', () => {
  const pid = '123e4567-e89b-12d3-a456-426614174000';
  const ok = I.parsePriceListInput({
    name: { ar: 'جملة' }, kind: 'wholesale', section: 'detergents', isDefault: true,
    items: [{ productId: pid, minQuantity: 12, unitPrice: '75.5' }],
  });
  if ('error' in ok) throw new Error(ok.error);
  eq(ok.value.items[0].unitPrice, '75.5000');
  eq(ok.value.items[0].minQuantity, '12.0000');
  const bad = [
    { name: { ar: '' } },
    { name: { ar: 'x' }, kind: 'vip' },
    { name: { ar: 'x' }, section: 'food' },
    { name: { ar: 'x' }, effectiveFrom: '2027-01-01', effectiveTo: '2026-01-01' },
    { name: { ar: 'x' }, items: [{ productId: pid, unitPrice: '0' }] },
    { name: { ar: 'x' }, items: [{ productId: pid, unitPrice: '-5' }] },
    { name: { ar: 'x' }, items: [{ productId: 'nope', unitPrice: '5' }] },
    { name: { ar: 'x' }, items: [
      { productId: pid, minQuantity: '12', unitPrice: '75' },
      { productId: pid, minQuantity: '12.0000', unitPrice: '70' },
    ] },
  ];
  for (const body of bad) {
    if (!('error' in I.parsePriceListInput(body))) throw new Error(`should reject ${JSON.stringify(body)}`);
  }
});

// 7) New API family is permission-mapped (fail-closed in SaaS mode otherwise).
check('price-lists permission mapping', () => {
  eq(PR.isKnownApiFamily('/api/price-lists'), 'true');
  eq(PR.requirementFor('/api/price-lists', 'POST').anyOf.join(','), 'sales:create,pos:create');
  eq(PR.requirementFor('/api/price-lists/abc', 'DELETE').anyOf.join(','), 'sales:delete,pos:delete');
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
