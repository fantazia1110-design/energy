# BRAVO ERP — المرحلة 0 (نسخة النظام المركزي): خريطة مصادر التحكم وخطة التوحيد

> **لا تعديلات.** لم يُنقل/يُحذف/يُعدَّل أي ملف مصدري. الملفات المضافة: هذا التقرير فقط.
> مكمّل لـ`PHASE-0-INVENTORY.md` (الجرد الملف-بالملف في `inventory.csv`).
> الفرع `arena/2fbf034e-energy` · HEAD `e69268f` · الخادم 3000 يعمل كما هو.

---

## 0) أهم 5 حقائق لازم تُقال قبل أي خطة

| # | الحقيقة | الدليل |
|---|---|---|
| 1 | **المشروع مركزي أكثر ممّا يبدو**: 294 صفحة تخدمها **34 شاشة فقط** | تحليل سلسلة الاستيراد: `page → sections/pages → view` |
| 2 | **لا يوجد لون خام مكرر**: كل الألوان من `--p-*` في `01-tokens.css` → `P` (1,057 توكنًا مولّدًا) → `CORE_COLORS` → 64 ملف palette | `grep '#hex'` في الـ64 palette = **صفر** |
| 3 | **لا يوجد وصول لقاعدة البيانات من الواجهات** | `grep "from '@/db'" src/components` = **0** |
| 4 | **التكرار الحقيقي في**: الأغلفة (88+12 ملفًا)، الخدمات (تكلفة×5 · دفع×7 · تنسيق عملة×2)، والحالات (74 ملفًا فيها نص فراغ مكتوب يدويًا) | جرد أدناه |
| 5 | **PageRenderer مشروع محدود**: 8 شاشات/33 مسارًا فقط تصلح له؛ 17 شاشة معقّدة يجب أن تبقى مخصّصة | قياس LOC + الميزات |

---

## 1) خريطة جميع مصادر التحكم الحالية

| المجال | المصدر المسؤول الآن | الملفات/الأرقام | الحالة |
|---|---|---|---|
| الألوان الخام | `--p-*` في `src/design/styles/01-tokens.css` | 1,057 توكنًا | ✅ مصدر واحد (مولّد) |
| كائن الألوان في TS | `src/design/system/palette.ts` (مولّد من التوكنات، `palette:gen`) | 1,066 سطرًا | ✅ مولّد + حارس |
| دلالات ألوان الشاشات | `src/design/palette-core.ts` (`CORE_COLORS`, `CORE_COLORS_W`) ثم 64 `src/design/*-palette.ts` | 149 + 1,455 سطرًا | ⚠️ 4 طبقات وسيطة لِلون واحد |
| هوية الأقسام | `--sc` / `--sc-override-*` على `<html>` + `src/config/sections.ts` | 3 ألوان رسمية + 6 نطاقات | ✅ لكن موزّعة على مصدرين |
| الثيمات | `src/design/system/control/themes.ts` + `primitives/ThemeCard.tsx` | 1 ثيم مسجّل (`light_professional`) | ✅ |
| الخطوط | `02-fonts.css` (Tajawal محلي) + `control/fonts.ts` + `FontStudio.tsx` | 10 ملفات woff2 | ✅ |
| المسافات/الأحجام/الحدود/الظلال | `01-tokens.css` (`--sys-s-*`, `--rem-*`, `--ds-shape-*`) | — | ✅ |
| الحركة | 39 توكن `--ds-t-*` + 4 `--ds-duration-*` + `05-motion.css` (2,119 سطرًا، 50 `@keyframes`) + `HoverSection` (تحكم وقت التشغيل) | 20 موضع `prefers-reduced-motion` | ✅ مع تسرّب داخلي |
| ألوان الحالات الدلالية | `--sys-success/-danger/-warning/-info` في `01-tokens.css` | — | ✅ |
| المكونات | `src/design/primitives/**` | 62 ملفًا · 8,339 سطرًا | ✅ |
| القوالب | `src/components/templates/*` (6) + `src/config/page-recipes.ts` | 6 وصفات | ✅ |
| إعدادات المحرّكات | `design/system/control/{specs,policy,runtime-defaults}.ts` | 10 محرّكات · 52 إعدادًا | ✅ |
| التنقّل | `src/config/navigation.ts` + `sections.ts` | 17 قسمًا | ✅ |
| سجل المكوّنات | `src/config/component-registry.ts` (مولّد من `scripts/gen_registry.py`) + `design/registry.ts` | 614 سطرًا | ⚠️ نسختان بنفس الاسم |
| البيانات | `src/db/{index,schema}.ts` | 1,336 سطرًا للسكيما | ✅ |
| منطق الأعمال | 10 `src/lib/*-service.ts` | 6,139 سطرًا | ✅ (مع تكرارات أدناه) |
| الصلاحيات | `lib/auth.ts` + `lib/session.ts` + `lib/permissions.ts` + `lib/rbac.ts` (غير مستخدم) + `proxy.ts` | 4 ملفات + بروكسي | ⚠️ 4 مصادر بلا سياسة موحّدة |
| API | 96 `route.ts` + `lib/section-api.ts` | 86 منها تلمس `@/db` مباشرة | ⚠️ منطق أعمال داخل بعض المعالجات |
| التصدير الثابت | `next.config.ts` (`STATIC_EXPORT=true`) + `lib/demo-static-params.ts` (86 مستوردًا) | — | ✅ مقيّد: لا يُنقل |

---

## 2) عدد الأنظمة التي لها أكثر من تنفيذ (14)

| # | النظام | عدد التنفيذات | الشكل |
|---|---|---|---|
| 1 | التنبيه (Alert) | **2** | `design/system/Alert.tsx` ↔ `primitives/feedback/Feedback.tsx:Alert` |
| 2 | التبويبات | **2** | `PageTabs` ↔ `FormTabs` |
| 3 | الجداول | **2 + bypass** | `primitives/table/DataTable` ↔ `<table>` خام في 5 ملفات |
| 4 | الحالات (فراغ/تحميل/خطأ) | **2 + inline** | `primitives/feedback/*` ↔ نصوص داخل 74 ملفًا (فراغ) و24 («جاري التحميل») |
| 5 | النوافذ (Modal/Dialog) | **2 + inline** | `primitives/overlay/{Dialogs,EntityDetailsModal}` ↔ 10 ملفات بـ`createPortal` |
| 6 | القوائم (Select) | **2 + bypass** | `field/Select` ↔ 12 `<select>` خام في 8 ملفات |
| 7 | الفلاتر | **1 + inline** | `FilterBar` مستخدم في 3 ملفات ↔ 53 موضع فلترة مكتوب يدويًا |
| 8 | الطبقات اللونية | **4 طبقات** | tokens → P → CORE_COLORS → 64 palette |
| 9 | الحركة | **2** | التوكنات المركزية ↔ 150 موضع `transition` مكتوب يدويًا في المكوّنات |
| 10 | حساب التكلفة | **5** | `utils.ts`×2 · `formula-store.ts` · `pricing-totals.ts` · `pricing.ts` (ميت) |
| 11 | وسائل الدفع | **7 ملفات** | واجهات + API |
| 12 | الصلاحيات | **4 مصادر** | auth · session · permissions · rbac(غير مربوط) + فحص في proxy |
| 13 | أغلفة الصفحات | **3 طبقات** | `app/page.tsx` → `sections/*/pages` → `components/**/view` |
| 14 | الهجرات | **2 مجلدين** | `scripts/migrations` (26) ↔ `desktop-resources/db/migrations` (20) |

---

## 3) المكوّنات التي لها أكثر من تنفيذ (بالملفات)

### (أ) تكرار كامل (نفس الاسم في ملفين)
| الاسم | الملف الأول | الملف الثاني | الأثر |
|---|---|---|---|
| `Alert` | `design/system/Alert.tsx` | `design/primitives/feedback/Feedback.tsx` | شكلان لنفس الرسالة |
| `COMPONENT_REGISTRY` | `src/config/component-registry.ts` | `src/design/registry.ts` | مصدران للسجل |
| `TablePresets` (ملف كامل) | `components/templates/TablePresets.tsx` (457) | `design/table/TablePresets.tsx` | نسختان |
| `hexToRgb` | `formula/CostTable.tsx` | + `IngredientTemplate.tsx` + `FormulaFormView/model.ts` + `FormulaLabView.parts.tsx` | **×4** |
| `priceFromMargin` · `marginPct` · `markupPct` | `formula/costEngine.ts` | `lib/pricing.ts` (ميت) | منطق سعر مزدوج |
| `formatMoney` | `components/sections/money.ts` | `lib/display-format.ts` | تنسيق مزدوج |
| `formatCurrency` | `lib/display-format.ts` | `lib/number-format.ts` | تنسيق مزدوج |
| `formatFactor` | `lib/currencies.ts` | `lib/measurement-units.ts` | تحويل وحدات |
| `DEFAULT_UNITS` | `lib/measurement-units.ts` | `lib/units.ts` | تعريفان للوحدات |
| `createFormula`/`updateFormula` | `lib/formula-service.ts` | `lib/formula-store.ts` | ⚠️ طبقتان مقصودتان (سيرفر/عميل) — تُراجَع ولا تُدمجان تلقائيًا |

### (ب) تنفيذ مزدوج داخل نفس الملف (واجهتان لشيء واحد)
| الملف | الواجهات | ملاحظة |
|---|---|---|
| `primitives/Badge.tsx` | `Badge` + `RMStatusPill` + `StatusBadge` (13 تصديرًا) | 3 طرق لرسم حالة |
| `primitives/Button.tsx` | `Button` + `ActionButton` + `HeaderActionButton` + `ButtonLink` | تنفيذ واحد ✅ (أغلفة) |
| `primitives/feedback/Feedback.tsx` | `InlineAlert` + `Alert` + `ErrorState` + `LoadingState` + `PermissionState` | تداخل مع `system/Alert` |

### (ج) bypass للمكوّن المركزي (استخدام خام في الشاشات)
- `<table>` خام: 5 ملفات · `<select>` خام: 12 موضعًا في 8 ملفات · `createPortal`: 10 ملفات · نصوص فراغ يدوية: 74 ملفًا · `transition` يدوي: 150 موضعًا · `fetch()` مباشر من مكوّنات: **64 ملفًا** (بدل عميل API واحد).

---

## 4) ملفات الإعدادات والألوان والتأثيرات (جرد كامل)

| الفئة | الملفات | العدد |
|---|---|---|
| ألوان الشاشات | `src/design/*-palette.ts` | **64** |
| نواة الألوان | `design/system/palette.ts` (مولّد) · `palette-core.ts` | 2 |
| توكنات CSS | `design/styles/01-tokens.css` · `02-fonts.css` · `05-motion.css` | 3 |
| طبقات CSS المولّدة | `design/styles/01..14-*.css` (من `css-system.manifest.json`) | **14** (40,186 سطرًا) |
| إعدادات النظام | `src/config/{sections,navigation,page-recipes,templates,component-registry,demoTables,category-filter,formula-card-designs,section-stats}` | **9** |
| محرّكات التحكم | `design/system/control/{specs,policy,runtime-defaults,themes,sections,fonts,types}.ts` | 7 |
| تحكم وقت التشغيل | `lib/{control-policy-server,control-sync,style-controls,visual-control,design-tokens,currency-style,notification-style}.ts` | 7 |
| حركة/مؤثرات | `05-motion.css` + `motion-tokens-exceptions.json` + `HoverSection.tsx` + `specs.ts(engine=animation)` | 4 |
| الحرّاس (خطوط أساس) | `scripts/{centralization,template-guard,central-button,design-lint,color-source-budget,color-resolve}*.json` | 6 |

> **الاكتشاف المهم**: الـ64 palette **لا تحتوي لونًا خامًا واحدًا** (كلها aliases على `CORE_COLORS`). المشكلة إذن **عدد طبقات الوساطة** لا تعارض القيم.

---

## 5) الصفحات التي يمكن أن تستخدم PageRenderer

**المرشّحون (8 شاشات تخدم 33 مسارًا)** — كلها قائمة/تقرير: رأس + إحصاءات + `DataTable` + فلتر، بلا نوافذ/canvas/DnD:

| الشاشة | المسارات | LOC |
|---|---|---|
| `AccountsTreeView` | 8 | 250 |
| `AgingView` | 4 | 172 |
| `LedgerView` | 4 | 144 |
| `TrialBalanceView` | 4 | 127 |
| `BalanceSheetView` | 4 | 109 |
| `IncomeStatementView` | 4 | 109 |
| `JournalView` | 4 | 201 (فيه Modal قيد يدوي) |
| `EmptyState` (مسار واحد) | 1 | 50 |

**توسّع ممكن لاحقًا** (لو رُبطت بـ`page-recipes`): صفحات القوائم البسيطة داخل `ProductsView/InventoryView/ExpensesView` (≈24 مسارًا) — تُنقل تدريجيًا بعد إثبات النمط، لا دفعة واحدة.

---

## 6) الصفحات التي يجب أن تظل مخصّصة (17 شاشة)

| الشاشة | المسارات | LOC | لماذا |
|---|---|---|---|
| `PosView` | 4 | 1,853 | سلة/باركود/ورديات/طباعة — سلوك لحظي |
| `PurchasesView` | 20 | 1,732 | 4 تبويبات + استلام + فواتير شراء |
| `SuppliersView` | 11 | 1,063 | canvas + ملاحة تفاصيل |
| `SectionPage` (لوحة القسم) | 4 | 924 | لوحة تحكم بتركيب خاص |
| `PackagingView` | 8 | 906 | DnD |
| `SettingsView` | 4 | 852 | DnD + محرّر إعدادات |
| `ProductionView` | 8 | 703 | دفعات إنتاج |
| `FormulasView` | 16 | 665 | تركيبات + تعديل |
| `CustomersView`/`InvoicesView`/`SalesView`/`DebtsView`/`ExpensesView`/`InventoryView`/`ProductsView` | 4–8 لكلٍّ | 475–644 | نوافذ + منطق اختيار متعدد |
| `FormulaLabView` (1,901) · `ProductPricingSection` (1,545) · `CostEntryTables` (1,264) | 8+ | — | استوديوهات تركيب/تسعير |
| `ControlCenter` (محرك التحكم) · `DesignSystemView` | 2 | — | أدوات نظام |

---

## 7) الخدمات التي يجب توحيدها

| المنطق | المواضع الحالية | المصدر المقترح | ملاحظة |
|---|---|---|---|
| التكلفة والهامش | `lib/utils.ts` (2 دالة) · `formula-store.ts` · `formula/costEngine.ts` · `pricing-totals.ts` · `pricing.ts` (ميت) | `services/costing/` | **أخطر بند** — لا تغيير في النتائج، فقط توحيد التنفيذ |
| وسائل الدفع | 7 ملفات (`InvoiceFormView`, `CustomerPaymentView`, `ExpensesView`, `DebtsCollectView`, API…) | `services/payments/methods.ts` | مصدر واحد للقائمة والتسمية والخريطة المحاسبية |
| التنسيق (عملة/رقم) | `display-format` · `number-format` · `sections/money.ts` · `currencies.formatFactor` | `shared/formatters/` | 3 مداخل لتنسيق واحد |
| الوحدات والتحويل | `measurement-units.ts` · `units.ts` · `units-server.ts` · `formatFactor`×2 | `services/units/` | 4 ملفات |
| حالات الفواتير/القيود | داخل `JournalView` · `PurchasesView` · `RawMaterialDetailsView` | `modules/shared/statuses.ts` | tone+label في مكان واحد |
| خصم المخزون | `warehouse-service` · `inventory-service` · `api/inventory/movements` | `services/inventory/movements.ts` | مراجعة فقط (لا تغيير سلوك) |
| الصلاحيات | `auth` · `session` · `permissions` · `rbac`(غير مربوط) | `services/permissions/` | تفعيل تدريجي على 96 مسارًا |
| التقارير | `reports/summary` (250 سطرًا) · `lib/*-report*` | `services/reporting/` | — |
| الضريبة | `taxRate` في ملف واحد ✅ | — | سليم |

**ملاحظة**: `createFormula/updateFormula` موجودان في `formula-service` (سيرفر) و`formula-store` (عميل) — **طبقتان مقصودتان**، لا تُدمجان؛ يُوحَّد فقط التوقيع/الأنواع.

---

## 8) الملفات التي يمكن دمجها (مع الطريقة والأثر)

| المجموعة | الآن | بعد | الإنقاص | الطريقة |
|---|---|---|---|---|
| `src/sections/*/pages` + `components.ts` | 88 (68 صفحة + 20 ميتا) | 20 (ملف وحدة لكل نطاق) | **−68** | codemod على 203 استيراد + facades · حذف الـ20 ميتا داخل نفس النقلة |
| `src/app/**/view.tsx` | 12 | 0 | **−12** | دمج داخل `page.tsx` |
| `design/*-palette.ts` | 64 | 14–16 عائلة | **−48…−50** | `design/palette/screens/*` + facades |
| `TablePresets` | 2 | 1 | **−1** | facade |
| `pricing.ts` → `pricing-totals.ts` | 2 | 1 | **−1** | دمج |
| `units.ts` + `measurement-units.ts` | 2 | 1 | **−1** | دمج |
| `display-format.ts` + `number-format.ts` | 2 | 1 | **−1** | دمج (`formatCurrency` مكرر) |
| `Alert` (system vs primitives) | 2 | 1 | **−1** | facade |
| `COMPONENT_REGISTRY` | 2 | 1 | **−1** | توليد واحد |
| **الإجمالي** | | | **≈ −136 ملفًا** | |

---

## 9) الملفات التي يجب الاحتفاظ بها كما هي

| المجموعة | العدد | السبب |
|---|---|---|
| `src/app/**/page.tsx` + `layout.tsx` + `loading.tsx` | 294 + 5 | مداخل Next.js إلزامية |
| نسخ صفحات الجذر (20 مجلدًا) | 64 | **لازمة لـ`STATIC_EXPORT=true`** (تصدير Electron/الديمو) — لا تُحذف |
| `src/app/api/**/route.ts` | 96 | عقود API لا تتغيّر |
| `electron/*.cjs` | 5 | مسارات الحزم |
| `desktop-resources/db/**` | 23 | سكيما/هجرات/بذور — **لا تُلمس** |
| `public/**` | 85 | أصول + `qa/audit-engine.js` |
| `e2e/**` | 14 | اختبارات Playwright |
| `lib/demo-static-params.ts` · `proxy.ts` · `next.config.ts` | 3 | حساسة للتصدير الثابت والتوجيه |
| `design/primitives/**` | 62 | النظام المركزي القائم |
| `reports/**` · `docs/**` | 100 | أدلة واختبارات موثّقة |

---

## 10) الهيكل المركزي النهائي المقترح (مُعدَّل على الواقع)

```
src/
├─ app/                    ← مداخل Next فقط (كما هي)
├─ system/                 ← مصادر التحكم
│  ├─ tokens/              ← 01-tokens + 02-fonts + 05-motion (الطبقات المصدر)
│  ├─ palette/             ← P (مولّد) · core · screens/ (14 عائلة)
│  ├─ themes/              ← control/themes + ThemeCard
│  ├─ config/              ← sections · navigation · page-recipes · templates · registry
│  ├─ effects/             ← motion tokens + hover/scroll/fx studios
│  └─ control/             ← محرّك التحكم (specs · policy · runtime)
├─ design/                 ← تبقى باسمها (ليست نقلة شكلية): primitives · blocks · table · form · styles
├─ modules/                ← 17 نطاق أعمال: customers · suppliers · inventory · purchases · sales ·
│  ├─ <domain>/ui/            pos · production · formulas · packaging · products · expenses · debts ·
│  ├─ <domain>/service.ts     accounting · reports · academy · books · settings
│  ├─ <domain>/types.ts
│  └─ <domain>/index.ts    ← الواجهة العامة (تحل محل sections/*/pages)
├─ services/               ← costing · payments · units · permissions · reporting · inventory
├─ shared/                 ← hooks · formatters · validators · templates · shell
├─ data/                   ← db/index · schema (كما هما) — الهجرات تبقى في desktop-resources
└─ desktop/                ← جسر Electron (electron/*.cjs يبقى مكانه)
```

**قرار مُبرَّر**: **لا أعيد تسمية `src/design` إلى `src/system/components`** — 400+ استيراد و6 خطوط أساس للحرّاس مقابل صفر مكسب وظيفي. الجديد: `src/system/{palette,effects,control}` تستوعب ما هو مبعثر اليوم، و`design/` يبقى واجهة المكوّنات المشتركة.

---

## 11) تقدير عدد الملفات بعد إعادة التنظيم

| المنطقة | الآن | بعد | الفرق |
|---|---|---|---|
| `src/app` | 412 | 400 | −12 (`view.tsx`) |
| `src/sections` | 88 | 20 | −68 (يشمل حذف 20 ملف ميتا) |
| `src/components` | 159 | 158 | −1 (`TablePresets`) |
| `src/lib` | 94 | 90 | −4 (دمج) |
| `src/design` | 199 | 150 | −49 (64→14 palette + Alert) |
| `src/config` + `db` + `registry` | 12 | 12 | 0 |
| `scripts` | 184 | 184 | 0 (تنظيم داخلي فقط) |
| `public` · `docs` · `e2e` · `electron` · `desktop-resources` | 127 | 127 | 0 |
| **إجمالي المتعقَّب** | **1,398** | **≈ 1,262** | **−136 (−10%)** |
| ملفات كود في `src` | 960 | ≈ 824 | −136 |

**الربح الأهم ليس الرقم**: مصدر واحد للحسابات/الدفع/التنسيق، طبقة أغلفة واحدة بدل ثلاث، و`imported_by` واضح لكل ملف.

---

## 12) المخاطر والاختبارات المطلوبة

| المخاطرة | الاحتمال | التخفيف | الاختبار |
|---|---|---|---|
| كسر استيرادات عند نقل `sections` | متوسط | facades + codemod + `tsc` أولًا | `tsc` · `build` · `qa:routes` (294 مسارًا) |
| تغيّر بصري غير مقصود (palettes/Alert) | متوسط | نقل بلا تغيير قيم + لقطات قبل/بعد لكل قسم | 390/834/1440 + مقارنة صور |
| كسر التصدير الثابت | متوسط | عدم لمس نسخ الجذر + بناء `STATIC_EXPORT=true` | بناء تصدير كامل + فحص صفحات نموذجية |
| كسر حرّاس/خطوط أساس | **مرتفع** | تحديث الخطوط مع كل نقلة في نفس الـcommit | `design:lint` · `dupes:guard` · `colors:check` · `template:check` |
| تغيّر نتائج الحسابات | منخفض | توحيد تنفيذ بلا تغيير معادلات + اختبارات تكلفة قبل/بعد | `test:domain` (34) + مقارنة مخرجات CostEngine |
| فشل الإنتاج/Electron | متوسط | عدم لمس `electron/**` و`desktop-resources/**` | بناء Electron + فتح القاعدة |
| تعارض مع أدوات التشغيل | مرتفع | **لا إيقاف/إعادة تشغيل 3000**؛ البناء في `.next` فقط عند الحاجة | فحص PID/cwd قبل أي أمر |

**بوابات إلزامية بعد كل مرحلة**: `tsc` · `npm run lint` (يشمل الحرّاس) · `colors:check` · `palette:check` · `palette:usage:check` · `css:check` · `css:system:check` · `motion:tokens:check` · `design:lint` · `dupes:guard` · `verify` (29) · `test:domain` (34) · `next build` · + لقطات 390/834/1440 + `qa:routes`.

---

## قرارات مطلوبة قبل البدء (نفس نقاط التقرير السابق + جديدة)

1. **`src/sections`**: تُحذف بعد codemod (88 → 20)؟
2. **`design/*-palette.ts`**: 14–16 عائلة تحت `design/palette/screens/`؟
3. **`src/design` تبقى باسمها** (رفض إعادة التسمية إلى `system/`) — موافق؟
4. **PageRenderer**: نبدأ بالـ8 شاشات الـ33 مسارًا فقط؟ (لا تعميم)
5. **الصلاحيات**: نبدأ بمصفوفة 96 مسارًا (تقرير فقط) ثم تفعيل مسار واحد للتجربة (مثل `/api/accounting/*`)؟
6. **`scripts/` → `tools/`**: نُنظّم داخليًا مع إبقاء أسماء npm كما هي؟
7. **`lib/rbac.ts`**: يُحذف أم يُربط فعليًا؟
8. **`css-system.manifest.json`**: نصحّح مصادره (71 مصدرًا غير موجود) أم نعتبر الطبقات الـ14 هي المصدر ونلغي خطوة التوليد؟

**لن أنفّذ أي نقل قبل موافقتك على (1)–(8).**
