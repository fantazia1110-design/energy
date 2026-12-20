# المرحلة 1 · وحدة الجداول والفلاتر

> الفرع `arena/2fbf034e-energy` · commits: `eb33d60` · `9c4e72f` · `0a78814`
> القاعدة: توحيد **الاستخدامات المتشابهة فقط**، بلا استبدال آلي للجداول الخام، وبلا دمج اختلافات حقيقية في الفرز/الترقيم/البحث/التحديد/التصدير/الصلاحيات.

## 1) الحصيلة

| البند | قبل | بعد | commit |
|---|---|---|---|
| ملف `TablePresets` | نسختان (facade في `components/templates` + المصدر) | **مصدر واحد** `src/design/table/TablePresets.tsx` | `eb33d60` |
| أنواع الـpresets | 9 (5 منها بلا مستهلك) | **4** مستخدمة فعلًا | `eb33d60` |
| نظام الخلايا `cellRenderers` + `columns` | 274 سطرًا، **صفر مستورد** | **حُذف** | `9c4e72f` |
| مسارات كتالوج الجداول | `components/ui/DataTable.tsx` (غير موجود) | `design/primitives/table/DataTable.tsx` | `9c4e72f` |
| صف حقول الفلترة | مكتوب يدويًا في **10 شاشات** | **`FilterRow`** واحد | `0a78814` |

**البوابات لكل خطوة:** `tsc` 0 · `eslint` 0 · `npm run lint` 0 · `design:guard` ✓ · `centralization:guard` findings=0 · `dupes:guard` new=0 · `templates:guard` ✓ · `blocks:guards` ✓ · `next build` 0 · **392/392** · **167/167 · 0 مختلف**.

## 2) المصادر المركزية بعد الوحدة

| المصدر | الملف | المستهلكون |
|---|---|---|
| الجدول التفاعلي | `src/design/primitives/table/DataTable.tsx` (251) | 45 ملفًا في `src/components` (33 تستورده من `primitives/Table` أو مباشرة) |
| واجهة الجداول + خلايا منخفضة المستوى | `src/design/primitives/Table.tsx` (`DataTable`, `Table/THead/TBody/TR/TH/TD`, `RMCode`) | عبر `primitives/Table` |
| أنواع الجداول | `src/design/table/TablePresets.tsx` (108) | `TransactionTable` (2) · `InventoryTable` (1) · `FinancialTable` (5) · `StaticReportTable` (3) |
| إعدادات الجداول (نمط الرأس/الحدود/الارتفاع) | `src/lib/design-tokens.ts` → `applyEffects` (`--ds-table-head-weight`, `--ds-table-border`, `--ds-thead/--ds-table` datasets) | `DesignProvider` وحده — لا كاتب ثانٍ |
| صف الفلاتر | `FilterRow` في `primitives/FilterBar.tsx` | 10 شاشات |
| شريط الفلترة الكامل | `FilterBar` (قياسي + `palette`) | 1 استخدام منتج (منتقي التركيبات في `FormulaLabView` عبر البلوك) + كتلة `filter-bar` |
| الترقيم | `primitives/Pagination` (`TablePagination`, `TABLE_PAGE_SIZE`) | DataTable + الشاشات |

## 3) ما حُذف بدليل

1. **`src/components/templates/TablePresets.tsx`** — 15 سطرًا كلها `export { … } from '@/design/table/TablePresets'`. وُجّه 10 مستوردين إلى المصدر، ثم حُذف الملف (لا facades للاحتياط).
2. **خمسة أنواع presets**: `EditableTable` · `SelectionTable` · `HierarchicalTable` · `ResponsiveTable` · `TableEmpty` — صفر إشارة في المستودع كله (`src` · `scripts` · `e2e` · `docs` · `src/registry/registry.json` · `src/config/component-registry.ts`) وصفر CSS لأصنافها.
3. **`src/design/table/cellRenderers.tsx` (204) + `src/design/table/columns.ts` (70)** — كل `TextCell/CodeCell/MoneyCell/MeasureCell/StatusCell/ActionsCell` ودوال `render*Cell` بلا مستورد، و`columns.ts` مستهلكه الوحيد هو `cellRenderers`. (كانا مسجّلين في `docs/architecture/dead-code-audit.md` كـ«باقٍ» لأن الكتالوج يشير إليهما؛ صحّحنا الكتالوج وحذفناهما.)
4. **مسارات كتالوج ميتة**: `data-table` كان يشير إلى `src/components/ui/DataTable.tsx` **غير الموجود** في `design/registry.ts` + 8 مواضع في `config/component-registry.ts` → صُحّحت. و`text-cell`/`actions-cell` وُجّه مسارهما إلى `design/primitives/Table.tsx` (السطح الفعلي للخلايا).

## 4) الفلاتر — ما نُقل وما لم يُنقل

**نُقل (متطابق حرفيًا):** الصف `<div className="flex flex-wrap items-center gap-4">` الذي كان مكتوبًا داخل `filters={…}` في: `CustomersView` · `DebtsView` · `ExpensesView` · `FormulasView` · `InventoryView` · `InvoicesView` · `ProductionView` · `SalesView` · `SuppliersView` · `RawMaterialsView/view`. الشاشتان الأخيرتان كانتا `justify-center` → `center`. الـDOM والأصناف متطابقة → 392/392 و167/167 بلا فرق.

**لم يُنقل (اختلاف حقيقي، موثّق):**
- `PackagingView`: `pkg-filter-bar` + `pkg-filter-field` تصميم مستقل (حقول بعناوين وحشو مختلف).
- `ExpensesView`: شرائح تصنيفات (`bravo-chip` + `TabsDock`) فوق الجدول — تصنيف بصري لا صف فلاتر.
- أزرار «إعادة تعيين»: كل شاشة لها صنفها ومتغيّراتها اللونية الخاصة (`inv-auto-5`, `sls-auto-1`, تدرّجات) — توحيدها = تغيير بصري.
- ~40 شاشة لا تستخدم `ListPageTemplate` أصلًا وتبني شريط أدواتها بنفسها (`PosView`, `FormulaLabView`, `WarehouseViews` الداخلية…) — كل واحدة تحتاج قرارًا بصريًا منفصلًا.

## 5) فحص الاختلافات قبل أي دمج (البند 4 من التكليف)

| الجانب | الواقع المقيس | القرار |
|---|---|---|
| **الفرز** | `DataTable` لا يملك فرزًا؛ الفرز داخل 12 ملف شاشة (`sortBy` + `sort()` على المصفوفة) | لا يُدمج — لا يوجد تنفيذ مكرر، بل منطق لكل شاشة |
| **الترقيم** | `autoPaginate` افتراضيًا + `policyPageSize` من التحكم المركزي؛ 9 شاشات تُوقفه بـ`autoPaginate={false}` (تُدير صفوفها)، وشاشة واحدة تمرّر `pagination` | لا يُدمج — الاختلاف سلوك مقصود |
| **البحث** | `SectionHeaderBar` يملك الحقل، والتصفية داخل كل شاشة | لا يُدمج — لا تكرار في التنفيذ |
| **التحديد** | `selectedIds` + عمود checkbox داخل الشاشات (6 شاشات)، وليس ميزة في `DataTable` | لا يُضاف إلى `DataTable` في هذه الوحدة (تغيير سلوك) |
| **التصدير/الاستيراد** | `HeaderImportExport` واحد، 4 مستهلكين | سليم، لا تغيير |
| **الصلاحيات** | `use-permissions` في 4 شاشات؛ الحماية الفعلية على الخادم | لا يُلمس |

## 6) أرقام مرجعية

- 53 ملف شاشة في `src/components/sections/views` · 13 منها تمرّ عبر `ListPageTemplate`/`FinancialPageTemplate`/`InventoryPageTemplate`.
- 45 ملفًا يستخدم `DataTable` · 8 استخدامات `variant="plain"` (ترحيل قديم مقصود) · صفر جدول `<table>` خام في المنتج (المتبقي: معاينة في `DesignSystemView` وجدول معاينة في `TableSection`).
- أصناف `transaction-table` / `inventory-table` / `financial-table` **بلا أي CSS** — وسوم تعريف فقط؛ أبقيناها لأن `registry.json` يوثّقها و`DomainTemplates` يولّدها، وحذفها يغيّر HTML بلا فائدة وظيفية.

## 7) الديون المسجّلة (لا تُحذف قبل حلّها)

1. `FilterBar` بالوضع القياسي بلا مستهلك منتج (الاستخدام الوحيد عبر `palette` في منتقي التركيبات) — أساس جاهز لوحدة الحالات/الفلاتر القادمة.
2. ~40 شاشة بشريط فلاتر يدوي غير متجانس — توحيدها يحتاج قرارًا بصريًا لكل عائلة شاشات.
3. `variant="plain"` × 8 — يُنهى بعد اعتماد `card` بصريًا في تلك الشاشات.

## 8) الخطوة التالية

وحدة **الحالات العامة** (Empty/Loading/Error): تبنّي `EmptyState`/`LoadingState`/`ErrorState` المبنية على `Alert` المركزي بدل النصوص اليدوية — مع إبقاء كل اختلاف بصري قائم، ثم حذف النصوص المكرّرة المثبتة.
