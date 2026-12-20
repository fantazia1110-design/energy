# المرحلة 5-B · نقل `pricing-totals` إلى المصدر المركزي — ورفض السالب وتوحيد التقريب

> الفرع `arena/2fbf034e-energy` · الأساس `5b48731` · بعد إصلاح التوجيه `215fc16`
> كل الأرقام الذهبية **لم تتغير** — إثبات آلي في `npm run pricing:golden` (12 تأكيدًا).

## 1) النقل

| قبل | بعد |
|---|---|
| `src/lib/pricing-totals.ts` — `computePricingTotals` + `usePricingTotals` (184 سطرًا في طبقة `lib`) | `src/domain/costing/pricing.ts` — الحساب النقي فقط · والـhook صار `useMemo` واحدًا داخل `ProductPricingSection` |
| `r2 = Math.round(n*100)/100` محلي | `roundMoney` من `src/domain/costing/rounding` (**نفس التنفيذ حرفيًا**) |
| مستهلكان: `ProductPricingSection.tsx` · `ProductPricingSection.presentation.tsx` | كلاهما يستورد من الدومين · **الملف القديم محذوف** بلا Facade ولا alias |

**ترتيب التقريب لم يتغير** — نفس تسلسل `roundMoney` بعد كل جمع/قسمة/نسبة، ونفس الحدود (`pcs = max(1, floor(parse||1))` · `sell = max(0, parse||0)` · `unitFactor = unitGrams>0?unitGrams:1`).

## 2) الجدول الذهبي — قبل/بعد

| # | pcs | matTotal | opTotal | grand | costPiece | sales | net | netPct | roe | suggested | bePieces |
|---|---|---|---|---|---|---|---|---|---|---|---|
| S1 | 400 | 2,482 | 595.5 | **3,077.5** | 7.69 | 2,900 | −177.5 | −6.12 | −5.77 | 10.25 | 0 |
| S2 | 200 | 7,260 | 1,213 | **8,473** | 42.37 | 9,000 | 527 | 5.86 | 6.22 | 56.49 | 107 |
| S3 | 1 | 0 | 0 | **0** | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| S4 | 2 | 0.44 | 52.03 | **52.47** | 26.24 | 20.01 | −32.46 | −162.22 | −61.86 | 34.99 | 0 |
| S5a/b/c | 1 | 100 | 0 | **100** | 100 | 150 | 50 | 33.33 | 50 | 133.33 | 0 |
| S6 | 4 | 100 | 0 | **100** | 25 | 0 | −100 | 0 | −100 | 33.33 | 0 |

**مطابقة 100% مع `docs/reports/architecture/phase-1/pricing-golden.json`** — 8 سيناريوهات × كل حقل.

**إثبات عدم الخلط (يُختبر آليًا):** `grand = matTotal + opTotal` · `materialsTotal ≠ materialsAndPackagingTotal` · `materialsAndPackagingTotal ≠ materialsAndOperatingTotal` · التعبئة داخل `opTotal`. لم يُنشأ أي اسم إجمالي جديد.

### سلوكيات ثبتت كما هي (لم تُصلح هنا — قرارات مستقلة لاحقًا)
`pieces` الفارغة/السالبة/غير الرقمية ⇒ 1 · السعر السالب ⇒ 0 مع `awaitingPrice` · `unitGrams=0` ⇒ `unitFactor=1` · `be20/be30` زيادة على التكلفة · `suggested` بهامش 25%.

## 3) رفض القيم السالبة (بند 3 في الخطة)

| قبل | بعد |
|---|---|
| إدخال `-5` في بند تشغيل ⇒ يُصفَّر بصمت داخل `operatingShare` | `onField` يرفض الإدخال ويعرض **رسالة تحقق**: «قيمة مرفوضة — المبلغ لا يمكن أن يكون سالبًا، اكتب صفرًا أو قيمة موجبة» |

- الرفض في طبقة الإدخال (`CostEntryTables/view.tsx`) — لا يُخزَّن السالب أصلًا.
- `nonNeg` بقيت **حارسًا داخليًا** للبيانات المحفوظة قديمًا (تُصفّر عند القراءة)، وليس مسار إدخال. التوثيق في `totals.ts` حُدِّث ليطابق الواقع.
- الصفر يمرّ (بند صفري لا يدخل الإجمالي).

## 4) توحيد التقريب والعرض

| التكرار | الإجراء |
|---|---|
| `round2` محلية في `FormulaLabView.parts` · `FormulaDetailView` · `FormulaFormView/model` · `MaterialPickerModal` (4 نسخ متطابقة) | حُذفت ⇒ `src/lib/round.ts` واحد فوق `roundTo` الدومين |
| `round4`/`round4r` محليتان (نسختان) | حُذفت ⇒ `round4` واحدة |
| `marginPct` محلية في `FormulaLabView` | صارت `roundMoney(marginPct(profit, sales))` من `src/domain/costing/margins` — **صفر تغيير في الأرقام** لأن الدومين لا يقرّب والمستهلك يقرّب بنفس `round2` |

**قاعدة الطبقتين (موثّقة في `src/lib/round.ts`):** الدومين يرمي على NaN/Infinity (عقد حسابي)، و`lib/round` للعرض يعيد القيمة كما هي بدل الرمي — نفس سلوك النسخ القديمة حرفيًا. لا تنفيذ ثانٍ للرياضيات.

## 5) التحقق

| الفحص | النتيجة |
|---|---|
| `npm run test:domain` | 24/24 + **pricing-golden 12/12** |
| `tsc --noEmit` | 0 |
| `eslint src` | 0 |
| `next build` | ناجح |
| 392 مسارًا (بناء ما قبل 5-B على 3311 ↔ 3499) | 326 متطابق · 66 فرقًا **كلها 404→200** · **0 غير متوقع** |
| 167 صفحة HTML (ألوان/أنماط/أصناف) | **167/167** |
| بصمة HTML لصفحات التركيبات والعملاء (بعد تطبيع أسماء الحِزم و`buildId`) | **متطابقة** |
| `design:guard` | 912 ملف ✓ |
| `centralization:guard` | findings=0 |
| `dupes:guard` | new=0 · grown=0 · **removed=2** · shrunk=1 |
| `css:guard` | 0 مكسور · 0 تعارض |
| `pages:guard` | 10 ملاحظات = نفس خط الأساس (دين مستقل) |

> أسماء حِزم JS تغيّرت (محتوى الوحدات تغيّر) — وهذا هو الفرق الوحيد في HTML، وقد تحققنا أن البنية والألوان والأنماط متطابقة.

## 6) ما تبقّى من الخطة

| # | البند | الحالة |
|---|---|---|
| 1 | التوجيه و404 | ✅ `215fc16` |
| 2 | نظام التكلفة (5-B) | ✅ هذا التقرير |
| 3 | رفض السالب برسالة تحقق | ✅ هذا التقرير |
| 4 | `marginPct` · `round2` · `round4r` وحذف الميت | ✅ هذا التقرير |
| 5 | فحص `production-service` / `purchasing-service` / BigInt **بلا تعديل** | التالي |
| 6 | مراجعة الشاشات بعد فتحها | التالي |
| 7 | CSS/توكنات/imports/aliases/guards | التالي |
| 8 | التحقق النهائي الشامل | التالي |
