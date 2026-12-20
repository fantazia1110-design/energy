# المرحلة 1 · وحدة المكونات (Alert · Badge · Tabs · Modal · Select)

> الفرع `arena/2fbf034e-energy` · وحدات منفصلة، كل واحدة ببواباتها.
> القاعدة الحاكمة: نقل الاستخدامات ← إثبات التكافؤ ← حذف التعريف المكرّر/الميت ← تحديث المانيفست ← إعادة الفحص.
> معيار النجاح ليس عدد الملفات، بل **عدد أماكن تعريف النظام**: كل تغيير في التنبيه/الشارة/التبويب/الطبقة/القائمة يصير من مكان واحد.

## 1) الحصيلة في سطر

| المكوّن | كانت التعريفات | صارت | الـcommit |
|---|---|---|---|
| Alert | 2 تنفيذ (`InlineAlert` داخل `feedback/Feedback` + `system/Alert`) و3 أسماء لشيء واحد | **1** تنفيذ (`system/Alert`) واسم واحد | `8f081b1` |
| Badge | عائلة واحدة + تصديران ميّتان (`getStatusBadge`, `TONES`) | **1** عائلة، صفر تصدير ميت | `cc736f4` · `2c241fe` |
| Tabs | بنية `.form-tabs` مكتوبة مرتين + نظام CSS موازٍ ميت (`.cc-tab*`) | **1** نواة (`TabBar`) + نظام CSS واحد | `a769f0c` |
| Modal | قفل تمرير الصفحة مكتوب مرتين | **1** هوك (`useBodyScrollLock`) | `84cf49c` |
| Select | 7 قوائم `<select className="input">` يدوية + فرع `native` بلا مستهلك | **1** مسار (`Select native`) | `30f265e` |

كل خطوة مرّت على نفس البوابات قبل الـcommit: `tsc` 0 · `eslint` 0 · `npm run lint` 0 · `design:guard` (911 ملف) · `next build` (`NEXT_DIST_DIR=.next-verify`) 0 · `route-compare` **392/392** · `color-html-compare` **167/167 · 0 مختلف**.

## 2) Alert

**ما نُفّذ**
- `src/design/primitives/feedback/Feedback.tsx`: حُذف `InlineAlert` + نوع `AlertVariant` + إعلان `const Alert = InlineAlert`. الدليل: صفر مستهلك خارجي — الملف الوحيد الذي يستورد من `@/design/primitives/Feedback` هو `design/table/TablePresets.tsx` ويأخذ `EmptyState` فقط.
- `ErrorState` / `PermissionState` / `ConnectionState` أُعيد بناؤها فوق `Alert` المركزي (نغمات danger/warning) بدل نسخة تنبيه ثانية، مع حذف `role="alert"` المكرّر على الغلاف (المركزي يضبطه بشروطه).
- `src/design/primitives/Feedback.tsx` صار يعيد تصدير `Alert` و`AlertTone` من `@/design/system/Alert` بدل تمرير نسخة محلية.
- `src/registry/registry.json`: حُذف `InlineAlert` من الاسم وقائمة الصادرات (كان مانيفست قديمًا) — commit منفصل `3ba6064`.

**ما بقي مقصودًا**
- `ProdAlert` (5 قواعد `.prod-alert` · 6 مستخدمين في `ProductionDetailView`/`ProductionFormView`) — تنبيه إنتاجي بتصميم وتفاعل مستقلين (`prod-alert-actions`).
- `<div className="alert alert-warning">` × 3 في `PricingDraftsView` — هذا هو **الموضع الوحيد** الباقي لبنية `.alert` اليدوية في المنتج كله؛ مرشّح مباشر لوحدة «الحالات العامة».
- تنبيهات بنمط خاص بها (`.del-warn-alert` · `.lab-stock-alert*` · `.hw-banner` · `.po-saved-banner`) — تصاميم مختلفة، لا تُدمج قبل فحص بصري.

**ملاحظة جوهرية للسجل:** المكوّنات الأربعة للحالات (`ErrorState`, `LoadingState`, `PermissionState`, `ConnectionState`) **صفر مستهلك في المنتج اليوم**، وكذلك `Spinner` و`Progress`. أُبقيت لأنها أساس الوحدة 4 (Empty/Loading/Error)، ومصدرها الآن واحد. ليست دينًا مخفيًا: مسجّلة هنا كبنية جاهزة غير مُتبنّاة بعد.

## 3) Badge

- **حُذف** `export function getStatusBadge` (كان سطر 220). المبرر: صفر استيراد؛ كل الإشارات التسع في `Debts*View`/`InvoicesView`/`DebtsCollect*` هي **تعريفات محلية** `const getStatusBadge = …` داخل نفس الملف.
- **حُذف** `export { TONES }` من `Badge.tsx` وسحبه من `src/design/system/index.ts`. المبرر: لا مستورد له في أي ملف؛ الاستخدام الوحيد داخلي (`TONES[tone]`).
- **أُبقي** `VcTag` (صفر مستهلك داخلي) بقرار موثّق: هو الواجهة البرمجية لخاصية `data-vc-id` التي يستخدمها محرّك التحكم الفردي فعليًا — `src/lib/visual-control.ts:448-460` يولّد قواعد `[data-vc-id="…"]`، و`src/design/styles/04-app-overrides.css:46,62,175` تعتمد على نفس السمة، و`src/registry/registry.json` يوثّقه، وحرّاس `scripts/visual-control-verify.mjs:74` يفحصان وجوده. حذفه = كسر ميزة + كسر حارس.
- العائلة نفسها لم تُقسّم: 53 ملفًا تستورد `@/design/primitives/Badge`، والمستهلكون الأساسيون `StatusBadge` (42 ملفًا) · `RMStatusPill` (19) · `CurrencyBadge` (21) · `UnitBadge` (13) · الاسم `Badge` (55).
- `unitCategoryVisual` / `UNIT_VISUAL_META` / `resolveUnitVisualCategory` مُصدَّرة من `Badge` ومستهلكها الوحيد `UnitBadge.tsx` — جسر داخلي مقصود (وحدة واحدة للشارات، ملفات تنفيذ منفصلة).

## 4) Tabs

- **مصدر واحد للبنية:** `src/design/primitives/TabBar.tsx` (75 سطرًا) يعرّف `TabBar` (حاوية `.form-tabs` + `role="tablist"`) و`TabItem` (`form-tab` · `active` · أيقونة · تسمية · زر↔رابط · `ariaSelected`). `PageTabs` و`FormTabs` صارا يستهلكانه بدل كتابة نفس الوسم مرتين.
- **صفر تغيير في الـDOM:** الأيقونة تُمرَّر جاهزة (`<span className="form-tab-icon">` في PageTabs مقابل `<Icon className="form-tab-icon" size={18} strokeWidth={2.4} />` في FormTabs)، وشارة الحالة `form-tab-state` تُمرَّر كـ`trailing`، والصنف `done` كـ`className`. الدليل: 392/392 و167/167 بلا فرق حرف واحد.
- **حذف نظام تبويبات موازٍ ميت:** `.cc-tabs` · `.cc-tab` · `.cc-tab:hover` · `.cc-tab[aria-selected='true']` · `.cc-tab:focus-visible` (41 سطرًا) من `13-control-system.css` (1755→1714). الدليل: `grep -r "cc-tab"` على كل المستودع = صفر استخدام خارج تقارير QA؛ `ControlCenter` نفسه يستخدم `PageTabs` منذ الترحيل السابق.
- **لم تُدمج** أغلفة التبويبات الأربعة (`FormulaLabTabs`, `InventoryWarehousesTabs`, `RawMaterialsTabs`, `SalesInvoicesTabs`) — هي تراكيب مختلفة فوق نفس الشريط (شاشات مختلفة، وروابط URL مختلفة)، لا تكرار.
- `tabs-purchases` صنف يُطبّقه `PageTabs` على كل الأشرطة لكن CSS يقصره على `[data-section="purchases"]` — اسم مضلّل لكنه سلوك مقصود ومستخدم؛ لم يُلمس (تغييره تغيير بصري في المشتريات).

## 5) Modal

- **مصدر واحد لقفل تمرير الصفحة:** `src/design/primitives/overlay/useBodyScrollLock.ts`. كان `Modal.tsx` يضبط `overflow='hidden'` ثم `'unset'` عند الإغلاق (بلا إرجاع القيمة السابقة)، و`PurchaseOrderInvoice.tsx` يعيد كتابة نفس المنطق مع حفظ/إرجاع. الآن الاثنان على الهوك، والإرجاع صحيح حتى مع تراكب طبقتين.
- **Escape والتركيز** لم يُمسّا: `useFocusTrap` هو المصدر الوحيد مسبقًا (يستخدمه Modal · Dialogs · ActionMenu · DateTimePicker · BackupHistoryView).
- **جرد الطبقات (مُثبت بالبحث):** كل النوافذ تمرّ على `Modal` — `ConfirmDialog`/`ResultDialog` عبر `DialogShell`، `EntityDetailsModal`، `DeleteConfirm` (فوق ConfirmDialog). لا يوجد أي تنسيق `.modal-*` يدوي في المنتج؛ ظهوره الوحيد خارج `Modal.tsx` هو بطاقة معاينة ثابتة داخل `DesignSystemView` (معرض نظام التصميم).
- **استثناءات مقصودة:** `PurchaseOrderDocument` (مستند طباعة يُعرض كصفحة كاملة أو طبقة) · `MaterialPickerModal` (نافذة اختيار متعددة بوحدات وكميات) · `pkg-detail-sheet`/`po-sheet`/`psc-sheet` (أوراق مستندات). تصاميم وتفاعلات مختلفة، لا تُدمج بلا مقارنة بصرية.

## 6) Select

- **فرع `native` كان كودًا ميتًا** (صفر مستهلك لـ`native`/`ariaLabel`/`style`) — حُوّل إلى المسار الحقيقي: 7 قوائم `<select className="input">` في الإعدادات (`BadgeSection` · `ColorsSection` · `HoverSection` · `StyleControlsSection` ×2 · `TableSection` ×2) صارت `<Select native …>`. نفس الوسم ونفس أصناف `input`/`w-full` ونفس `aria-label` ونفس ترتيب الخيارات — يثبته 167/167.
- **بقي يدويًا (اختلاف بصري حقيقي):** `FxStudio` ×2 بـ`cc-select` (نمط مركز التحكم) · `LedgerView` ×1 بشريط أدوات بمقاسات `h-10` خاصة.
- **`UnitSelect`** ملف مستقل بنمط `unit-select-*` مضغوط (6 مستهلكين) — ليس تكرارًا لـ`Select` (تخطيط ومحتوى مختلفان)، لكنه يشارك `usePortalPopup` للتموضع، فهما مصدران للسلوك لا للشكل.
- **دين مسجّل:** `MaterialPickerModal` يملك قائمة وحدات منبثقة تُعيد تنفيذ التموضع/الإغلاق بنفسها (بلا `usePortalPopup`) وتُعيد بناء `select-trigger`/`unitmenu` بأنماط inline متغيّرة باللون. ترشيح لوحدة لاحقة بعد مقارنة بصرية — لم يُلمس الآن.

## 7) البوابات — سجل التشغيل

| الخطوة | tsc | eslint | lint | design:guard | build | 392 مسارًا | 167 صفحة |
|---|---|---|---|---|---|---|---|
| Alert `8f081b1` | 0 | 0 | 0 | ✓ 909 | 0 | 392/392 | 167/167 |
| Badge `cc736f4` | 0 | 0 | 0 | ✓ 909 | 0 | 392/392 | 167/167 |
| مانيفست `3ba6064` | 0 | — | — | — | — | — | — |
| Tabs `a769f0c` | 0 | 0 | 0 | ✓ 910 | 0 | 392/392 | 167/167 |
| Modal `84cf49c` | 0 | 0 | 0 | ✓ 911 | 0 | 392/392 | 167/167 |
| Select `30f265e` | 0 | 0 | 0 | ✓ 911 | 0 | 392/392 | 167/167 |
| Badge/TONES `2c241fe` | 0 | 0 | — | — | — | — | — |

`spawn` التحقق: خادم 3311 من `.next-verify` (`node /tmp/arch/launch3311.cjs`)، ولم يُمسّ 3000.

## 8) فروق مقصودة (لا تغيير مظهر)

1. `body.style.overflow` عند إغلاق المودال: كان `unset`، صار يُرجع القيمة السابقة (فرق غير مرئي، سلوك أصح مع تراكب الطبقات).
2. `TONES` و`getStatusBadge` لم يعودا موجودين كصادرات — أي كود خارجي كان سيستوردهما كان سيفشل في `tsc`، ولم يفشل شيء.
3. `.cc-tab*` اختفت من CSS: إن كانت أي صفحة تستخدمها ستتغيّر، والبحث أثبت صفر استخدام.

## 9) الخطوة التالية

وحدة **الجداول والفلاتر** (البند 3 من الطلب): جرد `DataTable`/`Table`/`RMTableCard`/`bravo-data-table` + أشرطة الفلاتر، وتوحيد الاستخدامات المتشابهة فقط **بدون** استبدال آلي للجداول الخام، مع نفس البوابات.
