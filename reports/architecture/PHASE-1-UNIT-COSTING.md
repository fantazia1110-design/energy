# المرحلة 1 · وحدة التكلفة — **تقرير مقارنة قبل اعتماد المصدر المركزي**

> الفرع `arena/2fbf034e-energy` · HEAD `19988d5`
> **هذا التقرير لا ينقل منطقًا ولا يحذف تنفيذًا.** الغرض: إثبات ما تفعله التنفيذات الخمسة اليوم بالضبط (معادلة · مدخلات · تقريب · وحدات · عملة)، وتحديد أين تختلف، قبل اختيار المصدر المركزي.
> طريقة الإثبات: قراءة السورس + **مشغّل مقارنة عددي** يحمّل الملفات الفعلية (transpile) ويقارن النواتج على حالات موجبة/سالبة/صفرية/نصية. النواتج الخام في `reports/architecture/phase-1/costing-evidence.json`، والمشغّل في `/tmp/arch/cost-harness.mjs`.

## 1) المواضع الفعلية — الخمسة… وستة غيرها

الخمسة المسجّلة في F9 موجودة فعلًا، لكن الجرد بالاستيراد (لا بالاسم) كشف **أربعة مواضع إضافية** على نفس المسار. من الخطأ اعتبار الخمسة هي كل الخريطة:

| # | الموضع | مُصدَّر؟ | الأسطر | يستهلكه (منتج) | التصنيف |
|---|---|---|---|---|---|
| 1 | `src/lib/utils.ts` — `calculateMaterialCost` · `calculateTotalProductionCost` | نعم | L28–33 · L76–87 | `FormulaLabView` · `FormulaLabView.parts` | **الخمسة** |
| 2 | `src/lib/formula-store.ts` — `costOf` | **لا (داخلي)** | L135–137 | بيانات بذرة `seedFormulas` فقط (30 سطرًا · 6 تركيبات) | **الخمسة** |
| 3 | `src/lib/pricing-totals.ts` — `computePricingTotals` + `usePricingTotals` | نعم | 187 | `ProductPricingSection` (شاشة واحدة: `FormulaLabView`) | **الخمسة** — المصدر الحقيقي للأرقام على الشاشة |
| 4 | `src/lib/pricing.ts` — `priceFromCostAndMargin` · `marginPct` · `markupPct` · `validateMarginPct` | نعم | 31 | **صفر مستهلك منتج** · سكربتان (`domain-golden`, `finalization-audit`) | **الخمسة** — ميت في المنتج |
| 5 | `src/components/formula/costEngine.ts` — 21 دالة نقية | نعم | 197 | `CostEntryTables` (logic/view/types) → `FormulaLabView` · `CostIntelligenceSection` | **الخمسة** — أقرب مرشح لمصدر مركزي |
| 6 | `src/components/sections/views/FormulaLabView.tsx` — سلسلة داخلية | — | ~90 سطرًا | نفسها | **خارج الخمسة** — 5 مقادير منها ميتة (أدناه) |
| 7 | `src/components/formula/ProductPricingSection.math.ts` — `priceFromMargin` + `r2/round1` | نعم | 83 | `ProductPricingSection` | **خارج الخمسة** — سعر بيع بقرش |
| 8 | `src/lib/production-service.ts` — خطة الإنتاج | نعم | ~60 سطرًا مهتمة بالتكلفة | `ProductionView` · `production-batches` API | **خارج الخمسة** — bigint + تحويل وحدات |
| 9 | `src/lib/purchasing-service.ts` — `movingAverage` | لا (داخلي) | 5 | GRN فقط | **خارج الخمسة** — أساس التكلفة (WAC) |
| 10 | `src/components/production/production-ui.tsx` — `ProdPricing` | نعم | ~25 | `ProductionView` | **خارج الخمسة** |
| 11 | `src/components/shell/SectionPage.tsx` — `labPrice` | — | 3 | قوالب الأقسام | **خارج الخمسة** — «هامش» بمعادلة زيادة |

**حصيلة العدد:** 5 مواضع مسجّلة + 6 مواضع غير مسجّلة = **11 موضعًا** يلمس تكلفة/هامش/سعر. أي «مصدر مركزي» لا يعالج إلا الخمسة سيبقى ناقصًا.

## 2) المعادلات — سطرًا بسطر

| الموضع | التكلفة | «الإجمالي» عنده | الربح/الهامش | السعر من الهامش |
|---|---|---|---|---|
| **1 · utils** | `qty × pricePerUnit` | `Σ` لثمانية بنود **ثابتة**: خامات · تعبئة · عمالة · كهرباء · مياه · نقل · عام · أخرى | — | — |
| **2 · formula-store** | `round(qty × price × 100)/100` | — | — | — |
| **3 · pricing-totals** | `Σ mat.cost` (كل `mat.cost` مُقرَّب سلفًا بـ`r2` في الشاشة) | `r2(matTotal + opTotal)` — **خامات + بنود تشغيل فقط**؛ لا «تعبة/عمالة» كفئات مستقلة (هي فئات داخل بنود التشغيل) | `net = sales − grand` · `netPct = net/sales` · `roe = net/grand` | `costPiece ÷ (1 − 0.25)` — هامش مرجعي ثابت 25% |
| **4 · pricing** | — | — | `marginPct = (price−cost)/price` · `markupPct = (price−cost)/cost` | `cost ÷ (1 − m/100)` + **throw** إن cost≤0 أو m∉[0,100) |
| **5 · costEngine** | `nonNeg(qty) × nonNeg(price)` | `grandTotal(...parts)` — **أي أجزاء يمرّرها المستدعي** | `marginPct(profit, revenue)` · `markupPct(profit, cost)` | `clamp(m,0,100)` ثم `cost ÷ (1 − m/100)`؛ `m≥100 → 0` بلا throw |

### أربعة معانٍ مختلفة لاسم «الإجمالي»
1. `utils` → 8 بنود ثابتة (يمنع إضافة بند جديد بلا تعديل الدالة).
2. `pricing-totals` → خامات + بنود تشغيل (والتعبئة/العمالة فئات داخل بنود التشغيل).
3. `production-service` → **خامات + تعبئة فقط** (العمالة/الكهرباء تُسجَّل لاحقًا على الدفعة كحقول مستقلة).
4. `formula-service` (خادم) → `Σ(quantity × unitCost)` للخامات فقط، محفوظة كـ`totalCost` بـ4 منازل.

**هذا هو أخطر بند في الوحدة:** الاسم واحد والرقم مختلف. أي توحيد يخلط بينها سيغيّر أرقام التقارير. الحل المقترح: أسماء صريحة (`materialsCost` · `packagingCost` · `operatingCost` · `batchTotalCost` · `unitCost`) لا اسم واحد `totalCost`.

## 3) المدخلات والحالات الحدّية (نتائج المشغّل)

| الحالة | utils | formula-store | pricing-totals | pricing.ts | costEngine |
|---|---|---|---|---|---|
| `-3 × 10` | **−30** | **−30** | — | — | **0** (nonNeg) |
| `5 × −2` | **−10** | **−10** | — | — | **0** |
| `0.1 × 0.2` | `0.020000000000000004` | `0.02` | — | — | `0.020000000000000004` |
| `Σ=0` في القسمة | `Infinity` (لا حماية) | — | `pcs = max(1, floor(...))` يمنع | throw | `safeDiv → 0` |
| مبلغ إجمالي سالب (`grandTotal(-5,10)`) | `5` (تمرير) | — | — | — | **`10`** (تصفير) |
| `cost=0, margin=10` | — | — | — | **throw** | `0` |
| `cost=100, margin=100` | — | — | — | **throw** | `0` |
| `cost=100, margin=−10` | — | — | — | **throw** | `100` |
| `cost=100, margin=120` | — | — | — | **throw** | `0` |
| `margin=-10` (math.ts) | — | — | — | — | `100` من costEngine مقابل **`90.91`** من math |

**الخلاصة:** لا يوجد اتفاق على سلوك المدخلات غير الصالحة: تمرير (`utils`/`store`) · تصفير (`costEngine`) · رمي (`pricing.ts`) · حماية موضعية (`pricing-totals`/الشاشات). أي نقل بلا قرار صريح هنا = تغيير صامت في أرقام.

## 4) التقريب — ثلاثة أنظمة

| الموضع | أين يقرّب | الدقة |
|---|---|---|
| `utils` | لا يقرّب إطلاقًا | float كامل |
| `formula-store.costOf` | لكل بند | منزلتان |
| `pricing-totals` | **على كل خطوة** (`r2` بعد كل جمع/قسمة/نسبة) | منزلتان |
| `pricing.ts` | لا يقرّب | float كامل |
| `costEngine` | **لا يقرّب** (تسليم float للمستدعي) | float كامل |
| `ProductPricingSection.math` | `r2` للناتج + `round1` للهامش المعروض | 2 / 1 |
| `FormulaLabView` | `round2` عند كل تحويل وحدة/سطر + `round4r` للنسب | 2 / 4 |
| `production-service` | تحويل لسلسلة عند الحدود: الكمية 4 · سطر التكلفة 6 · الإجمالي 4 | 4/6 |

**فرق القرش المُثبت (مشغّل، القسم B):** بنود `10.005 + 20.005 + 30.005`
- لا تقريب (`utils` · `costEngine.grandTotal`) → **60.015**
- جمع ثم تقريب → **60.02**
- تقريب كل بند ثم جمع → **60.03**

⇒ نفس الطلبية بثلاثة أرقام. هذا يفسّر أي اختلاف قرش بين جدول التسعير وشاشة التركيبة اليوم، ولا يجوز «إصلاحه» بلا قرار تقريب مكتوب.

**حلقة تصحيح القرش في `math.ts` (القسم K/M):** تُدخَل في **11,053 من 1,333,400** حالة مُختبَرة، ولم تُغيّر الناتج في **ولا حالة**. أي أنها كود ميت عمليًا — مرشّحة للحذف **بعد** إثبات نهائي على نطاق الأثمان المستخدمة.

## 5) الوحدات — لا واحدة من الخمسة تعرف الوحدة

- `calculateMaterialCost(qty, price)` · `costOf` · `lineCost` · `unitCostOf` · `operatingShare`: كلها تفترض أن `qty` و`price` **بنفس الوحدة**؛ لا معامل تحويل ولا تحقق.
- التحويل يحدث **قبلها** في ثلاثة أماكن مختلفة: `formula-service`/`production-service` عبر `UnitConversion` (+ الكثافة `density`، وترمي `UnitConversionError`)، و`FormulaLabView` عبر `toBaseFactor` إلى كجم/لتر، و`pricing-totals` عبر `grams / unitGrams`.
- `pricing-totals` يقع في فخ صامت: `unitGrams = 0` ⇒ `unitFactor = 1` (`f = unitGrams > 0 ? unitGrams : 1`) ⇒ الوزن يظهر ×1000 بلا أي تحذير (القسم H: `unitGrams=0 → weightInUnit=1000` بدل قيمة حقيقية).

⇒ المصدر المركزي **يجب أن يبقى عديم الوحدة** (يقبل أرقامًا بنفس الوحدة) ويُترك التحويل لطبقة الوحدات القائمة — وإلا انكسر عقد `UnitConversionError`.

## 6) العملة — لا تلمس الحسابات

- لا واحدة من الخمسة تستقبل عملة أو رمزًا؛ الحساب عديم العملة (سليم).
- العملة طبقة عرض فقط: `formatCurrency` (رمز + منازل من الإعدادات) · `formatMoney` · `formatMoneyLean`.
- المخزون في الخادم: `totalCost` يُحفظ كسلسلة 4 منازل بلا عملة، و`avgCost` 6 منازل — أي أن **دقة التخزين تختلف عن دقة العرض** (وهذا مصدر فرق قرش ثالث).
- لا يوجد تحويل عملات داخل أي حساب (وهو الصحيح)، لكن لا يوجد تحقق من أن كل بنود الطلبية بعملة البرنامج — تسجّل كملاحظة، لا تُعالج في هذه الوحدة.

## 7) تكرار داخلي مكتشف (مهم للنقل)

في `FormulaLabView` **خمسة مقادير تُحسب ولا تُستخدم** (تكرار واحد لكل منها في الملف = تعريفها فقط):

| المقدار | المعادلة | الحالة |
|---|---|---|
| `totalProductionCost` | `calculateTotalProductionCost({...})` | **ميت** — لا يُقرأ |
| `breakEven` | `round2(productUnitCost)` | ميت |
| `breakEven20` | `productUnitCost × 1.2` | ميت (وهي «زيادة على التكلفة» لا تعادل) |
| `breakEven30` | `productUnitCost × 1.3` | ميت |
| `costReturnPct` | `profitOrder / orderCost × 100` | ميت |

⇒ `calculateTotalProductionCost` (من الخمسة) **صفر مستهلك فعلي**: ناتج الاستدعاء الوحيد يُهمَل. أدق وصف لحالته: «تنفيذ حي في ملف ميت الاستخدام».
والمصدر الحقيقي للأرقام على شاشة التركيبة هو `pricing-totals` عبر `ProductPricingSection` (`onMetrics` → `metrics.costPiece/totalCost/net/netPct/roe`).

## 8) المقترح (لا يُنفَّذ قبل موافقتك)

**المكان:** توسيع `src/components/formula/costEngine.ts` أو نقله إلى `src/services/costing/` حسب قرار المرحلة 0 — لا إنشاء محرّك ثانٍ. المهم أن يكون **مصدرًا واحدًا** للثلاثة: التكلفة · الهامش/الزيادة · السعر من الهامش.

**الواجهة المقترحة (صغيرة، بلا شروط):**

```ts
lineCost(qty, price)                         // = nonNeg(qty) * nonNeg(price)
materialsCost(lines) / operatingCost(rows)   // تجميع صريح لكل نوع
batchTotalCost({materials, packaging, operating, other})  // لا اسم عام "totalCost"
unitCost(batchTotal, qty)                    // قسمة آمنة
marginPct(profit, revenue) · markupPct(profit, cost)      // نفس دلالات اليوم
priceFromMargin(unitCost, margin, {round: 'none' | 'cent'})
```

**سياسات مطلوبة منك (لن أختار بدلًا منك):**

| القرار | الخيارات | الأثر |
|---|---|---|
| **السالب/غير الصالح** | (أ) تصفير كما في costEngine · (ب) تمرير كما في utils · (ج) رمي كما في pricing.ts | يغيّر أرقام أي إدخال سالب أو فاسد. الأقرب للسلوك المعروض اليوم = **(أ)** |
| **التقريب** | (أ) بلا تقريب داخلي + تقريب عند الحدود (عرض/تخزين) · (ب) تقريب كل خطوة كما في pricing-totals | (ب) يحفظ أرقام الشاشة حاليًا حرفيًا، لكنه يُثبّت فرق القرش في الحساب |
| **تعريف الإجمالي** | أسماء صريحة (موصى به) · اسم واحد `totalCost` بدلالة واحدة | الاسم الواحد سيكسر تقارير/API تعتمد الدلالة الحالية |
| **السعر من الهامش** | (أ) ناتج خام ثم تقريب عرض · (ب) تقريب قرش كما في `math.ts` | (ب) هو المعروض اليوم؛ متطابق مع `r2` في 450,000 حالة مُختبَرة وبلا أثر من الحلقة الإضافية |
| **موقع المصدر** | توسيع `costEngine` · نقله إلى `src/services/costing/` | لا فرق سلوكي؛ فرق تنظيمي فقط |

## 9) خطة النقل والتحقق (بعد اعتماد السياسات)

1. **بناء جدول ذهبي أولًا:** تسجيل نواتج اليوم (قبل أي تعديل) لـ: شاشة التركيبة (خامات · فاقد · إجمالي · تكلفة قطعة · هامش · سعر مقترح) لـ3 تركيبات، وجدول التسعير بحالات قطع 1/7/100 وسعر صفر/سالب، وخطة إنتاج لـ3 دفعات، وGRN يغيّر `avgCost`.
2. **تعريفات تكافؤ مكتوبة** لكل دالة (مدى المدخلات + تسامح 1e-9 أو قرش واحد حسب القرار).
3. **النقل موضعًا بموضع** بترتيب المخاطرة: `pricing.ts` (ميت) → `formula-store.costOf` → `utils` (بعد إثبات موت `calculateTotalProductionCost`) → `FormulaLabView` (حذف الميت) → `pricing-totals` (الأخير لأنه الحساس بصريًا).
4. **بوابات بعد كل خطوة:** `tsc` · `lint` · `dupes:guard` · `centralization:guard` · `design:guard` · بناء · **392/392** · **167/167** + اختبارات API للتقارير (`/api/reports/summary`, `production-batches`) + الشاشات المذكورة.
5. **الحذف بعد صفر استهلاك:** `pricing.ts` (بعد تحديث سكربتي الاختبار) · `costOf` · أي دالة في `costEngine` بلا مستهلك · حذف المقادير الميتة في `FormulaLabView`. لا facades.

## 10) ما لم يُفحَص في هذا التقرير (تصريح حدود)

- **قاعدة البيانات وmigrations:** لم تُلمس ولم تُقرأ قيمها الفعلية؛ الأرقام أعلاه من السورس لا من بيانات حقيقية.
- **تشغيل الـAPI:** لم أستدعِ `/api/production-batches` أو `/api/reports/summary` بقيم حقيقية؛ خطة التحقق أعلاه تشمله قبل أي نقل.
- **`sales-service` / `inventory-service` (COGS):** خارج نطاق تقرير التكلفة الأولي؛ تحتاج جردًا مشابهًا قبل توحيدها.
- **العملة المتعددة:** لا يوجد تحقق عملة في أي حساب؛ مسجّل كملاحظة لا كخلل مُصلَح.
- **مقارنة بصرية للشاشات:** لم تُجرَ في هذا التقرير (لا تغيير واجهة أصلًا)، وستكون شرطًا بعد النقل.
