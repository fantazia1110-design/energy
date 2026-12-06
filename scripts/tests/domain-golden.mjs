/**
 * Golden tests for pure domain functions — no DB, no browser, no app server.
 * Covers items prior reports marked NOT TESTED (pure currency/margin/unit math).
 * Approach: transpile the .ts sources to a temp ESM dir, then import them.
 * Run: node scripts/tests/domain-golden.mjs
 */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

const SRC = path.join(process.cwd(), 'src', 'lib');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'bravo-golden-'));
const TARGETS = ['decimal.ts', 'pricing.ts', 'currency-code.ts', 'number-format.ts', 'currencies.ts', 'units-server.ts'];

for (const f of TARGETS) {
  const code = fs.readFileSync(path.join(SRC, f), 'utf8');
  const js = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, verbatimModuleSyntax: false },
  }).outputText;
  // ESM requires explicit extensions on relative specifiers.
  const fixed = js
    .replace(/(from\s+['"])(\.[^'"]*?)(['"])/g, (m, a, spec, b) => a + spec + (spec.endsWith('.js') ? '' : '.js') + b)
    /* alias التطبيق `@/lib/x` ⇒ ملف مجاور في مجلد الناتج (كل الأهداف في مجلد واحد) */
    .replace(/(from\s+['"])@\/lib\/([^'"]+)(['"])/g, (m, a, spec, b) => a + './' + spec.replace(/\.ts$/, '') + '.js' + b);
  fs.writeFileSync(path.join(OUT, f.replace(/\.ts$/, '.js')), fixed, 'utf8');
}

/* بديل صامت لوحدة مزامنة الإعدادات (client-only) — الاختبار ده للدومين النقي فقط */
fs.writeFileSync(
  path.join(OUT, 'settings-sync.js'),
  'export function pushLocalSetting() {}\nexport function hydrateSettingsFromServer() {}\nexport const DISPLAY_SETTING_KEYS = {};\n',
  'utf8',
);

const load = (n) => import(pathToFileURL(path.join(OUT, n + '.js')).href);
const D = await load('decimal');
const P = await load('pricing');
const U = await load('units-server');
const CUR = await load('currencies');

let pass = 0, fail = 0;
const rows = [];
const check = (name, fn) => {
  try { fn(); pass++; rows.push({ s: 'PASS', name }); }
  catch (e) { fail++; rows.push({ s: 'FAIL', name, e: String(e.message).slice(0, 160) }); }
};
const eq = (a, b, tol = 0) => {
  const x = Number(a), y = Number(b);
  if (!Number.isFinite(x)) throw new Error(`not finite: ${a}`);
  if (Math.abs(x - y) > tol) throw new Error(`expected ${y}, got ${x}`);
};
const throws = (fn, re) => {
  try { fn(); } catch (e) { if (re && !re.test(e.message)) throw new Error(`wrong message: ${e.message}`); return; }
  throw new Error('expected a throw, got none');
};

/* ── 1. Margin / pricing ── */
check('margin 0% → price == cost', () => eq(P.priceFromCostAndMargin(100, 0), 100, 1e-9));
check('margin 30% → cost/(1-0.3)', () => eq(P.priceFromCostAndMargin(70, 30), 100, 1e-9));
check('margin 99.9% finite & large', () => {
  const v = P.priceFromCostAndMargin(1, 99.9);
  if (!Number.isFinite(v) || v < 999) throw new Error(`bad ${v}`);
});
check('margin 100% rejected', () => throws(() => P.priceFromCostAndMargin(100, 100), /أقل من 100/));
check('margin -1 rejected', () => throws(() => P.priceFromCostAndMargin(100, -1)));
check('margin NaN rejected', () => throws(() => P.priceFromCostAndMargin(100, NaN)));
check('zero cost rejected', () => throws(() => P.priceFromCostAndMargin(0, 30)));
check('marginPct(100,70) == 30', () => eq(P.marginPct(100, 70), 30, 1e-9));
check('margin != markup', () => {
  const m = P.marginPct(130, 100), k = P.markupPct(130, 100);
  if (Math.abs(m - 23.076923) > 1e-4) throw new Error(`margin ${m}`);
  if (Math.abs(k - 30) > 1e-9) throw new Error(`markup ${k}`);
});

/* ── 2. Decimal engine ── */
check('0.1 + 0.2 == 0.30 (no float drift)', () => eq(D.toFixed(D.add('0.1', '0.2'), 2), '0.30'));
check('divide by zero throws', () => throws(() => D.div(1, 0)));
check('25% of 200 == 50', () => eq(D.toFixed(D.percentOf(200, 25), 2), '50.00'));
check('percent total exactly 100 valid', () => {
  if (!D.isPercentTotalValid(['33.333333', '33.333333', '33.333334'])) throw new Error('expected valid');
});
check('percent total 99.9 invalid', () => {
  if (D.isPercentTotalValid(['50', '49.9'])) throw new Error('expected invalid');
});
check('negative rounding -1.005 → -1.01', () => eq(D.toFixed(D.dec('-1.005'), 2), '-1.01'));
check('arabic-indic digits parsed', () => eq(D.toFixed(D.dec('١٢٣.٥'), 1), '123.5'));
check('scaleDec single rounding', () => eq(D.toFixed(D.scaleDec(1000, ['51.8269'], ['59.8122']), 4), '866.4938'));

/* ── 3. Currency contract (rate = value of 1 unit vs org currency) ── */
const R = Object.fromEntries(CUR.DEFAULT_CURRENCIES.map((c) => [c.code, Number(c.rate)]));
const convert = (amt, from, to) => {
  if (!R[from] || !R[to]) throw new Error('unknown currency');
  return (amt * R[from]) / R[to];
};
check('metadata has EGP/USD/EUR', () => {
  for (const c of ['EGP', 'USD', 'EUR']) if (!R[c]) throw new Error(`missing ${c}`);
});
check('only one isDefault currency', () => {
  const d = CUR.DEFAULT_CURRENCIES.filter((c) => c.isDefault);
  if (d.length !== 1) throw new Error(`defaults=${d.length}`);
});
check('base currency rate == 1', () => {
  const base = CUR.DEFAULT_CURRENCIES.find((c) => c.isDefault);
  if (Number(base.rate) !== 1) throw new Error(`base rate ${base.rate}`);
});
check('USD→EGP', () => eq(convert(1, 'USD', 'EGP'), R.USD, 1e-6));
check('EGP→USD inverse', () => eq(convert(R.USD, 'EGP', 'USD'), 1, 1e-9));
check('USD→EUR via base', () => eq(convert(1, 'USD', 'EUR'), R.USD / R.EUR, 1e-12));
check('round-trip identity', () => eq(convert(convert(1000, 'EGP', 'USD'), 'USD', 'EGP'), 1000, 1e-6));
check('zero stays zero', () => eq(convert(0, 'USD', 'EUR'), 0, 1e-12));
check('unknown currency rejected', () => throws(() => convert(1, 'XXX', 'EGP'), /unknown/));
check('all active rates positive', () => {
  for (const c of CUR.DEFAULT_CURRENCIES.filter((x) => x.isActive)) {
    const r = Number(c.rate);
    if (!Number.isFinite(r) || r <= 0) throw new Error(`${c.code} rate=${c.rate}`);
  }
});

/* ── 4. Units engine ── */
const units = U.toUnitMap([
  { id: 'kg', symbol: 'كجم', type: 'weight', conversionFactor: '1', isBase: true },
  { id: 'g', symbol: 'جم', type: 'weight', conversionFactor: '0.001', isBase: false },
  { id: 'l', symbol: 'لتر', type: 'volume', conversionFactor: '1', isBase: true },
  { id: 'ml', symbol: 'مل', type: 'volume', conversionFactor: '0.001', isBase: false },
]);
check('kg→g == 1000', () => eq(D.toFixed(U.convertQuantity(2, 'kg', 'g', units), 4), '2000.0000'));
check('same unit passes through unchanged', () => eq(D.toFixed(U.convertQuantity(3, 'kg', 'kg', units), 4), '3.0000'));
check('weight→volume without density rejected', () => throws(() => U.convertQuantity(1, 'kg', 'l', units), /كثافة/));
check('weight→volume density 1 == 1 litre', () => eq(D.toFixed(U.convertQuantity(1, 'kg', 'l', units, 1), 4), '1.0000'));
check('weight→volume density 0.8 == 1.25 l', () => eq(D.toFixed(U.convertQuantity(1, 'kg', 'l', units, '0.8'), 4), '1.2500'));
check('unknown unit rejected', () => throws(() => U.convertQuantity(1, 'kg', 'nope', units)));
check('zero conversion factor rejected', () => {
  const bad = U.toUnitMap([{ id: 'x', symbol: 'x', type: 'weight', conversionFactor: '0', isBase: true }, { id: 'kg', symbol: 'كجم', type: 'weight', conversionFactor: '1', isBase: true }]);
  throws(() => U.convertQuantity(1, 'x', 'kg', bad));
});

/* ── Report ── */
console.log('\n=== BRAVO domain golden ===');
for (const r of rows) console.log(`${r.s}  ${r.name}${r.e ? '   ← ' + r.e : ''}`);
console.log(`\nPASS=${pass}  FAIL=${fail}  TOTAL=${pass + fail}\n`);
fs.rmSync(OUT, { recursive: true, force: true });
process.exit(fail === 0 ? 0 : 1);
