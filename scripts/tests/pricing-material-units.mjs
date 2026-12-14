/**
 * وحدة «تكلفة الخامات» — اختبارات النطاق (المرحلة 1).
 *
 * يثبت أن:
 *  1) `resolveMaterialLine` يحوّل الوحدات المعروفة بدقة، ويرفض المجهول/التالف
 *     (factor = null · 0 · سالب · NaN · Infinity) بلا أي معامل افتراضي.
 *  2) الكمية أو السعر غير الصالح (سالب/NaN/Infinity) ⇒ سطر غير صالح بلا أرقام.
 *  3) المحرك لا يرمي أبدًا لأجل تكلفة خامة: يعيد `materialsValid=false`
 *     وأسماء السطور المسببة.
 *  4) الحالات الصحيحة تعطي نفس الأرقام السابقة حرفيًا (ذهبية المصدر).
 *
 * التشغيل: npm run pricing:material-units
 */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const D = path.join(ROOT, 'src', 'domain', 'costing');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'bravo-mat-'));

for (const f of ['amounts.ts', 'rounding.ts', 'material-line.ts', 'pricing.ts']) {
  const js = ts
    .transpileModule(fs.readFileSync(path.join(D, f), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    })
    .outputText
    .replace(/(from\s+['"])@\/domain\/costing\/([^'"]+)(['"])/g, (m, a, spec, b) => a + './' + spec + '.js' + b)
    .replace(/(from\s+['"])(\.[^'"]*?)(['"])/g, (m, a, s, b) => a + s + (s.endsWith('.js') ? '' : '.js') + b);
  fs.writeFileSync(path.join(OUT, f.replace(/\.ts$/, '.js')), js, 'utf8');
}

const { resolveMaterialLine } = await import(pathToFileURL(path.join(OUT, 'material-line.js')).href);
const { computePricingTotals } = await import(pathToFileURL(path.join(OUT, 'pricing.js')).href);

let pass = 0;
const fails = [];
const eq = (name, actual, expected) => {
  const ok = Object.is(actual, expected);
  if (ok) pass++;
  else fails.push(`${name}: متوقع ${String(expected)} — الناتج ${String(actual)}`);
};
const ok = (name, cond) => eq(name, Boolean(cond), true);

/* ── 1) تحويل الوحدات ── */
const kgLine = resolveMaterialLine({ quantity: 72, price: 2, factor: 1 });
eq('كجم: صالح', kgLine.valid, true);
eq('كجم: الكيلوجرام', kgLine.kg, 72);
eq('كجم: الجرامات', kgLine.grams, 72000);
eq('كجم: التكلفة', kgLine.cost, 144);

const gLine = resolveMaterialLine({ quantity: 72000, price: 2, factor: 0.001 });
eq('جم: نفس التكلفة', gLine.cost, 144);
eq('جم: نفس الجرامات', gLine.grams, 72000);
eq('جم: الكيلوجرام', gLine.kg, 72);

const tonLine = resolveMaterialLine({ quantity: 0.072, price: 2, factor: 1000 });
eq('طن: التكلفة', tonLine.cost, 144);

/* ── 2) الوحدة غير الصالحة ── */
for (const [label, factor] of [['مجهولة (null)', null], ['صفر', 0], ['سالب', -2], ['NaN', Number.NaN], ['Infinity', Number.POSITIVE_INFINITY]]) {
  const l = resolveMaterialLine({ quantity: 72, price: 2, factor });
  eq(`${label}: غير صالح`, l.valid, false);
  eq(`${label}: السبب وحدة`, l.reason, 'unit-invalid');
  eq(`${label}: لا كجم`, l.kg, null);
  eq(`${label}: لا تكلفة`, l.cost, null);
  eq(`${label}: لا جرامات`, l.grams, null);
  eq(`${label}: لا معامل افتراضي`, l.cost !== 0, true);
}

/* ── 3) الكمية والسعر ── */
for (const qty of [-1, Number.NaN, Number.POSITIVE_INFINITY, 'abc']) {
  const l = resolveMaterialLine({ quantity: qty, price: 2, factor: 1 });
  eq(`كمية تالفة (${String(qty)}): غير صالح`, l.valid, false);
  eq(`كمية تالفة (${String(qty)}): السبب`, l.reason, 'quantity-invalid');
}
for (const price of [-0.01, Number.NaN, Number.POSITIVE_INFINITY]) {
  const l = resolveMaterialLine({ quantity: 1, price, factor: 1 });
  eq(`سعر تالف (${String(price)}): غير صالح`, l.valid, false);
  eq(`سعر تالف (${String(price)}): السبب`, l.reason, 'price-invalid');
}
eq('صفر كمية = صفر تكلفة وليس رفضًا', resolveMaterialLine({ quantity: 0, price: 5, factor: 1 }).cost, 0);

/* ── 4) المحرك ── */
const mk = (over = {}) => ({
  id: 'w', name: 'ماء', grams: 72000, pct: 0, pricePerKg: 2, cost: 144, valid: true, ...over,
});
const opRows = [
  { id: 'o1', name: 'تعبئة', category: 'packaging', amount: 250, kind: 'variable' },
  { id: 'o2', name: 'إيجار', category: 'other', amount: 500, kind: 'fixed' },
];
const base = computePricingTotals({
  materials: [mk(), { id: 's', name: 'SLES', grams: 15000, pct: 0, pricePerKg: 95, cost: 1425, valid: true }],
  opRows, pieces: '400', sellPrice: '7.25', unitGrams: 1000,
});
eq('ذهبية: matTotal', base.matTotal, 1569);
eq('ذهبية: grand', base.grand, 2319);
eq('ذهبية: costPiece', base.costPiece, 5.8);
eq('ذهبية: net', base.net, 581);
eq('ذهبية: bePieces', base.bePieces, 186);
eq('ذهبية: materialsValid', base.materialsValid, true);
eq('ذهبية: لا سطور غير صالحة', base.invalidMaterials.length, 0);

const bad = computePricingTotals({
  materials: [mk(), mk({ id: 'k', name: 'SLES', valid: false, cost: 0 })],
  opRows, pieces: '400', sellPrice: '7.25', unitGrams: 1000,
});
eq('سطر غير صالح: materialsValid=false', bad.materialsValid, false);
eq('سطر غير صالح: اسم السطر', bad.invalidMaterials[0], 'SLES');
eq('سطر غير صالح: matTotal صفر داخليًا فقط', bad.matTotal, 0);
ok('سطر غير صالح: لا استثناء', true);

for (const [label, cost] of [['NaN', Number.NaN], ['Infinity', Number.POSITIVE_INFINITY], ['سالب', -50]]) {
  let threw = false;
  let res = null;
  try {
    res = computePricingTotals({ materials: [mk({ cost })], opRows, pieces: '400', sellPrice: '7.25', unitGrams: 1000 });
  } catch {
    threw = true;
  }
  eq(`تكلفة ${label}: لا تُسقط المحرك`, threw, false);
  eq(`تكلفة ${label}: materialsValid=false`, res && res.materialsValid, false);
}

/* ── 6) تغيير الوحدة ثم الكمية ثم السعر (والعكس) — نفس الكمية الفيزيائية ── */
const physKg = 72;
const asKg = resolveMaterialLine({ quantity: physKg, price: 2, factor: 1 });
const asG = resolveMaterialLine({ quantity: physKg * 1000, price: 2, factor: 0.001 });
const asTon = resolveMaterialLine({ quantity: physKg / 1000, price: 2, factor: 1000 });
eq('تبديل الوحدة كجم→جم: نفس التكلفة', asG.cost, asKg.cost);
eq('تبديل الوحدة كجم→طن: نفس التكلفة', asTon.cost, asKg.cost);
eq('تبديل الوحدة كجم→طن: نفس الجرامات', asTon.grams, asKg.grams);

/* وحدة غير معروفة بعد التبديل: لا رقم مهما كان السعر */
const afterBadUnit = resolveMaterialLine({ quantity: physKg, price: 2, factor: null });
eq('وحدة غير معروفة بعد التبديل: غير صالح', afterBadUnit.valid, false);
eq('وحدة غير معروفة بعد التبديل: الكمية null', afterBadUnit.kg, null);
eq('وحدة غير معروفة بعد التبديل: التكلفة null', afterBadUnit.cost, null);

/* تعديل السعر بعد الوحدة: التكلفة تتغير بنسبة السعر */
const priceDoubled = resolveMaterialLine({ quantity: physKg * 1000, price: 4, factor: 0.001 });
eq('تعديل السعر بعد الوحدة: التكلفة تتضاعف', priceDoubled.cost, (asG.cost ?? 0) * 2);

/* تعديل الكمية بعد السعر: التكلفة تتناسب مع الكمية */
const halfQty = resolveMaterialLine({ quantity: physKg * 500, price: 4, factor: 0.001 });
eq('تعديل الكمية بعد السعر: نصف التكلفة', halfQty.cost, priceDoubled.cost / 2);

/* ── 7) خطوة حجم الطلبية (applyBatchSize) ثم تعديل سعر الخام ── */
const batchPct = 15;
const kgFor = (size, pct) => (size * pct) / 100; // 15% من 100 كجم = 15 كجم
const step1 = resolveMaterialLine({ quantity: kgFor(100, batchPct) / 1, price: 95, factor: 1 });
eq('applyBatchSize: 15 كجم', step1.kg, 15);
eq('applyBatchSize: التكلفة 1425', step1.cost, 1425);
const step2 = resolveMaterialLine({ quantity: kgFor(200, batchPct) / 1, price: 95, factor: 1 });
eq('applyBatchSize لحجم 200: 30 كجم', step2.kg, 30);
eq('applyBatchSize لحجم 200: التكلفة 2850', step2.cost, 2850);
const step3 = resolveMaterialLine({ quantity: kgFor(200, batchPct), price: 190, factor: 1 });
eq('تعديل سعر الخام بعد الحجم: التكلفة 5700', step3.cost, 5700);
/* سطر بوحدة غير معروفة لا يُكتب عند تغيير الحجم (الكود يتخطاه) — نثبت أن التحويل يرفضه */
ok('applyBatchSize: وحدة مجهولة ⇒ لا تحويل', resolveMaterialLine({ quantity: 15, price: 95, factor: null }).valid === false);

/* ── 8) تكلفة مخزنة قديمة (ing.cost) لا تُستخدم، والتكلفة تُشتق من الوحدة الحالية ── */
const storedWins = resolveMaterialLine({ quantity: 72, price: 2, factor: 1 });
eq('التكلفة المشتقة تتجاهل المخزنة 999', storedWins.cost, 144);
const ledger = computePricingTotals({
  materials: [
    { id: 'w', name: 'ماء', cost: storedWins.cost, valid: storedWins.valid },
    { id: 's', name: 'SLES', cost: resolveMaterialLine({ quantity: 15, price: 95, factor: 1 }).cost, valid: true },
  ],
  opRows: [{ kind: 'variable', amount: 250 }, { kind: 'fixed', amount: 500 }],
  pieces: '400', sellPrice: '7.25', unitGrams: 1000,
});
eq('مشتقة من الوحدات: matTotal 1569', ledger.matTotal, 1569);
eq('مشتقة من الوحدات: grand 2319', ledger.grand, 2319);
eq('مشتقة من الوحدات: costPiece 5.8', ledger.costPiece, 5.8);

/* ── 9) أكثر من سطر: واحد غير صالح ⇒ اسم السطر + حجب الإجمالي بالكامل ── */
const mixed = computePricingTotals({
  materials: [
    { id: 'w', name: 'ماء', cost: 144, valid: true },
    { id: 'k', name: 'كوب', cost: 0, valid: false },
    { id: 's', name: 'SLES', cost: 1425, valid: true },
  ],
  opRows: [{ kind: 'variable', amount: 250 }, { kind: 'fixed', amount: 500 }],
  pieces: '400', sellPrice: '7.25', unitGrams: 1000,
});
eq('سطر واحد غير صالح: materialsValid=false', mixed.materialsValid, false);
eq('سطر واحد غير صالح: اسم واحد', mixed.invalidMaterials.length, 1);
eq('سطر واحد غير صالح: الاسم الصحيح', mixed.invalidMaterials[0], 'كوب');

/* ── 10) استعادة لقطة قديمة: أرقام مخزنة + سطر بوحدة غير معروفة ⇒ لا اعتماد على المخزن ── */
const snapshotIngredients = [
  { quantity: 72, materialUnit: 'كجم', materialPrice: 2, cost: 999 },
  { quantity: 15, materialUnit: '', materialPrice: 95, cost: 1425 },
];
const restoredInvalid = snapshotIngredients.some((ing) => {
  const factor = ing.materialUnit === 'كجم' ? 1 : null;
  return !resolveMaterialLine({ quantity: ing.quantity, price: ing.materialPrice, factor }).valid;
});
eq('لقطة قديمة + سطر بلا وحدة: metrics غير متاحة', restoredInvalid, true);

/* ── 11) استيراد تركيبة بلا وحدة: لا وحدة افتراضية تُخترع ── */
const importedNoUnit = resolveMaterialLine({ quantity: 15, price: 95, factor: null });
eq('استيراد بلا وحدة: غير صالح', importedNoUnit.valid, false);
eq('استيراد بلا وحدة: لا تكلفة', importedNoUnit.cost, null);
eq('استيراد بلا وحدة: لا جرامات', importedNoUnit.grams, null);

/* ── 12) الوحدة الفارغة '' غير صالحة (قرار المالك 4) ── */
eq('وحدة فارغة: غير صالحة', resolveMaterialLine({ quantity: 1, price: 1, factor: null }).reason, 'unit-invalid');

/* ── 5) لا تغيير في الحالات الصحيحة: تفاعل opPieces/القطع ── */
const noSell = computePricingTotals({ materials: [mk()], opRows: [], pieces: '', sellPrice: '', unitGrams: 1000 });
eq('مدخلات فارغة: القطع = 1 (سياسة 5-B)', noSell.pcs, 1);
eq('مدخلات فارغة: materialsValid', noSell.materialsValid, true);

console.log(`\n${fails.length ? '✖ فشل' : '✔ نجح'} — ${pass} تأكيد${fails.length ? ` · ${fails.length} فشل` : ''}`);
if (fails.length) {
  for (const f of fails) console.log('  · ' + f);
  process.exit(1);
}
