# وحدة `unitGrams = 0` — التنفيذ (A + B) · نتيجة

> الفرع `arena/2fbf034e-energy` · الأساس `cad9982` (تقرير التدقيق) · **صفر تغيير في أي حقل مالي**
> الاختبار الآلي: `npm run pricing:unit-weight` ⇒ **136/136** · `npm run pricing:golden` ⇒ **12/12**

## 1) ما نُفِّذ بالضبط

### A — المحرك لا يخمّن (`src/domain/costing/pricing.ts`)

```ts
const unitWeightValid = Number.isFinite(unitGrams) && unitGrams > 0;  // 1 = جرام ⇒ صالحة
const f = unitWeightValid ? unitGrams : 0;
const weightInUnit = unitWeightValid ? grams / f : 0;
// يُعاد أيضًا: unitWeightValid
```

- أي `unitGrams ≤ 0` أو `NaN`/`Infinity` ⇒ `unitWeightValid: false` · `unitFactor: 0` · `weightInUnit: 0`.
- **لا استبدال بـ1** بعد اليوم؛ الحارس القديم كان يجعل الوزن يظهر بالجرام تحت اسم وحدة أخرى.

### B — الكشف عند المصدر (`FormulaLabView` + `src/lib/utils.ts`)

- `isKnownUnit(unit)` جديدة: تفحص سجل الوحدات (symbol/id/name) ثم الخريطة الاحتياطية.
- في المعمل: `productWeightUnitKnown` = وجود الوحدة في `unitsState.symbols` أو `isKnownUnit`.
  - المعروف ⇒ يُمرَّر كما هو. المجهول ⇒ يُمرَّر `UNIT_G` للحساب/العرض **مع تحذير صريح**:
    «الوحدة «X» غير مسجّلة في إعدادات الوحدات — عُرض الوزن بالجرام مؤقتًا. البيانات المحفوظة لم تتغير.»
  - **لا يُعدَّل `productWeightUnit` ولا المسودة** — تبقى الوحدة الأصلية محفوظة ومعلومة.

### الواجهة — رقم صادق بدل رقم مضلل

| الموضع | قبل | بعد |
|---|---|---|
| شارة «وزن الطلبية» | وزن ×1000 بلا تحذير | «— وحدة الوزن غير محددة» + `title` توضيحي |
| صف إجمالي الخامات (تذييل الجدول) | وزن مضلل | «— وحدة الوزن غير محددة» |
| وزن كل مادة في الجدول | رقم مضلل | «—» |
| عرض التسعير (Presentation) وسلايداته | وزن مضلل | «—» في كل المواضع |

### إزالة الحراس المكررة (3 ⇒ 1)

| الموضع | الإجراء |
|---|---|
| `domain/costing/pricing.ts` | الحارس انتقل إلى **إعلان صلاحية** واحد |
| `ProductPricingSection.tsx` (`unitFactor > 0 ? … : 1`) | **حُذف** — ويقرأ `T.unitWeightValid` |
| `ProductPricingSection.presentation.tsx` (نفس الحارس) | **حُذف** — ويقرأ `T.unitWeightValid` |
| prop `unitFactor` في المكوّنين | **أُسقط** — `T.unitFactor` مصدر وحيد (بلا تمرير مزدوج) |

## 2) اختبارات الوحدة (136 تأكيدًا)

| المجموعة | العدد | المحتوى |
|---|---|---|
| صلاحية الوزن | 21 | `unitGrams ∈ {1000, 250, 1, 0, −1, NaN, Infinity}`: `unitWeightValid` · `unitFactor` · `weightInUnit` |
| **الحقول المالية الستة عشر** | 112 | `matTotal · opTotal · grand · costPiece · sales · net · netPct · roe · profitPiece · suggested · be20 · be30 · bePieces · contribution · fixedTotal · variableTotal` — **مطابقة تامة للحالة المرجعية (1000) في كل الحالات السبع** |
| الحراس المكررة | 3 | فحص نصي يثبت عدم وجود `unitGrams > 0 ? … : 1` ولا `unitFactor > 0 ? … : 1` |

**`unitGrams = 1` صالحة** ومُختبرة صراحةً (جرام) — لا تُعامَل كخطأ.

## 3) تحديث المرجع الذهبي (مقصود وموثّق)

- `docs/reports/architecture/phase-1/pricing-golden.json`: أُضيف `unitWeightValid` لكل سيناريو، وحُدِّث **حقلان للعرض فقط** في S4: `unitFactor 1 → 0` · `weightInUnit 100 → 0`.
- **الأرقام المالية في S4 لم تتغير** (52.47 · 26.24 · −32.46 …) — والاختبار `pricing-golden` ما زال **12/12**.
- مسجَّل في الملف تحت `weightPolicy` مع سبب التغيير واعتماد المالك.

## 4) التحقق

| الفحص | النتيجة |
|---|---|
| `tsc --noEmit` | 0 |
| `eslint src` | 0 |
| `next build` | ناجح |
| مقارنة 392 مسارًا (بناء ما قبل الوحدة على 3311 ↔ بناء الوحدة على 3499) | **392/392 متطابق · 0 فرق** |
| مقارنة 233 صفحة HTML (ألوان/أنماط/أصناف) | **233/233 متطابقة** |
| `design:guard` · `centralization` · `dupes` · `css` | ✓ · findings=0 · new=0/grown=0 · 0/0 |
| `pages:guard` | 10 ملاحظات — **خط الأساس، خارج النطاق كما قررت** |
| المعاينات | 3311 بالبناء الجديد (6/6 صفحات 200) · 3000 لم يُلمس (200) |

## 5) ما لم يُلمس (تأكيد)

- **`autoPiecesCount`**: صفر تعديل — سيُفتح كوحدة مستقلة عاجلة كما قررت (`cut-off` صريح).
- `production-service` · `purchasing-service` · BigInt · قاعدة البيانات: صفر.
- `pcs` · `costPiece` · `net` · `bePieces`: صفر تغيير (مثبت آليًا).
- `pages:guard` وخط أساسه: صفر.

## 6) الوحدة التالية

`autoPiecesCount` — تقرير مستقل بنفس المنهج (جرد المستهلكين · مصفوفة الوحدات المتوافقة/المختلفة/المجهولة/الصفرية/السالبة · أثر `pcs` على التكلفة وصافي الربح والتعادل · الحل المقترح) **قبل أي كود**.
