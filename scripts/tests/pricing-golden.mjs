/**
 * اختبار الجدول الذهبي لشاشة التسعير (المرحلة 5-B).
 *
 * يثبت أن نقل الحساب إلى `src/domain/costing/pricing.ts` لم يغيّر رقمًا واحدًا:
 * نفس المدخلات الثمانية الموثّقة في `docs/reports/architecture/PHASE-1-UNIT-COSTING-5A.md`
 * ⇒ نفس المخرجات المسجّلة في `docs/reports/architecture/phase-1/pricing-golden.json`
 * (مقارنة حقلًا بحقل، تسامح صفر).
 *
 * التشغيل: npm run pricing:golden
 */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const DOMAIN = path.join(ROOT, 'src', 'domain', 'costing');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'bravo-pricing-'));

for (const f of ['amounts.ts', 'rounding.ts', 'pricing.ts']) {
  const code = fs.readFileSync(path.join(DOMAIN, f), 'utf8');
  const js = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, verbatimModuleSyntax: false },
  }).outputText;
  const fixed = js
    .replace(/'@\/domain\/costing\/rounding'/g, "'./rounding.js'")
    .replace(/(from\s+['"])(\.[^'"]*?)(['"])/g, (m, a, spec, b) => a + spec + (spec.endsWith('.js') ? '' : '.js') + b);
  fs.writeFileSync(path.join(OUT, f.replace(/\.ts$/, '.js')), fixed, 'utf8');
}

const { computePricingTotals } = await import(pathToFileURL(path.join(OUT, 'pricing.js')).href);
const baseline = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'reports', 'architecture', 'phase-1', 'pricing-golden.json'), 'utf8'));

const material = (name, grams, cost, pricePerKg = 0) => ({ id: name, name, grams, pct: 0, pricePerKg, cost });
const op = (name, amount, kind) => ({ id: name, name, category: name, amount, kind });

/** نفس سيناريوهات 5-A حرفيًا — المدخلات أولًا ثم المقارنة بالمخرجات المسجّلة. */
const scenarios = {
  S1: {
    materials: [
      material('ماء', 72000, 144),
      material('SLES', 15000, 1425),
      material('بيتين', 5000, 600),
      material('جلسرين', 3000, 135),
      material('MIT', 100, 45),
      material('ستريك', 200, 7),
      material('عطر', 700, 126),
    ],
    opRows: [op('عبوات', 250, 'variable'), op('عمالة', 300, 'semi'), op('كهرباء', 45.5, 'variable')],
    pieces: '400',
    sellPrice: '7.25',
    unitGrams: 250,
  },
  S2: {
    materials: [
      material('كحول', 8000, 960),
      material('ورد', 1500, 4500),
      material('مسك', 300, 1500),
      material('مثبت', 200, 300),
    ],
    opRows: [op('إيجار', 500, 'fixed'), op('صيانة', 200, 'semi'), op('عبوات', 363, 'variable'), op('ملصقات', 150, 'variable')],
    pieces: '200',
    sellPrice: '45',
    unitGrams: 50,
  },
  S3: { materials: [], opRows: [], pieces: '', sellPrice: '', unitGrams: 250 },
  S4: {
    materials: [material('مادة كسرية', 100, 0.44, 4.35)],
    opRows: [op('نسبة 10%', 50, 'variable'), op('للقطعة 0.75', 2.025, 'variable')],
    pieces: '2.7',
    sellPrice: '10.005',
    unitGrams: 0,
  },
  S5a: { materials: [material('مادة', 1000, 100)], opRows: [], pieces: '0', sellPrice: '150', unitGrams: 250 },
  S5b: { materials: [material('مادة', 1000, 100)], opRows: [], pieces: '-5', sellPrice: '150', unitGrams: 250 },
  S5c: { materials: [material('مادة', 1000, 100)], opRows: [], pieces: 'abc', sellPrice: '150', unitGrams: 250 },
  S6: { materials: [material('مادة', 1000, 100)], opRows: [], pieces: '4', sellPrice: '-10', unitGrams: 250 },
};

let pass = 0;
const fails = [];
const eq = (a, b) => (typeof a === 'number' && typeof b === 'number' ? a === b : JSON.stringify(a) === JSON.stringify(b));

for (const recorded of baseline.scenarios) {
  const input = scenarios[recorded.key];
  if (!input) {
    fails.push(`${recorded.key}: سيناريو مفقود من الاختبار`);
    continue;
  }
  const got = computePricingTotals(input);
  let ok = true;
  for (const [field, want] of Object.entries(recorded.totals)) {
    if (!eq(got[field], want)) {
      ok = false;
      fails.push(`${recorded.key}.${field}: متوقع ${JSON.stringify(want)} — جاء ${JSON.stringify(got[field])}`);
    }
  }
  if (ok) pass += 1;
}

/* إثبات صريح على عدم الخلط: grand = matTotal + opTotal، والتعبئة داخل التشغيل. */
const s1 = computePricingTotals(scenarios.S1);
const packaging = scenarios.S1.opRows.filter((r) => r.name === 'عبوات').reduce((a, r) => a + r.amount, 0);
const checks = [
  ['grand = matTotal + opTotal', Math.abs(s1.grand - (s1.matTotal + s1.opTotal)) < 1e-9],
  ['materialsTotal ≠ materialsAndPackagingTotal', s1.matTotal !== s1.matTotal + packaging],
  ['materialsAndPackagingTotal ≠ materialsAndOperatingTotal', s1.matTotal + packaging !== s1.grand],
  ['التعبئة داخل opTotal', s1.opTotal > packaging],
];
for (const [name, ok] of checks) {
  if (ok) pass += 1;
  else fails.push(`فشل: ${name}`);
}

console.log(`pricing-golden: PASS=${pass} FAIL=${fails.length}`);
for (const f of fails) console.log('  ✖ ' + f);
process.exit(fails.length === 0 ? 0 : 1);
