# وحدة `autoPiecesCount` — التنفيذ · نتيجة

> الفرع `arena/2fbf034e-energy` · الأساس `ce046e7` (تقرير التدقيق `UNIT-AUTOPIECES-AUDIT.md`)
> السياسة المعتمدة: **P1–P6** — لا معامل وحدة افتراضي/تخمين داخل أي مسار مالي.
> الاختبارات: `npm run pricing:unit-pcs` ⇒ **111/111** · `pricing:unit-weight` **136/136** · `pricing:golden` **12/12** · `costing-golden` **24/24** · `domain-golden` **25/25**

## 1) المشكلة كما كانت (من التدقيق)

`autoPiecesCount` كان يُحسب عبر `toBaseFactor(unit) || 1`، و`1` تعني «جرام». لذلك:

- وحدة منتج مجهولة («كوب» = 240 جم) ⇒ العدد **1** بدل 2 · `costPiece=1819` · `net=−1811.75` · `netPct=−24989.66%` · `bePieces=0`.
- وحدة طلبية مجهولة («برميل» = 1000 كجم) ⇒ العدد **400** بدل 400,000، والنتيجة تبدو سليمة وهي مضلِّلة (×1000).
- معامل صفر/سالب/`Infinity` ⇒ يُستبدل صامتًا بـ1 ⇒ نفس أرقام الحالة الخاطئة.

## 2) ما نُفِّذ

### A — `resolveUnit` في `src/lib/utils.ts` (المصدر الوحيد للحقيقة)

```ts
export type UnitResolution = {
  known: boolean; factor: number | null; name: string;
  reason: 'unknown' | 'invalid-factor' | null;
};

const found = getUnits().find(symbol|id|name مطابق);
if (found) {
  // المعامل يُحسب من الحقول الخام — لا عبر effectiveFactor
  factor = found.hasContent && found.contentUnitId
    ? Number(found.contentQuantity ?? 0) * Number(contentUnit?.factor)   // NaN إن كان المحتوى تالفًا
    : Number(found.factor);
} else if (hasOwn(TO_BASE_FACTOR, name)) factor = TO_BASE_FACTOR[name];
else return { known: false, factor: null, reason: 'unknown' };

if (!Number.isFinite(factor) || factor <= 0) return { known: false, factor: null, reason: 'invalid-factor' };
```

- **لا معامل افتراضي إطلاقًا**: `unknown` و`invalid-factor` يعيدان `factor: null`.
- لماذا لا `effectiveFactor`؟ لأنها `Number(u.factor) || 1` — تحوّل `0` و`NaN` إلى 1، أي تُميت التالف. `resolveUnit` تفحص الخام.
- `toBaseFactor` و`isKnownUnit` **لم يتغيرا** — كل مسار لم يُهاجَر يحتفظ بسلوكه القديم حرفيًا.

### B — مسار القطع في `FormulaLabView.tsx` فقط

| قبل | بعد |
|---|---|
| `productWeightGrams = ... (toBaseFactor(u\|\|UNIT_G) \|\| 1) * 1000` | `pcsUnitsValid ? v × res.factor × 1000 : 0` |
| `orderWeightGrams = ... (toBaseFactor(u\|\|UNIT_KG) \|\| 1) * 1000` | نفس النمط |
| `autoPiecesCount = ... : 1` | `number \| null` — **null = غير متاح** (لا 1) |
| `pcsSource` غير موجود | `'manual' \| 'auto' \| 'invalid'` |
| المزامنة تكتب `String(autoPiecesCount)` | تتخطى الكتابة عند `null` |
| `handleProductWeightChange` يعيد الحساب دائمًا | يعود بلا حساب عند `!pcsUnitsValid` |
| `handlePcsChange` يحسب حجم الطلبية من وحدات مخمَّنة | يحسب فقط عند `pcsUnitsValid` · الكتابة اليدوية للعدد تبقى مسموحة |
| — | `toast.warning` **مرة واحدة لكل تركيبة** وحدات مجهولة، تسمّي الوحدة المسببة (`warnedPcsUnits` ref) |

- **عند تغيير الوحدة إلى معروفة**: `pcsUnitsValid` تصبح `true` ⇒ العدد التلقائي يعود فورًا بلا أي تغيير في البيانات المحفوظة (لا تطبيع للوحدة، لا كتابة فوق المسودة).
- **مسار الخامات غير ملموس**: `orderWeightGramsForMaterialPct` يحمل التعبير القديم حرفيًا (`toBaseFactor(...) || 1`) ويُستخدم لحساب `pct` فقط — وُضع كاسم صريح ليفصل النطاقين ويُفتح في الوحدة التالية.

### C — الواجهة: رقم صادق بدل رقم مضلِّل

`ProductPricingSection` تستقبل `pcsInvalid?: boolean` (افتراضي `false` — لا أثر على أي مستهلك آخر)، و`FormulaLabView` تمرّرها في الموضعين (`:1678` · `:1748`) مع `pieces=''`.

| الحقل | عند `pcsInvalid` |
|---|---|
| تكلفة القطعة · ربح/خسارة القطعة · ربح/خسارة الطلبية | «—» |
| نسبة الربح من المبيعات · العائد على التكلفة · نسبة الصافي (hero) | «—» |
| قيمة المبيعات · السعر المقترح · سعر التعادل | «—» |
| تكلفة الخامات/التشغيل للقطعة (ResBar + جدول الملخص) | «—» |
| شارة عدد القطع · «الطلبية كلها (N قطعة)» · «N قطعة» | «—» |
| عدد القطع عند التعادل | «—» |
| أزرار هوامش البيع المقترحة | لا تُبنى ([]) |
| `onMetrics` (سجل التسعير) | `available: false` + أصفار حاملة شكل — **العلم هو الحقيقة** والمستهلكون يعرضون «—» |
| تكلفة الطلبية الإجمالية (`grand`) وبنودها | **تبقى معروضة** — لا تعتمد على `pcs` |
| قسم النتائج كله | **يبقى ظاهرًا** (قرار المالك: لا إخفاء) |

- تحت حقل «العدد المطلوب» تظهر رسالة `role="status"`: **«إدخال يدوي مطلوب — وحدة الطلبية أو وزن المنتج غير معروفة…»**، والحقل `TextField` يبقى قابلًا للكتابة (`onChange={onPieces}`).
- بمجرد أن يكتب المستخدم عددًا: `autoPieces` تصبح `false` ⇒ `pcsSource='manual'` ⇒ الأرقام تُحسب من عدد صريح كتبه المستخدم (سلوك مقصود ومعلن، وليس تخمينًا).
- شارة الوزن في نفس الشريط تظل تحت سلطة وحدة `unitGrams` المغلقة (`unitWeightValid`) — لا تداخل.

## 2-ب) تمثيل عدم الصلاحية صراحةً في `onMetrics` ومستهلكيه

المالك رفض أن تُقرأ الأصفار كقيمة مالية. لذلك:

| الطبقة | التغيير |
|---|---|
| `ProductPricingSection` | حمولة `onMetrics` صارت `{ costPiece, totalCost, netProfit, netPct, roe, available: boolean }` — `available=false` عند `pcsInvalid` |
| `FormulaLabView` | حالة `metrics` تحمل `available` · `snapshotOf` يكتب `metricsAvailable: metrics.available` · `applySnapshot` يستعيد العلم |
| `PricingSnapshot` (نوع محفوظ) | `metricsAvailable: boolean` — **لقطات قديمة/مستوردة بلا الحقل = `true`** (`s.metricsAvailable !== false`) فلا تتغير دلالتها |
| سجل/بريزنتيشن المسودات (`PricingDraftsView`) | شارة الربح تصير «غير متاح» + «—» · تكلفة القطعة/من المبيعات/من التكلفة «—» |
| تصدير CSV/Excel (`pricing-drafts`) | `metricCell` يكتب «—» في أعمدة تكلفة القطعة/صافي الربح/النسب · **إجمالي التكلفة يبقى رقمًا** (لا يعتمد على القطع) |
| استيراد Excel | خلية «—» في عمود تكلفة القطعة ⇒ `metricsAvailable: false` (لا صفر) |
| المقارنة (`diffSnapshots`) | صفوف تكلفة القطعة/صافي الربح/النسب «—» لأي طرف غير متاح |
| البريزنتيشن والتصدير (`ProductPricingSection.presentation`) | `pcsInvalid` يُقنّع `pages`/`xrows`/`deckData` نفسها ⇒ الشاشة وPNG/PDF/Excel كلها متطابقة: «—» + تحذير «إدخال يدوي مطلوب قبل الاعتماد على أي رقم للقطعة» |

**صفر مسار يعرض صفرًا كربح حقيقي**: إما رقم محسوب من قطع صريح، أو «—».

## 2-ج) التحقق من العدد اليدوي والانتقال `invalid → valid → manual`

```ts
const manualPcsNumber = parseFloat(productPcs);
const manualPcsValid  = Number.isFinite(manualPcsNumber) && manualPcsNumber > 0;
const autoPcsReady    = pcsUnitsValid && autoPiecesCount !== null;
const pcsAvailable    = autoPieces ? autoPcsReady : manualPcsValid;

const pcsIssue: PcsIssue = pcsAvailable ? null
  : !pcsUnitsValid ? 'units' : autoPieces ? 'auto' : 'value';
```

| القاعدة | التنفيذ |
|---|---|
| الإدخال اليدوي لا يُعاد إلى 1 | حُذفت `Math.max(1, parseFloat(v) || 1)` نهائيًا · القيمة غير الصالحة ⇒ `return` بلا أي حساب |
| رقم منتهٍ > 0 فقط | `Number.isFinite(pcs) && pcs > 0` قبل حساب حجم الطلبية |
| الفارغ/الصفر/السالب/غير الرقمي | لا تُحسب، ولا تُكتب فوقها قيمة، والنتائج تبقى «—» |
| نص المستخدم لا يُفقد | `setProductPcs(v)` أولًا · الحقل يعرضه كما هو ما دام الوضع يدويًا (`pieces={autoPieces && !pcsAvailable ? '' : productPcs}`) |
| لا فرض تلقائي | المزامنة مشروطة بـ`autoPieces && autoPiecesCount !== null` · `setAutoPieces(true)` لا يحدث إلا بتصفير/استعادة لقطة/زر «تلقائي» |
| سبب مختصر للعرض | `pcsIssue` = `units` (نفس رسالة الوحدة السابقة بلا تغيير) · `auto` (وزن/طلبية غير مكتملة) · `value` (إدخال غير صالح) |
| العدد التلقائي لا يُخترع | `autoPiecesCount` تتطلب `orderWeightGrams > 0` كذلك ⇒ طلبية صفرية = «—» لا «1 قطعة» |

اختبارات: 18 تأكيدًا تغطي الترتيب (`setProductPcs` قبل الحارس) · غياب `parseFloat(v) || 1` · رفض كل قيمة غير صالحة · بقاء النص · تحوّل المصدر إلى `manual` · النصوص الثلاثة للرسائل.

## 2-د) جرد مستهلكي `onMetrics` و`PricingSnapshot`

| المستهلك | كيف يحترم العلم |
|---|---|
| `ProductPricingSection` (المنتج الوحيد) | يرسل `available: !pcsInvalid` |
| `FormulaLabView` (المستهلك الوحيد لـ`onMetrics`) | يخزّن `available` · `snapshotOf` يكتب `metricsAvailable` · `applySnapshot` يستعيده |
| `pricing-drafts.normalizeSnapshot` | الغياب ⇒ `true` (لقطات قديمة/مستوردة) |
| `pricing-drafts.rowOf` (جدول/CSV/Excel) | `metricCell` ⇒ «—» في 4 أعمدة مالية · إجمالي التكلفة رقم |
| `pricing-drafts.diffSnapshots` | `m()` ⇒ «—» لكل طرف غير متاح |
| `pricing-drafts.importTableRows` | خلية «—» ⇒ `metricsAvailable: false` |
| `pricing-drafts.exportDrafts/exportFormula` (JSON) | ينقل العلم داخل اللقطة؛ والقراءة تمرّ دائمًا بـ`normalizeSnapshot` |
| `pricing-drafts.groupByFormula` · `isEmptySnapshot` | لا تقرأ أي رقم مالي (تحقّق آلي) |
| `FormulaLabView.parts.resolveSnapshotStep` | لا يقرأ أي رقم مالي (تحقّق آلي) |
| `PricingDraftsView.SnapshotBits` | كل سطر يقرأ رقمًا ماليًا يمرّ بـ`mOk` (فحص سطر بسطر) |
| `ProductPricingSection.presentation` | يُقنّع بيانات الخطوات/التصدير نفسها |

إثبات تشغيلي (لا نصي فقط): بمخزن `localStorage` مُصطنع، حُفظت لقطة `metricsAvailable:false` ثم **`draftsTable()`** فعليًا ⇒ «—» في تكلفة القطعة/صافي الربح/النسبتين، و`1569` في إجمالي التكلفة، و`exportDraftsCsv()` لا يحوي أصفارًا مكان الأرباح.

## 3) مصفوفة السلوك بعد التنفيذ## 3) مصفوفة السلوك بعد التنفيذ

| الحالة | `pcs` | `pcsSource` | العرض | الصحيح |
|---|---|---|---|---|
| 1 · 100 كجم ÷ 250 جم | 400 | auto | نفس الأرقام السابقة | 400 ✔ |
| 2 · 100 كجم ÷ 0.25 كجم | 400 | auto | نفس الأرقام السابقة | 400 ✔ |
| 3 · وحدة منتج مجهولة «كوب» | `''` | invalid | «—» + «إدخال يدوي مطلوب» | لا تخمين ✔ |
| 4 · معامل منتج = 0 | `''` | invalid | «—» | لا تحويل إلى 1 ✔ |
| 5 · معامل منتج سالب | `''` | invalid | «—» | رفض ✔ |
| 6 · معامل `Infinity` | `''` | invalid | «—» | رفض ✔ |
| 7 · وحدة طلبية مجهولة «برميل» | `''` | invalid | «—» (كانت تبدو سليمة ×1000) | كشف التضليل ✔ |
| 8 · وزن القطعة/الطلبية غير مكتمل (auto) | `''` | — | «—» + «حدّد وزن القطعة…» | لا «1» مخترعة ✔ |
| 9 · إدخال يدوي «abd» أو «-5» أو «0» | النص كما كتبه | — | «—» + «إدخال غير صالح» | لا 1 صامتة ✔ |
| 10 · إدخال يدوي «30» | 30 | manual | تُحسب من 30 وتُعرض | اعتماد بعد التحقق ✔ |

## 4) جرد `|| 1` — 24 ⇒ 20 (بلا حذف من خارج النطاق)

| الملف | متبقٍ | التصنيف |
|---|---:|---|
| `FormulaLabView.tsx` | 11 | 1 نسبة الخامات (`:545`) + 8 مسارات خامات/تحويل (`:608,631,789,807,819,830,840,841`) + 2 `unitGrams` (`:1675,1745` — وحدة مغلقة) |
| `FormulaDetailView.tsx` | 5 | عرض/تفاصيل — خارج النطاق |
| `FormulaFormView/model.ts` | 2 | نموذج الحفظ — خارج النطاق |
| `FormulaLabView.parts.tsx` | 1 | عرض — خارج النطاق |
| `MaterialPickerModal.tsx` | 1 | عرض — خارج النطاق |
| **الإجمالي** | **20** | حُذف 5 من مسار القطع فقط، وأُضيف 1 صريح لنسبة الخامات |

**سُمِّي `:545` صراحةً بدل حذفه**: حذفُه يعني تغيير نسب الخامات المعروضة (قرار تجاري مستقل) — فهو خارج هذه الوحدة ويُفتح في وحدة «تكلفة الخامات».

## 5) الاختبارات

ملف جديد: `scripts/tests/pricing-unit-pcs.mjs` (`npm run pricing:unit-pcs` · **111 تأكيدًا**) — أُضيف إلى `test:domain`.

| محور القبول | التأكيد |
|---|---|
| وحدات معروفة = نفس `pcs` والمالي | `كجم/جم=400` · `كجم/كجم=400` · `طن/جم=400` · `toBaseFactor` للوحدات الأربع بلا تغيير |
| وحدة منتج مجهولة | `known=false` · `factor=null` · `autoCount=null` |
| وحدة طلبية مجهولة | نفس الرفض للطرفين (التحقق مشترك) |
| صفر/سالب/`NaN`/`Infinity`/نص «0» | رفض تلقائي `invalid-factor` — **لا تصبح 1** (سجل خامّ مصطنع يحاكي مصدرًا خارجيًا بلا تطهير) |
| محتوى الوحدة التالف | `contentQuantity = 0` أو `NaN` ⇒ رفض |
| إدخال يدوي بعد التحقق | رسالة «إدخال يدوي مطلوب» + `onChange={onPieces}` + `pcsSource='manual'` |
| استعادة المسودة / استيراد Excel | `pricing-drafts.ts` لا تحوي أي `toBaseFactor/resolveUnit/effectiveFactor` ⇒ لا تحويل صامت؛ التحقق يحدث في العرض بمسار واحد (`resolveUnit(effectiveBatchUnit)`) |
| لا `|| 1`/fallback في مسار القطع | فحص نصي لمقطع المسار: لا `|| 1` · لا `?? 1` · لا `toBaseFactor(` · لا `effectiveFactor(` |
| الواجهة لا تعرض رقمًا مضللًا | `PCS_DASH` · أقنعة ResBar/الملخص/المخرجات/البريزنتيشن · «قيمة المبيعات» مقنّعة |
| عدم الصلاحية صريحة في الحفظ | `available` في الحمولة · `metricsAvailable` في اللقطة · تطبيع الغياب إلى `true` · «—» في التصدير والمقارنة والسجل (اختبارات تشغيلية على `normalizeSnapshot`/`diffSnapshots`) |
| انتقال `invalid → manual` | ترتيب الكتابة قبل الحارس · التحول إلى `manual` · المزامنة لا تعمل في `manual` · لا `setAutoPieces(true)` تلقائي |

## 6) التحقق النهائي

| الفحص | النتيجة |
|---|---|
| `tsc --noEmit` | 0 أخطاء |
| `eslint src` | 0 |
| `pricing:unit-pcs` · `pricing:unit-weight` · `pricing:golden` · `costing-golden` · `domain-golden` | 111/111 · 136/136 · 12/12 · 24/24 · 25/25 |
| `buttons:guard` · `design:guard` · `css:guard` · `css:check` · `ds-conflicts --strict` · `css-override-audit --strict` · palette/colors | ✓ |
| `template:guard` | ✗ **قبل التعديل**: `ProductPricingSection.tsx: badge يدوي 6 (المسموح 5)` — مؤكَّد بإرجاع نسخة `HEAD` واختبارها، فالفشل قائم أصلًا وليس من هذه الوحدة (لم أرفع خط الأساس) |
| `eslint .` | 63 خطأ كلها من مجلد `.next-probe/` غير المتعقَّب (مخرجات فحص قديمة) — `eslint src` نظيف |
| `next build` | ناجح |
| `pages:guard` | **لم يُشغَّل/لم يُلمس** — خارج النطاق بقرار المالك |
| `dupes:guard` | new=0 · grown=0 (shrunk=1 · removed=2 — تحسّن) |
| المعاينة | 3311 بالبناء الجديد · 3000 لم يُلمس |

## 7) ما لم يُلمس (تأكيد)

- مسار تكلفة الخامات (`toBaseFactor` في `batchKg/qKg/cost`) · نسبة الخامات · `unitGrams` وحدتها المغلقة.
- `production-service` · `purchasing-service` · BigInt · قاعدة البيانات · migrations · بيانات العملاء: صفر.
- `pcs/costPiece/net/bePieces` في **الحالات الصحيحة**: صفر تغيير (ذهبية 12/12 + 136/136).
- `pages:guard` وخط أساسه · `centralization:guard` · `/api/accounting/aging`: صفر.

## 8) ملاحظات متبقية (مسجَّلة، لا تُصلَح هنا)

1. `unitGrams={(toBaseFactor(pricingWeightUnit) || 1) * 1000}` في الموضعين `:1675/:1745` — تخص وحدة `unitGrams` المغلقة؛ عرضُ الوزن محمي بـ`unitWeightValid` لكن تمرير المعامل نفسه لا يزال يخمّن. **مرشّح للوحدة التالية** مع مسار الخامات.
2. `setState` أثناء الرندر في مزامنة العدد التلقائي (`FormulaLabView:~602`) — نمط قائم قبل الوحدة؛ خطر أداء/تحذير React، خارج نطاق الإصلاح.
3. عند تفريغ وزن القطعة في الوضع التلقائي: لا يُكتب «1» بعد اليوم، ويبقى آخر عدد معروض. سلوك مقصود (العدد الصريح لا يُستبدل بتخمين)، قابل للمراجعة إن أراد المالك إفراغه.
4. `saveUnits` تُطهّر المعامل إلى 1 عند الحفظ (`measurement-units:sanitizeUnit`) — مصدر آخر للتخمين الصامت (على مستوى الإعدادات لا على مستوى المسار المالي). لم يُلمس؛ `resolveUnit` تحمي منه في العرض إذا وصلت بيانات خامّة من مصدر خارجي.
