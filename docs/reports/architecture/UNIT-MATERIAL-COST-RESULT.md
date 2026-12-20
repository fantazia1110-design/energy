# وحدة «تكلفة الخامات» — تقرير التنفيذ والنتائج

> الحالة: **منفَّذة ومُختبرة — بانتظار مراجعة المالك قبل أي Commit/Push**
> التقرير المرجعي المعتمد: `docs/reports/architecture/UNIT-MATERIAL-COST-AUDIT.md` · التدقيق المدفوع: `75ce176`
> الفرع: `arena/2fbf034e-energy` (فوق `5f7b65e`)

---

## 1) القرارات المطبَّقة

| القرار | التنفيذ |
|---|---|
| **B** — حجب الإجماليات عند سطر غير صالح | كل رقم مالي يعتمد على الخامات يتحول إلى «—» (`mv`)، وبطاقة النتائج تبقى ظاهرة + شريط تحذيري يسمّي السطر ووحدته. |
| تناقض الكمية والوحدة داخل الوحدة نفسها | `applyBatchSize` / تغيير الوحدة / الوزن / النسبة / السعر: الوحدة والكمية تُكتبان معًا أو لا تُكتبان. |
| `TO_BASE_FACTOR` للتوافق فقط | الوحدات المعروفة فقط تُحوَّل؛ لا معامل افتراضي للمجهول أو التالف في أي مسار مالي. |
| `''` وحدة غير صالحة | لا تُعامَل كجم؛ السطر يُعلَن غير صالح ويُسمّى. |

السياسة العامة: **لا صفر يُعرض كقيمة**، **لا إجمالي جزئي يبدو كاملًا**، **لا رمي خطأ للواجهة**، **لا تغيير للبيانات المحفوظة**.

---

## 2) الملفات

| الملف | التغيير |
|---|---|
| `src/domain/costing/material-line.ts` | **جديد** — `resolveMaterialLine({quantity, price, factor})` ⇒ `{valid, reason, kg, grams, cost, pricePerKg}`؛ `factor=null` ⇒ `unit-invalid`؛ القيم غير الصالحة `null` لا صفر. |
| `src/domain/costing/pricing.ts` | `PricingMaterialLite.valid?` · `materialsValid` · `invalidMaterials[]` في الناتج؛ `matTotal/grams = 0` داخليًا فقط عند عدم الصلاحية. بلا رمي. |
| `src/components/sections/views/FormulaLabView.tsx` | سطور مشتقة (`ingredientLines`) · `rawMaterialsCost` و`batchKg` و`pricingMaterials` من السطور لا من `ing.cost` · `unitFactorOf` · إصلاح `applyBatchSize`/`setLabWeight`/`setLabPct`/`setLabPrice`/`setLabUnit` · «—» في سطر الجدول وبطاقة الإجمالي · قناع `materialsIssue` · حماية `applySnapshot` (metrics غير متاحة عند سطر غير صالح) · استيراد تركيبة بلا وحدة افتراضية · نسبة الخامات بلا معامل 1 · إزالة كتلة `orderRows` الميتة (صفر مستهلكين). |
| `src/components/formula/ProductPricingSection.tsx` | يقبل `materialsIssue` · `financialInvalid = pcsInvalid \|\| materialsInvalid` · `mv()` يقنّع التكلفة/الإجمالي/الربح/التعادل/المقترح/القطع · `onMetrics.available=false` · لا اقتراحات هامش · شريط تحذيري بأسماء السطور. |
| `ProductPricingSection.presentation.tsx` | `invalid = pcsInvalid \|\| materialsInvalid` في كل الأرقام المالية والتصدير. |
| `FormulaDetailView.tsx` | `ingLine` بوحدات معروفة فقط · «—» للكمية/التكلفة/الإجماليات/الحجم · شريط بأسماء السطور · `orderUnit` المجهولة لا تُقدَّر بمعامل 1. |
| `FormulaFormView/model.ts` | `unitFactorOf/gramsPerUnitOf` صارمتان · `normalizeToTrial` لا يحوّل وحدة مجهولة · `ingredientLineCost`. |
| `FormulaFormView/view.tsx` | منع إضافة مادة/كتابة وزن/تغيير وحدة/اشتقاق نسبة/حفظ بمعامل مخترع + توست يسمّي الوحدة · «—» في العرض. |
| `FormulaLabView.parts.tsx` | `previewLiveCost` ترجع `number \| null` بدل صفر عند عدم الصلاحية. |
| `MaterialPickerModal.tsx` | معاينة التكلفة من الوحدة الحالية؛ وحدة مجهولة ⇒ «—» لا صفر. |
| `CostIntelligenceSection.tsx` + `CostEntryTables/view.tsx` | `baseUnavailable` ⇒ «الأساس —» وبنود النسبة «—». |
| `package.json` | `npm run pricing:material-units`. |
| `scripts/tests/pricing-material-units.mjs` | **جديد** — من 72 إلى **98 تأكيدًا**. |
| `scripts/tests/pricing-unit-pcs.mjs` | تحديث 5 تعبيرات فحص نصي فقط (أسماء `mv/financialInvalid/invalid`) — نفس الغرض، بلا إضعاف. |

---

## 3) الاختبارات

`npm run pricing:material-units` ⇒ **✔ 98 تأكيد** يغطي:
وحدات معروفة متوافقة ومختلفة (كجم/جم/طن/لتر/مل) · مجهولة/محذوفة/فارغة `''` · معامل `0`/سالب/`NaN`/`Infinity` · كمية أو سعر سالب/∞ · تغيير الوحدة ثم الكمية ثم السعر والعكس · `applyBatchSize` ثم تعديل السعر · تكلفة مخزنة قديمة (999) لا تُستخدم · أكثر من سطر أحدها غير صالح ⇒ اسم السطر وحجب الإجمالي · لقطة قديمة + سطر بلا وحدة ⇒ `metrics` غير متاحة · استيراد بلا وحدة ⇒ لا رقم · الذهبية 1569 / 2319 / 5.8 / 581 / 186 حرفيًا.

| مجموعة | النتيجة |
|---|---|
| `pricing-unit-pcs` | ✔ 111 |
| `pricing-unit-weight` | ✔ 136 |
| `pricing-material-units` | ✔ 98 |
| `pricing-golden` | ✔ 12 |
| `costing-golden` | ✔ 24 |
| `tsc --noEmit` | ✔ نظيف |
| `eslint src --max-warnings=0` | ✔ نظيف |
| `design-guard` · `buttons-guard` · `css-system` · `css:check` · `colors:check` · `palette:check` · `palette:usage:check` · `colors:source` · `dupes:guard` | ✔ |
| `next build` | ✔ |
| `template:guard` | ✗ **قائم قبل الوحدة** — `ProductPricingSection` 6 مقابل سقف 5 في خط الأساس منذ `HEAD` (لم يُرفع السقف). |

---

## 4) ما لم يُلمس (عن قصد)

- `unitGrams` و`autoPiecesCount`: صفر تعديل (مغلقتان).
- قواعد البيانات/migrations/بيانات العملاء/المنافذ المحمية: لا شيء.
- `toBaseFactor(...) || 1`: من أصل 6 مواضع في التدقيق، أُصلح موضع واحد كان يغذّي مسارًا ماليًا (`formula.orderUnit` في `derivedSeed` → `scale` → `scaledRawCost`)، والمتبقي **4 مواضع** موثّقة أدناه بإثبات عدم تأثيرها المالي.

### مواضع `toBaseFactor(...) || 1` المتبقية — إثبات عدم التأثير المالي

| # | الموضع | ما يغذّيه | الإثبات |
|---|---|---|---|
| 1 | `FormulaDetailView.tsx:196` (`smartTotal.gramsPer`) | `num` / `value` النصّيان فقط | لا يوجد أي مستهلك لـ`smartTotal.num` أو `.value` أو `.grams` — `grep smartTotal` يُظهر مستهلكًا واحدًا فقط: `smartTotal.unit` (تسمية وحدة العرض). التكلفة تُحسب من `ingLine`. |
| 2 | `FormulaDetailView.tsx:227` (`derivedSeed.gramsPer`) | `text` فقط (نص حقل كمية الطلبية) | القيمة المُعادة `{grams, text}`: `grams = seed` مشتق من مسار صارم (`resolveUnit` لوحدة الطلبية، وبلا معامل عند المجهول)، و`gramsPer` تدخل في `display` النصّي فقط. `scale` يستخدم `seed` لا `display`. |
| 3 | `FormulaLabView.tsx:1745` (`unitGrams` للمعمل) | `unitGrams` في `ProductPricingSection` | `pricingWeightUnit = productWeightUnitKnown ? effectiveProductWeightUnit : UNIT_G`. عند وحدة غير معروفة: `pcsUnitsValid = false` ⇒ `pcsIssue = 'units'` ⇒ `pcsInvalid = true` ⇒ كل رقم مالي `mv()` = «—»، `onMetrics.available=false`، لا اقتراحات هامش، والعرض/التصدير «—». فالرقم الممرَّر لا يظهر ولا يُخزَّن. وعند وحدة معروفة: `toBaseFactor` و`resolveUnit` يقرآن نفس المصدر (`getUnits` / `TO_BASE_FACTOR`) ⇒ نفس المعامل (M4: بلا فارق في الحالات الصحيحة). |
| 4 | `FormulaLabView.tsx:1816` (نفس القيمة في موضع العرض الثاني) | نفس ما سبق | نفس الإثبات — المكوّنان يستهلكان نفس الخصائص ونفس الحالة. |

**قيد قائم خارج نطاق الوحدة (يُحال إلى تدقيق `pieces`):** الوحدة الفارغة لوزن المنتج تُحوَّل إلى `UNIT_G` عبر `pricingWeightUnit` (قرار وحدة `unitGrams` المغلقة `d5e0b9d`) — لم يُلمس التزامًا ببوابة «لا تغيير بعد الإغلاق»، ويُدرج كبند في تقرير `pieces`.
- صيغة التخزين: بلا تغيير؛ لا إعادة كتابة صامتة؛ `estimatedCost` لا تُخزَّن ما دام سطر غير صالح.

---

## 5) المطلوب للمراجعة

1. مراجعة `git diff` (13 ملفًا · +428/−201).
2. اعتماد تحديث التعبيرات الخمسة في `pricing-unit-pcs.mjs` (أسماء متغيرات فقط).
3. بعد الاعتماد: Commit + Push على `arena/2fbf034e-energy` فقط.
