/**
 * وحدة `unitGrams` — اختبار قرار المالك (A + B).
 *
 * يثبت أن:
 *  1) أي قيمة وزن وحدة غير صالحة (≤ 0 · NaN · Infinity) تُعلَن `unitWeightValid=false`
 *     ووزنها المعروض صفر — ولا تُستبدل صامتًا بـ1 (الذي كان يعني «جرام»).
 *  2) `unitGrams = 1` قيمة **صالحة** (وحدة الجرام) — ليست خطأ.
 *  3) الحقول المالية الستة عشر لا تتغير إطلاقًا بتغير صلاحية وحدة الوزن.
 *
 * التشغيل: npm run pricing:unit-weight
 */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const D = path.join(ROOT, 'src', 'domain', 'costing');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'bravo-unit-'));

for (const f of ['amounts.ts', 'rounding.ts', 'pricing.ts']) {
  const code = fs.readFileSync(path.join(D, f), 'utf8');
  const js = ts
    .transpileModule(code, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } })
    .outputText.replace(/'@\/domain\/costing\/rounding'/g, "'./rounding.js'")
    .replace(/(from\s+['"])(\.[^'"]*?)(['"])/g, (m, a, spec, b) => a + spec + (spec.endsWith('.js') ? '' : '.js') + b);
  fs.writeFileSync(path.join(OUT, f.replace(/\.ts$/, '.js')), js, 'utf8');
}
const { computePricingTotals } = await import(pathToFileURL(path.join(OUT, 'pricing.js')).href);

const materials = [
  { id: 'a', name: 'ماء', grams: 72000, pct: 0, pricePerKg: 2, cost: 144 },
  { id: 'b', name: 'SLES', grams: 15000, pct: 0, pricePerKg: 95, cost: 1425 },
];
const opRows = [{ id: 'o', name: 'عبوات', category: 'packaging', amount: 250, kind: 'variable' }];
const base = { materials, opRows, pieces: '400', sellPrice: '7.25' };
const GRAMS = 87000;
const MONEY = [
  'matTotal', 'opTotal', 'grand', 'costPiece', 'sales', 'net', 'netPct', 'roe', 'profitPiece',
  'suggested', 'be20', 'be30', 'bePieces', 'contribution', 'fixedTotal', 'variableTotal',
];

let pass = 0;
const fails = [];
const ok = (name, cond, detail = '') => {
  if (cond) pass += 1;
  else fails.push(`${name}${detail ? ' — ' + detail : ''}`);
};

const reference = computePricingTotals({ ...base, unitGrams: 1000 });

const cases = [
  { ug: 1000, valid: true },
  { ug: 250, valid: true },
  { ug: 1, valid: true }, // الجرام — قيمة صالحة
  { ug: 0, valid: false },
  { ug: -1, valid: false },
  { ug: NaN, valid: false },
  { ug: Infinity, valid: false },
];

for (const { ug, valid } of cases) {
  const T = computePricingTotals({ ...base, unitGrams: ug });
  const label = Number.isNaN(ug) ? 'NaN' : String(ug);

  ok(`unitGrams=${label} · unitWeightValid=${valid}`, T.unitWeightValid === valid, `جاء ${T.unitWeightValid}`);
  ok(`unitGrams=${label} · unitFactor=${valid ? label : 0}`, T.unitFactor === (valid ? ug : 0), `جاء ${T.unitFactor}`);
  ok(
    `unitGrams=${label} · وزن ${valid ? GRAMS / ug : 0}`,
    T.weightInUnit === (valid ? GRAMS / ug : 0),
    `جاء ${T.weightInUnit}`,
  );
  for (const k of MONEY) {
    ok(`unitGrams=${label} · ${k} بلا تغيير`, T[k] === reference[k], `${reference[k]} → ${T[k]}`);
  }
}

/* 3) الحراس المكررة أُزيلت: مصدر واحد للصلاحية داخل المحرك فقط */
const guardChecks = [
  ['src/domain/costing/pricing.ts', /unitGrams\s*>\s*0\s*\?\s*unitGrams\s*:\s*1/],
  ['src/components/formula/ProductPricingSection.tsx', /unitFactor\s*>\s*0\s*\?\s*unitFactor\s*:\s*1/],
  ['src/components/formula/ProductPricingSection.presentation.tsx', /unitFactor\s*>\s*0\s*\?\s*unitFactor\s*:\s*1/],
];
for (const [file, re] of guardChecks) {
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
  ok(`الحارس المكرر محذوف من ${file}`, !re.test(src));
}

/* 16 حقلًا ماليًا × 7 حالات = 112 تأكيدًا + 21 للوزن + 3 للحراس */
console.log(`pricing-unit-weight: PASS=${pass} FAIL=${fails.length}`);
for (const f of fails) console.log('  ✖ ' + f);
process.exit(fails.length === 0 ? 0 : 1);
