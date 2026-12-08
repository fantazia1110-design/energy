/**
 * اختبارات مصدر التكلفة المركزي `src/domain/costing` — بلا قاعدة بيانات وبلا متصفح.
 *
 * التغطية:
 *  1) دلالات الهامش/الزيادة (السبعة المنقولة من domain-golden بعد حذف pricing.ts).
 *  2) رفض القيم السالبة/غير المنتهية في تكلفة السطر (قرار المالك: رفض لا تصفير).
 *  3) سياسات التقريب المسماة + حالة الفرق المثبتة 60.015 / 60.02 / 60.03.
 *  4) تكافؤ `costOf` القديمة (منزلتان لكل بند) مع المصدر الجديد.
 *
 * التشغيل: npm run costing:golden
 */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src', 'domain', 'costing');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'bravo-costing-'));
const TARGETS = ['amounts.ts', 'rounding.ts', 'margins.ts'];

for (const f of TARGETS) {
  const code = fs.readFileSync(path.join(SRC, f), 'utf8');
  const js = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, verbatimModuleSyntax: false },
  }).outputText;
  const fixed = js.replace(/(from\s+['"])(\.[^'"]*?)(['"])/g, (m, a, spec, b) => a + spec + (spec.endsWith('.js') ? '' : '.js') + b);
  fs.writeFileSync(path.join(OUT, f.replace(/\.ts$/, '.js')), fixed, 'utf8');
}

const load = (n) => import(pathToFileURL(path.join(OUT, n + '.js')).href);
const A = await load('amounts');
const R = await load('rounding');
const M = await load('margins');

let pass = 0;
let fail = 0;
const rows = [];
const check = (name, fn) => {
  try {
    fn();
    pass += 1;
    rows.push({ s: 'PASS', name });
  } catch (e) {
    fail += 1;
    rows.push({ s: 'FAIL', name, e: String(e.message).slice(0, 200) });
  }
};
const eq = (a, b, tol = 0) => {
  const x = Number(a);
  const y = Number(b);
  if (!Number.isFinite(x)) throw new Error(`not finite: ${a}`);
  if (Math.abs(x - y) > tol) throw new Error(`expected ${y}, got ${x}`);
};
const throws = (fn, re) => {
  try {
    fn();
  } catch (e) {
    if (re && !re.test(e.message)) throw new Error(`wrong message: ${e.message}`);
    if (e.name !== 'CostingError') throw new Error(`wrong error type: ${e.name}`);
    return;
  }
  throw new Error('expected a throw, got none');
};

/* ── 1. الهامش والزيادة (السبعة المنقولة) ── */
check('margin 0% → price == cost', () => eq(M.priceFromMargin(100, 0), 100, 1e-9));
check('margin 30% → cost/(1-0.3)', () => eq(M.priceFromMargin(70, 30), 100, 1e-9));
check('margin 99.9% finite & large', () => {
  const v = M.priceFromMargin(1, 99.9);
  if (!Number.isFinite(v) || v < 999) throw new Error(`bad ${v}`);
});
check('هامش سالب = بيع بخسارة (90.909...)', () => eq(M.priceFromMargin(100, -10), 90.9090909090909, 1e-9));
check('تكلفة صفر ⇒ 0 (لا قسمة على صفر)', () => eq(M.priceFromMargin(0, 30), 0));
check('هامش 100% أو أكثر ⇒ 0', () => {
  eq(M.priceFromMargin(100, 100), 0);
  eq(M.priceFromMargin(100, 120), 0);
});
check('marginPct(profit=30, sales=100) == 30', () => eq(M.marginPct(30, 100), 30, 1e-9));
check('margin != markup', () => {
  const m = M.marginPct(30, 130);
  const k = M.markupPct(30, 100);
  if (Math.abs(m - 23.076923) > 1e-4) throw new Error(`margin ${m}`);
  if (Math.abs(k - 30) > 1e-9) throw new Error(`markup ${k}`);
});
check('إيراد/تكلفة صفر ⇒ نسبة 0', () => {
  eq(M.marginPct(80, 0), 0);
  eq(M.markupPct(80, 0), 0);
});

/* ── 2. تكلفة السطر ورفض السالب ── */
check('lineAmount(12.5, 4.35) == 54.37499999999999', () => eq(A.lineAmount(12.5, 4.35), 54.37499999999999, 0));
check('lineAmount(0.1, 0.2) == 0.020000000000000004', () => eq(A.lineAmount(0.1, 0.2), 0.020000000000000004, 0));
check('lineAmount(0, 5) == 0', () => eq(A.lineAmount(0, 5), 0));
check('كمية سالبة تُرفض', () => throws(() => A.lineAmount(-3, 10), /سالبة/));
check('سعر سالب يُرفض', () => throws(() => A.lineAmount(5, -2), /سالبة/));
check('NaN يُرفض', () => throws(() => A.lineAmount(Number.NaN, 10), /غير صالح/));
check('Infinity يُرفض', () => throws(() => A.lineAmount(1, Number.POSITIVE_INFINITY), /غير صالح/));

/* ── 3. سياسات التقريب + حالة الفرق المثبتة ── */
check('roundMoney(60.015) == 60.02', () => eq(R.roundMoney(60.015), 60.02, 0));
check('roundMoney(1.005) == 1 (سلوك float موثّق)', () => eq(R.roundMoney(1.005), 1, 0));
check('roundMoney(2.675) == 2.68', () => eq(R.roundMoney(2.675), 2.68, 0));
check('roundTo(1.23456, 4) == 1.2346', () => eq(R.roundTo(1.23456, 4), 1.2346, 0));
check('roundTo(1, 2) == 1', () => eq(R.roundTo(1, 2), 1, 0));
check('عدد منازل غير صالح يُرفض', () => throws(() => R.roundTo(1, -1)));
check('حالة الفرق: 60.015 خام / 60.02 جمع-ثم-تقريب / 60.03 بند-ثم-جمع', () => {
  const a = 10.005;
  const b = 20.005;
  const c = 30.005;
  const exact = a + b + c;
  eq(exact, 60.015, 1e-12);
  eq(R.roundMoney(exact), 60.02, 0);
  eq(R.roundMoney(R.roundMoney(a) + R.roundMoney(b) + R.roundMoney(c)), 60.03, 0);
});

/* ── 4. تكافؤ costOf القديمة مع المصدر الجديد ── */
const legacyCostOf = (qty, price) => Math.round(qty * price * 100) / 100;
let gridCases = 0;
let gridMismatch = 0;
for (const qty of [0, 0.04, 0.1, 1, 2.5, 15, 56.7, 100]) {
  for (const price of [0, 0.01, 2, 35, 95, 450, 22000]) {
    gridCases += 1;
    if (R.roundMoney(A.lineAmount(qty, price)) !== legacyCostOf(qty, price)) gridMismatch += 1;
  }
}
check(`تكافؤ costOf على ${gridCases} حالة`, () => {
  if (gridMismatch !== 0) throw new Error(`${gridMismatch} حالة مختلفة`);
});

/* ── التقرير ── */
console.log('\n=== BRAVO costing golden ===');
for (const r of rows) console.log(`${r.s}  ${r.name}${r.e ? '   ← ' + r.e : ''}`);
console.log(`\nPASS=${pass}  FAIL=${fail}  TOTAL=${pass + fail}\n`);
fs.rmSync(OUT, { recursive: true, force: true });
process.exit(fail === 0 ? 0 : 1);
