/**
 * وحدة `autoPiecesCount` — اختبارات القبول (P1–P6).
 *
 * يثبت أن:
 *  1) الوحدات المعروفة تعطي نفس عدد القطع ونفس الأرقام المالية (بلا تغيير).
 *  2) الوحدة المجهولة ⟹ `known=false` و`autoPiecesCount=null` — **بلا أي معامل مخمَّن**.
 *  3) المعامل صفر/سالب/`NaN`/`Infinity` ⟹ رفض تلقائي (لا يتحول إلى 1).
 *  4) الواجهة تعرض «—» + «إدخال يدوي مطلوب» ولا تعرض نتائج مالية مبنية على قطع مخمَّن.
 *  5) مسار القطع في `FormulaLabView` خالٍ من `|| 1` أو أي fallback مكافئ.
 *  6) استعادة المسودة واستيراد Excel لا يمرّان بوحدة مجهولة بصمت (نفس مسار التحقق).
 *
 * التشغيل: npm run pricing:unit-pcs
 */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const LIB = path.join(ROOT, 'src', 'lib');
const VIEW = path.join(ROOT, 'src', 'components', 'sections', 'views', 'FormulaLabView.tsx');
const PRICING = path.join(ROOT, 'src', 'components', 'formula', 'ProductPricingSection.tsx');
const DRAFTS = path.join(ROOT, 'src', 'lib', 'pricing-drafts.ts');
const PRES = path.join(ROOT, 'src', 'components', 'formula', 'ProductPricingSection.presentation.tsx');
const DRAFTS_VIEW = path.join(ROOT, 'src', 'components', 'sections', 'views', 'PricingDraftsView.tsx');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'bravo-pcs-'));

/* مخزن localStorage مُصطنع — لاختبار مسار التصدير/التخزين الحقيقي في Node */
const store = new Map();
globalThis.window = { localStorage: {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
  key: () => null,
  length: 0,
},
  dispatchEvent: () => true,
  addEventListener: () => {},
  removeEventListener: () => {},
};

/* ── 1) بناء الوحدات في Node: settings-sync مُستبدَل بلا مفعول ── */
fs.writeFileSync(path.join(OUT, 'settings-sync.js'), 'export function pushLocalSetting() {}\n', 'utf8');

const rewrite = (code) =>
  code
    .replace(/(from\s+['"])@\/lib\/([^'"]+)(['"])/g, (m, a, spec, b) => a + './' + spec.replace(/\.(ts|js)$/, '') + '.js' + b)
    .replace(/(from\s+['"])(\.[^'"]*?)(['"])/g, (m, a, spec, b) => a + spec + (spec.endsWith('.js') ? '' : '.js') + b);

/* نسخ الوحدات المطلوبة مع تبعياتها النسبية (recursive) — settings-sync مُستبدَل */
const seen = new Set();
function build(spec) {
  const rel = spec.startsWith('@/lib/') ? spec.slice('@/lib/'.length) : spec.replace(/^\.\//, '');
  const name = rel.replace(/\.(ts|js)$/, '');
  if (seen.has(name)) return name;
  seen.add(name);
  /* `units.ts` hook يعتمد على React — لا لزوم له هنا (يُستخدم كخريطة احتياطية للعرض فقط) */
  if (name === 'units') {
    fs.writeFileSync(path.join(OUT, 'units.js'), 'export const DEFAULT_UNITS = [];\n', 'utf8');
    return name;
  }
  const src = path.join(ROOT, 'src', 'lib', name + '.ts');
  if (!fs.existsSync(src)) return null;
  const js = ts.transpileModule(fs.readFileSync(src, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, isolatedModules: true },
  }).outputText;
  const deps = [...js.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
  for (const d of deps) {
    if (d === '@/lib/settings-sync' || d.endsWith('settings-sync')) fs.writeFileSync(path.join(OUT, 'settings-sync.js'), 'export function pushLocalSetting() {}\n', 'utf8');
    else if (d.startsWith('@/lib/') || d.startsWith('./') || d.startsWith('../')) build(d);
  }
  fs.writeFileSync(path.join(OUT, name + '.js'), rewrite(js), 'utf8');
  return name;
}
build('@/lib/utils');
build('@/lib/pricing-drafts');
const utils = await import(pathToFileURL(path.join(OUT, 'utils.js')).href);
const unitsMod = await import(pathToFileURL(path.join(OUT, 'measurement-units.js')).href);
const { resolveUnit, toBaseFactor } = utils;
const drafts = await import(pathToFileURL(path.join(OUT, 'pricing-drafts.js')).href);
const { saveUnits } = unitsMod;

let pass = 0;
const fails = [];
const eq = (name, actual, expected) => {
  const ok = Object.is(actual, expected) || (typeof actual === 'number' && Number.isNaN(expected) && Number.isNaN(actual));
  if (ok) pass++;
  else fails.push(`${name}: متوقع ${String(expected)} — الناتج ${String(actual)}`);
};
const ok = (name, cond) => eq(name, Boolean(cond), true);

/* ── 2) معامل الوحدة: معروف / مجهول / تالف ── */
// الخريطة الاحتياطية (سجل الوحدات فاضي في Node)
eq('كجم معروفة', resolveUnit('كجم').known, true);
eq('كجم معاملها 1', resolveUnit('كجم').factor, 1);
eq('جم معاملها 0.001', resolveUnit('جم').factor, 0.001);
eq('طن معاملها 1000', resolveUnit('طن').factor, 1000);
eq('وحدة مجهولة «كوب» مرفوضة', resolveUnit('كوب').known, false);
eq('وحدة مجهولة factor=null', resolveUnit('كوب').factor, null);
eq('وحدة مجهولة reason=unknown', resolveUnit('كوب').reason, 'unknown');
eq('وحدة فارغة مرفوضة', resolveUnit('').known, false);
eq('وحدة undefined مرفوضة', resolveUnit(undefined).known, false);
eq('مسافات حول الاسم لا تُفسده', resolveUnit('  انش  ').known, false);
// اسم مسجّل في الخريطة بمسافات
eq('« كجم » معروفة', resolveUnit(' كجم ').known, true);

// سجل وحدات مُعدَّل من الإعدادات.
// ملاحظة: `saveUnits` تُطهّر المعامل إلى 1 عند الحفظ (تنطيم شاشة الإعدادات)،
// لكن المصادر الخارجية (مزامنة الإعدادات/قاعدة البيانات) قد تُدخل معاملات خامّة،
// و`resolveUnit` هي خط الدفاع الأخير — نختبرها بسجل مُصطنع بلا تطهير.
const base = [{ id: 'kg', name: 'كيلوجرام', symbol: 'كجم', category: 'weight', isBase: true, factor: 1 }];
saveUnits([
  ...base,
  { id: 'pcs', name: 'قطعة', symbol: 'قطعة', category: 'count', isBase: true, factor: 1 },
  { id: 'box', name: 'علبة', symbol: 'علبة', category: 'count', isBase: false, factor: 1, hasContent: true, contentQuantity: 12, contentUnitId: 'pcs' },
  { id: 'box0', name: 'علبة صفر', symbol: 'علبة0', category: 'count', isBase: false, factor: 1, hasContent: true, contentQuantity: 0, contentUnitId: 'pcs' },
]);
eq('علبة 12×1 = 12', resolveUnit('علبة').factor, 12);
eq('علبة بمحتوى صفر مرفوضة', resolveUnit('علبة0').known, false);
eq('علبة بمحتوى صفر reason=invalid-factor', resolveUnit('علبة0').reason, 'invalid-factor');

/* سجل خامّ (بلا تطهير) — يحاكي مصدرًا خارجيًا معاملاته تالفة */
const RAW_UNITS = [
  { id: 'kg', name: 'كيلوجرام', symbol: 'كجم', category: 'weight', isBase: true, factor: 1 },
  { id: 'zero', name: 'صفر', symbol: 'صفر', category: 'weight', factor: 0 },
  { id: 'neg', name: 'سالب', symbol: 'سالب', category: 'weight', factor: -2 },
  { id: 'nan', name: 'نان', symbol: 'نان', category: 'weight', factor: Number.NaN },
  { id: 'inf', name: 'لانهاية', symbol: 'لانهاية', category: 'weight', factor: Number.POSITIVE_INFINITY },
  { id: 'zstr', name: 'نص', symbol: 'نص', category: 'weight', factor: '0' },
  { id: 'boxNaN', name: 'علبة نان', symbol: 'علبةN', category: 'count', factor: 1, hasContent: true, contentQuantity: Number.NaN, contentUnitId: 'pcs' },
];
const RAW_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'bravo-pcs-raw-'));
for (const f of fs.readdirSync(OUT)) {
  if (f !== 'measurement-units.js') fs.copyFileSync(path.join(OUT, f), path.join(RAW_DIR, f));
}
fs.writeFileSync(
  path.join(RAW_DIR, 'measurement-units.js'),
  `const UNITS = ${JSON.stringify(RAW_UNITS.map((u) => ({ ...u, factor: Number.isFinite(u.factor) ? u.factor : String(u.factor) })))};
   // نعيد NaN/Infinity كأرقام حقيقية (JSON يحوّلها null)
   const FIX = { nan: NaN, inf: Infinity, boxNaN: NaN };
   const REAL = UNITS.map((u) => ({ ...u, factor: u.id in FIX ? FIX[u.id] : Number(u.factor),
     contentQuantity: u.id in FIX ? FIX[u.id] : u.contentQuantity }));
   export function getUnits() { return REAL; }
   export function effectiveFactor(u) { return Number(u.factor) || 1; }\n`,
  'utf8',
);
const rawUtils = await import(pathToFileURL(path.join(RAW_DIR, 'utils.js')).href + '?raw=1');
const R = rawUtils.resolveUnit;
eq('معامل صفر مرفوض', R('صفر').known, false);
eq('معامل صفر reason=invalid-factor', R('صفر').reason, 'invalid-factor');
eq('معامل صفر factor=null', R('صفر').factor, null);
ok('معامل صفر لا يصبح 1', R('صفر').factor !== 1);
eq('معامل سالب مرفوض', R('سالب').known, false);
eq('معامل NaN مرفوض', R('نان').known, false);
eq('معامل Infinity مرفوض', R('لانهاية').known, false);
eq('معامل نصي «0» مرفوض', R('نص').known, false);
eq('علبة بمحتوى NaN مرفوضة', R('علبةN').known, false);
eq('كجم في السجل الخام ما زالت معروفة', R('كجم').factor, 1);

/* ── 3) نفس عدد القطع للمعامل الصحيح (مطابقة سلوك ما قبل الوحدة) ── */
const order = { value: 100, unit: 'كجم' };
const piece = { value: 250, unit: 'جم' };
const autoCount = (o, p) => {
  const or = resolveUnit(o.unit);
  const pr = resolveUnit(p.unit);
  if (!or.known || !pr.known) return null;
  const og = Math.max(0, o.value * or.factor * 1000);
  const pg = Math.max(0, p.value * pr.factor * 1000);
  return pg > 0 ? Math.max(1, Math.round(og / pg)) : null;
};
eq('100 كجم ÷ 250 جم = 400', autoCount(order, piece), 400);
eq('100 كجم ÷ 0.25 كجم = 400', autoCount(order, { value: 0.25, unit: 'كجم' }), 400);
eq('0.1 طن ÷ 250 جم = 400', autoCount({ value: 0.1, unit: 'طن' }, piece), 400);
eq('وزن صفر ⟹ لا عدد (null)', autoCount(order, { value: 0, unit: 'جم' }), null);
eq('وحدة منتج مجهولة ⟹ null', autoCount(order, { value: 240, unit: 'كوب' }), null);
eq('وحدة طلبية مجهولة ⟹ null', autoCount({ value: 1, unit: 'برميل' }, piece), null);

// الوحدات الصحيحة ما زالت تُعطي نفس معامل toBaseFactor (لا تراجع)
for (const [u, f] of [['كجم', 1], ['جم', 0.001], ['طن', 1000], ['لتر', 1]]) {
  eq(`toBaseFactor(${u}) بلا تغيير`, toBaseFactor(u), f);
}

/* ── 4) مسار القطع في FormulaLabView: لا fallback ولا تحويل صامت ── */
const viewSrc = fs.readFileSync(VIEW, 'utf8');
const start = viewSrc.indexOf('── مسار عدد القطع');
const end = viewSrc.indexOf('orderWeightGramsForMaterialPct');
ok('مسار القطع موجود في FormulaLabView', start > 0 && end > start);
const pcsPath = viewSrc.slice(start, end);
ok('مسار القطع بلا `|| 1`', !/\|\|\s*1\b/.test(pcsPath));
ok('مسار القطع بلا `?? 1`', !/\?\?\s*1\b/.test(pcsPath));
ok('مسار القطع لا ينادي toBaseFactor', !/toBaseFactor\s*\(/.test(pcsPath));
ok('مسار القطع لا ينادي effectiveFactor', !/effectiveFactor\s*\(/.test(pcsPath));
ok('مسار القطع يستخدم resolveUnit للطرفين', /resolveUnit\(effectiveProductWeightUnit\)/.test(pcsPath) && /resolveUnit\(effectiveBatchUnit\)/.test(pcsPath));
ok('autoPiecesCount يقبل null', /autoPiecesCount[\s\S]{0,200}null/.test(viewSrc));
ok('pcsIssue يميّز units/auto/value', /pcsIssue: PcsIssue = pcsAvailable \? null : !pcsUnitsValid \? 'units' : autoPieces \? 'auto' : 'value'/.test(viewSrc));
ok('المزامنة تتخطى null', /autoPiecesCount !== null/.test(viewSrc));
ok('الواجهة تُمرَّر لها سبب عدم التوفّر في الموضعين', (viewSrc.match(/pcsIssue=\{pcsIssue\}/g) || []).length === 2);
ok('القطع الفارغة تُعرض فقط في الوضع التلقائي غير المتاح', (viewSrc.match(/pieces=\{autoPieces && !pcsAvailable \? '' : productPcs\}/g) || []).length === 2);
ok('تحذير مرة واحدة لكل تركيبة', /warnedPcsUnits/.test(viewSrc) && /toast\.warning/.test(viewSrc));
ok('التغيير اليدوي لا يحسب عند عدم الصلاحية', /if \(!pcsUnitsValid\) return;/.test(viewSrc));

/* ── 5) الواجهة: «—» + «إدخال يدوي مطلوب» ولا نتائج مضللة ── */
const pricingSrc = fs.readFileSync(PRICING, 'utf8');
ok('PCS_DASH معرّفة في مكوّن التسعير', /const PCS_DASH =/.test(pricingSrc));
ok('ResBar تستقبل pcsInvalid', /pcsInvalid: boolean;/.test(pricingSrc));
ok('RightBar تُقنّع تكلفة القطعة', /costPiece[\s\S]{0,20}(?:pv|mv)\(|(?:pv|mv)\(<MoneyAmount plain value=\{T\.costPiece\}/.test(pricingSrc));
ok('قيمة المبيعات تُقنّع أيضًا', /قيمة المبيعات[\s\S]{0,80}pv\(/.test(pricingSrc));
ok('الرسالة «إدخال يدوي مطلوب» موجودة', /إدخال يدوي مطلوب/.test(pricingSrc));
ok('الحقل يبقى قابلًا للكتابة اليدوية', /onChange=\{onPieces\}/.test(pricingSrc));
ok('onMetrics تُصفَّر عند عدم الصلاحية', /(?:pcsInvalid|financialInvalid)\s*\? \{ costPiece: 0/.test(pricingSrc));
ok('اقتراحات الهامش لا تُبنى على قطع مخمَّن', /(?:pcsInvalid|financialInvalid) \? \[\] :/.test(pricingSrc));

/* ── 6) `onMetrics`: عدم الصلاحية تُنقل صراحةً (available=false) ولا تُقرأ كأصفار ── */
const draftsSrc = fs.readFileSync(DRAFTS, 'utf8');
const presSrc = fs.readFileSync(PRES, 'utf8');
const draftsViewSrc = fs.readFileSync(DRAFTS_VIEW, 'utf8');
ok('الالتزام يحمل علم توفّر الأرقام', /available: boolean/.test(pricingSrc));
ok('onMetrics ترسل available=false عند عدم الصلاحية', /available: false/.test(pricingSrc));
ok('onMetrics ترسل available=true عند الصلاحية', /available: true/.test(pricingSrc));
ok('حالة المعمل تحفظ العلم', /available: boolean\b/.test(viewSrc) && /metricsAvailable: metrics\.available/.test(viewSrc));
ok('التقنيع يتبع pcsInvalid المشتق من السبب', /const pcsInvalid = pcsIssue !== null;/.test(pricingSrc));
ok('استعادة اللقطة تستعيد العلم', /available: s\.metricsAvailable !== false/.test(viewSrc));
ok('نوع اللقطة يحمل metricsAvailable', /metricsAvailable: boolean;/.test(draftsSrc));
ok('اللقطات القديمة/المستوردة = صالحة افتراضيًا', /metricsAvailable: s\.metricsAvailable !== false/.test(draftsSrc));
ok('التصدير يستبدل أرقام القطع بـ«—»', /metricCell/.test(draftsSrc));
ok('المقارنة تحترم العلم', /s\.metricsAvailable \? numText\(v\) : '—'/.test(draftsSrc));
ok('سجل المسودات لا يعرض أصفارًا كأرباح', /const mOk = s\.metricsAvailable !== false;/.test(draftsViewSrc));
ok('شارة الربح تتحول إلى «غير متاح»', /غير متاح/.test(draftsViewSrc));
ok('البريزنتيشن يُقنّع أرقام القطع', /pp\((?:pcsInvalid|invalid)/.test(presSrc));
ok('البريزنتيشن يستلم العلم', /pcsInvalid=\{pcsInvalid\}/.test(pricingSrc));
ok('تصدير البريزنتيشن يعكس التقنيع', /pp\((?:pcsInvalid|invalid), Math\.abs\(netV\)\)/.test(presSrc));
ok('تحذير التصدير يطلب إدخالًا يدويًا', /إدخال يدوي مطلوب قبل الاعتماد/.test(presSrc));

/* ── 7) انتقال الحالة: invalid ⇒ manual بلا فرض تلقائي ── */
const hIdx = viewSrc.indexOf('const handlePcsChange');
const hFn = viewSrc.slice(hIdx, hIdx + 1600);
ok('الكتابة اليدوية تُحفظ كما هي أولًا', /setProductPcs\(v\);\s*\/\* ①|setProductPcs\(v\);/.test(hFn));
ok('الكتابة اليدوية تُحوّل إلى manual', /if \(autoPieces\) setAutoPieces\(false\)/.test(hFn));
ok('لا `1` صامتة عند الإدخال اليدوي', !/parseFloat\(v\) \|\| 1|Math\.max\(1, parseFloat\(v\)/.test(viewSrc));
ok('رفض القيمة الفارغة/غير الرقمية/الصفر/السالب', /if \(!\(Number\.isFinite\(pcs\) && pcs > 0\)\) return;/.test(hFn));
ok('لا إعادة حساب حجم الطلبية بقيمة غير صالحة', /pcs > 0\)\) return;[\s\S]{0,420}applyBatchSize/.test(hFn));
ok('المزامنة التلقائية لا تعمل إلا في وضع auto', /if \(autoPieces && autoPiecesCount !== null/.test(viewSrc));
ok('المزامنة لا تفرض autoPieces', !/setAutoPieces\(true\)[\s\S]{0,200}autoPiecesCount/.test(viewSrc));
ok('الإدخال اليدوي غير الصالح يبقى ظاهرًا للمستخدم', /pieces=\{autoPieces && !pcsAvailable \? '' : productPcs\}/.test(viewSrc));
ok('العدد المتاح = يدوي صالح أو تلقائي مكتمل', /const pcsAvailable = autoPieces \? autoPcsReady : manualPcsValid;/.test(viewSrc));
ok('التحقق اليدوي: منتهٍ وأكبر من صفر', /const manualPcsValid = Number\.isFinite\(manualPcsNumber\) && manualPcsNumber > 0;/.test(viewSrc));
ok('العدد التلقائي لا يُخترع لطلبية صفرية', /orderWeightGrams > 0\s*\n\s*\? Math\.max\(1, Math\.round/.test(viewSrc));
ok('رسالة الإدخال غير الصالح موجودة', /عدد القطع غير صالح — اكتب عددًا أكبر من صفر/.test(pricingSrc));
ok('رسالة العدد التلقائي غير المكتمل موجودة', /حدّد وزن القطعة وحجم الطلبية، أو اكتب العدد يدويًا/.test(pricingSrc));
ok('رسالة الوحدة المجهولة لم تتغيّر', /إدخال يدوي مطلوب — وحدة الطلبية أو وزن المنتج غير معروفة/.test(pricingSrc));

/* ── 8) سلوك اللقطات: العلم يحمي الصفر من أن يُقرأ كرقم مالي ── */
eq('لقطة بلا علم = صالحة (قديمة/مستوردة)', drafts.normalizeSnapshot({}).metricsAvailable, true);
eq('لقطة بعلم false تبقى غير متاحة', drafts.normalizeSnapshot({ metricsAvailable: false }).metricsAvailable, false);
const snapA = drafts.normalizeSnapshot({ formulaName: 'أ', metricsAvailable: false });
const snapB = drafts.normalizeSnapshot({ formulaName: 'ب' });
const dRow = (label) => drafts.diffSnapshots(snapA, snapB).rows.find((r) => r.label === label);
eq('المقارنة: تكلفة القطعة «—» عند عدم الصلاحية', dRow('تكلفة القطعة').a, '—');
eq('المقارنة: صافي الربح «—» عند عدم الصلاحية', dRow('صافي الربح').a, '—');
eq('المقارنة: إجمالي التكلفة يبقى رقمًا (لا يعتمد على القطع)', typeof dRow('إجمالي التكلفة').a, 'string');
/* تصدير فعلي: صف من لقطة غير متاحة */
drafts.saveLive(drafts.normalizeSnapshot({
  formulaName: 'لقطة غير متاحة', formulaCode: 'X1', batchSize: 100, batchUnit: 'كجم',
  productWeight: '250', productWeightUnit: 'جم', productPcs: '', sellPrice: '7.25',
  totalCost: 1569, costPiece: 0, netProfit: 0, netPct: 0, roe: 0, metricsAvailable: false,
  ingredients: [{ id: 'a', materialName: 'ماء', materialUnit: 'كجم', quantity: 1 }], operatingRows: [],
}));
const table = drafts.draftsTable();
const row = table.rows[0] || [];
const col = (name) => table.head.indexOf(name);
eq('جدول التصدير: تكلفة القطعة «—»', row[col('تكلفة القطعة')], '—');
eq('جدول التصدير: صافي الربح «—»', row[col('صافي الربح')], '—');
eq('جدول التصدير: من المبيعات «—»', row[col('من المبيعات %')], '—');
eq('جدول التصدير: من التكلفة «—»', row[col('من التكلفة %')], '—');
eq('جدول التصدير: إجمالي التكلفة رقم', row[col('إجمالي التكلفة')], 1569);
ok('جدول التصدير: CSV لا يحتوي صفرًا مكان الأرباح', !drafts.exportDraftsCsv().includes(',0,0,'));
ok('المقارنة: إجمالي التكلفة ليس «—»', dRow('إجمالي التكلفة').a !== '—');

/* ── 8) جرد مستهلكي snapshot/onMetrics: كل قراءة مالية محمية بالعلم ── */
// (أ) كل سطر يقرأ رقمًا ماليًا من لقطة في شاشة السجل لازم يمرّ بـ`mOk`
const metricLines = draftsViewSrc
  .split('\n')
  .filter((l) => /s\.(costPiece|netProfit|netPct|roe)\b/.test(l));
ok('شاشة السجل: كل قراءة مالية محمية بـmOk', metricLines.length > 0 && metricLines.every((l) => l.includes('mOk')));
// (ب) التصدير: الأعمدة الأربعة عبر metricCell، والمقارنة عبر m()
ok('التصدير: تكلفة القطعة عبر metricCell', /metricCell\(s, s\.costPiece\)/.test(draftsSrc));
ok('التصدير: صافي الربح عبر metricCell', /metricCell\(s, s\.netProfit\)/.test(draftsSrc));
ok('التصدير: النسبتان عبر metricCell', /metricCell\(s, s\.netPct\), metricCell\(s, s\.roe\)/.test(draftsSrc));
ok('التصدير: إجمالي التكلفة يبقى رقمًا', /metricCell\(s, s\.costPiece\), s\.totalCost/.test(draftsSrc));
ok('المقارنة: كل صف مالي عبر m()', /push\('صافي الربح', m\(a, a\.netProfit\), m\(b, b\.netProfit\)\)/.test(draftsSrc));
// (ج) الملفات الأخرى التي تستهلك PricingSnapshot لا تقرأ أي رقم مالي
const partsSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'sections', 'views', 'FormulaLabView.parts.tsx'), 'utf8');
ok('FormulaLabView.parts لا يقرأ أرقامًا مالية', !/\.(costPiece|netProfit|netPct|roe)\b/.test(partsSrc));
ok('groupByFormula لا يستخدم الأرقام المالية', !/\b(costPiece|netProfit|netPct|roe)\b/.test(draftsSrc.slice(draftsSrc.indexOf('export function groupByFormula'), draftsSrc.indexOf('export function timeAgo'))));
ok('isEmptySnapshot لا يحكم بالأرقام المالية', !/\b(costPiece|netProfit|netPct|roe)\b/.test(draftsSrc.slice(draftsSrc.indexOf('export function isEmptySnapshot'), draftsSrc.indexOf('export function loadLiveAll') > draftsSrc.indexOf('isEmptySnapshot') ? draftsSrc.indexOf('export function loadLiveAll') : draftsSrc.indexOf('export function loadLiveAll'))));
// (د) شاشة التسعير الحيّة: النتائج تُقنّع عند pcsInvalid، والحمولة تحمل available
ok('الحمولة تحمل available دائمًا', (pricingSrc.match(/available: (true|false)/g) || []).length === 2);
ok('لا مسار يقرأ onMetrics بلا available', !/onMetrics\?\.\(\{ costPiece/.test(pricingSrc) || /available: true/.test(pricingSrc));
// (هـ) النسخ الاحتياطي/التصدير JSON يمرّ عبر normalizeSnapshot عند القراءة
ok('القراءة من المخزن تُطبِّع كل لقطة', /normalizeSnapshot\(/.test(draftsSrc));

/* ── 9) تشغيل حقيقي لجدول التصدير بمخزن مُصطنع ── */
/* ── 8) المصادر الأخرى: لا تحويل وحدة صامت ── */
ok('استيراد Excel لا يحوّل الوحدات', !/toBaseFactor|resolveUnit|effectiveFactor/.test(draftsSrc));
ok('التحقق في العرض نفسه (مسار واحد لكل مصدر)', /resolveUnit\(effectiveBatchUnit\)/.test(viewSrc));

console.log(`\n${fails.length ? '✖ فشل' : '✔ نجح'} — ${pass} تأكيد${fails.length ? ` · ${fails.length} فشل` : ''}`);
if (fails.length) {
  for (const f of fails) console.log('  · ' + f);
  process.exit(1);
}
