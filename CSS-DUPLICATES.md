# السلوك المكرّرة بين ملفات CSS — قائمة مراجعة (B2b)

> مُولَّد آليًا بـ `node scripts/css-dupes-report.mjs` · 2026-12-06
> **لا يُعدّل أي ملف.** كل سطر هنا يحتاج قرارًا: أي قيمة تبقى، وأين يقيم السلوك.

## الملخّص

- سلوكيات ظاهرة في أكثر من ملف: **124**
- منها **0** فيها خاصية بقيم مختلفة (تعارض حقيقي)
- ومنها **0** تُعيد كتابة نفس الخاصية بنفس القيمة (تكرار صافٍ)
- ومنها **124** كل نسخة تضيف خصائص مختلفة (توزيع تعريف)
- خصائص متعارضة إجمالًا (تمنع الدمج الآلي): **0**
- التصريحات التي كانت _ميتة_ بالكامل أُزيلت في B2a، فما بقي هنا **فعّال ومؤثّر**.

## كيف تُقرأ القائمة

| الرمز | المعنى |
|---|---|
| `النسخ` | عدد القواعد التي تحمل نفس السلوك (نفس سياق `@media`) |
| `تعارض` | عدد الخصائص التي تختلف قيمتها بين النسخ |
| `الفائز اليوم` | القيمة الفعّالة حاليًا (النسخة الأخيرة في الشلال، أو ‎!important‎) |

## القاعدة المقترحة لكل سلوك

1. **إن كان الاختلاف مقصودًا للتخصيص** (قيم مشتقّة من `--sc` أو `[data-section]`): أبقِ النسخ، لكن انقلها إلى ملف القسم المالك وأضف تعليقًا يذكر السبب.
2. **إن كان الاختلاف تراكمًا تاريخيًا**: اعتمد قيمة «الفائز اليوم» في ملف واحد (المالك)، واحذف النسخ الأخرى — بشرط إبقاء القاعدة في **موضع آخر نسخة** حتى لا يتغيّر ترتيبها.
3. لا يُدمج سلوك قبل تشغيل: `npm run css:dedupe` + `css:guard` + فحص بصري للصفحة التي يستخدمها.

---

### `:root`

- النسخ: **49** في `src/app/globals/15-template-gallery-fields.css` · `src/app/globals/18-responsive-scrollbars.css` · `src/app/responsive/responsive-01.css` · `src/app/responsive/responsive-05.css` · `src/app/tables.css` · `src/design/button-icon.css` · `src/design/button-scale.css` · `src/design/cards.css` · `src/design/fonts/arabic.css` · `src/design/fonts/english.css` · `src/design/fonts/french.css` · `src/design/form-surface.css` · `src/design/foundations.css` · `src/design/mobile/phone-ui.css` · `src/design/money.css` · `src/design/numbers.css` · `src/design/palette/palette-01.css` · `src/design/palette/palette-02.css` · `src/design/palette/palette-03.css` · `src/design/palette/palette-04.css` · `src/design/palette/palette-05.css` · `src/design/palette/palette-06.css` · `src/design/palette/palette-07.css` · `src/design/scrollbar-unified.css` · `src/design/spacing.css` · `src/design/system/buttons-unified.css` · `src/design/system/control/control.css` · `src/design/system/form-system.css` · `src/design/system/header-row.css` · `src/design/system/palette.css` · `src/design/system/scale.css` · `src/design/system/tokens.css` · `src/design/tokens.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 5492

### `.sidebar-toggle` — داخل `@media (max-width: 1024px)`

- النسخ: **2** في `src/app/responsive/responsive-01.css` · `src/app/responsive/responsive-02.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 24

### `.sidebar .nav-row-pair > .nav-caret`

- النسخ: **2** في `src/app/globals/13-pricing-result-sidebar.css` · `src/design/components/components-06.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 21

### `.btn`

- النسخ: **3** في `src/app/design-overrides.css` · `src/app/globals/02-typography-buttons-cards.css` · `src/app/globals/18-responsive-scrollbars.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 20

### `.nav-item`

- النسخ: **3** في `src/app/design-overrides.css` · `src/app/globals/04-tables-stats-shell.css` · `src/app/globals/07-layout-spacing-colors.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 18

### `.tooltip::after`

- النسخ: **2** في `src/app/globals/06-states-utilities.css` · `src/app/responsive/responsive-01.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 18

### `.bravo-stat-card-icon`

- النسخ: **2** في `src/design/components/components-08.css` · `src/design/motion/motion-01.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 18

### `.select-search-input`

- النسخ: **2** في `src/app/globals/08-forms-dropdowns-details.css` · `src/design/dropdown-unified.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 17

### `.sidebar-collapse`

- النسخ: **3** في `src/app/globals/13-pricing-result-sidebar.css` · `src/design/components/components-06.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 17

### `[data-section] .select-trigger, [data-section] .unit-select-trigger`

- النسخ: **2** في `src/app/globals/15-template-gallery-fields.css` · `src/app/globals/16-form-tinted-quality.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 17

### `[data-section="formula-lab"] .lab-step-guide-toggle`

- النسخ: **2** في `src/app/globals/17-pricing-wizard.css` · `src/design/screens/formula-lab.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 17

### `.bravo-add-btn`

- النسخ: **2** في `src/design/components/components-02.css` · `src/design/motion/motion-01.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 17

### `.sidebar`

- النسخ: **3** في `src/app/globals/04-tables-stats-shell.css` · `src/app/globals/18-responsive-scrollbars.css` · `src/design/components/components-06.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 16

### `[data-section="raw-materials"] .rm-table-card .rm-name-key`

- النسخ: **2** في `src/app/globals/10-raw-materials-lab.css` · `src/app/globals/14-raw-materials-fixes.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 16

### `.unit-select-trigger`

- النسخ: **2** في `src/app/globals/11-pricing.css` · `src/app/globals/15-template-gallery-fields.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 16

### `.sidebar-brand-mark`

- النسخ: **4** في `src/app/globals/13-pricing-result-sidebar.css` · `src/design/components/components-06.css` · `src/design/components/components-07.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 16

### `.table th`

- النسخ: **5** في `src/app/design-overrides.css` · `src/app/globals/04-tables-stats-shell.css` · `src/app/globals/07-layout-spacing-colors.css` · `src/app/globals/18-responsive-scrollbars.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 15

### `.rm-table-card .table thead th`

- النسخ: **2** في `src/app/globals/02-typography-buttons-cards.css` · `src/app/globals/10-raw-materials-lab.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 15

### `[data-section="raw-materials"] .rm-table-card .table thead tr th`

- النسخ: **2** في `src/app/globals/10-raw-materials-lab.css` · `src/app/tables.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 15

### `.sidebar-section-badge`

- النسخ: **3** في `src/app/globals/13-pricing-result-sidebar.css` · `src/design/components/components-06.css` · `src/design/components/components-07.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 15

### `.bravo-quick-action-icon`

- النسخ: **2** في `src/design/components/components-02.css` · `src/design/motion/motion-01.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 15

### `.sidebar .nav-sub-item`

- النسخ: **2** في `src/app/globals/13-pricing-result-sidebar.css` · `src/design/components/components-06.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 14

### `[data-section="formula-lab"] .lab-wizard-count`

- النسخ: **3** في `src/app/globals/17-pricing-wizard.css` · `src/design/screens/formula-lab.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 14

### `.bravo-list-item-visual`

- النسخ: **2** في `src/design/components/components-02.css` · `src/design/motion/motion-01.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 13

### `.bravo-stat-card-value`

- النسخ: **2** في `src/design/components/components-08.css` · `src/design/motion/motion-01.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 13

### `body`

- النسخ: **3** في `src/app/design-overrides.css` · `src/app/globals/01-theme-tokens.css` · `src/app/responsive/responsive-01.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 12

### `.table td`

- النسخ: **4** في `src/app/globals/04-tables-stats-shell.css` · `src/app/globals/07-layout-spacing-colors.css` · `src/app/globals/18-responsive-scrollbars.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 12

### `[data-section="raw-materials"] .rm-table-card .rm-name-extra`

- النسخ: **2** في `src/app/globals/10-raw-materials-lab.css` · `src/app/globals/14-raw-materials-fixes.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 12

### `.bravo-quick-action`

- النسخ: **2** في `src/design/components/components-02.css` · `src/design/motion/motion-01.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 12

### `.bravo-stat-card`

- النسخ: **2** في `src/design/components/components-08.css` · `src/design/motion/motion-01.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 12

### `.toast-item`

- النسخ: **2** في `src/app/design-overrides.css` · `src/app/globals/03-toasts-badges.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 11

### `.select-popup`

- النسخ: **4** في `src/app/design-overrides.css` · `src/app/globals/08-forms-dropdowns-details.css` · `src/app/globals/18-responsive-scrollbars.css` · `src/app/responsive/responsive-01.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 11

### `[data-section="raw-materials"] .rm-table-card .table td`

- النسخ: **3** في `src/app/globals/10-raw-materials-lab.css` · `src/app/globals/14-raw-materials-fixes.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 11

### `[data-section="raw-materials"] .rm-table-card .table td .rm-name-cell`

- النسخ: **3** في `src/app/globals/10-raw-materials-lab.css` · `src/app/globals/14-raw-materials-fixes.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 11

### `.modal-overlay`

- النسخ: **3** في `src/app/globals/11-pricing.css` · `src/app/responsive/responsive-01.css` · `src/design/components/components-07.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 11

### `.sidebar .sidebar-nav .nav-item .nav-item-icon, .sidebar .nav-flat .nav-item-icon`

- النسخ: **3** في `src/app/globals/13-pricing-result-sidebar.css` · `src/design/components/components-06.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 11

### `.sidebar .nav-group-heading`

- النسخ: **2** في `src/app/globals/13-pricing-result-sidebar.css` · `src/design/components/components-06.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 11

### `.modal-footer`

- النسخ: **3** في `src/app/globals/18-responsive-scrollbars.css` · `src/app/responsive/responsive-01.css` · `src/design/components/components-07.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 11

### `html body .currency-badge.currency-badge--text:not(#_):not(#__):not(#___)`

- النسخ: **2** في `src/design/button-scale.css` · `src/design/money.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 11

### `.bravo-list-item`

- النسخ: **2** في `src/design/components/components-02.css` · `src/design/motion/motion-01.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 11

### `.modal`

- النسخ: **3** في `src/app/globals/05-overlays-cards.css` · `src/app/responsive/responsive-01.css` · `src/design/components/components-07.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 10

### `[data-section="formula-lab"] .lab-box`

- النسخ: **2** في `src/app/globals/10-raw-materials-lab.css` · `src/design/screens/formula-lab.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 10

### `.sidebar .nav-logout .nav-logout-icon`

- النسخ: **3** في `src/app/globals/13-pricing-result-sidebar.css` · `src/design/components/components-06.css` · `src/design/components/components-07.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 10

### `.bravo-quick-action-label`

- النسخ: **2** في `src/design/components/components-02.css` · `src/design/motion/motion-01.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 10

### `.card`

- النسخ: **3** في `src/app/design-overrides.css` · `src/app/globals/02-typography-buttons-cards.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 9

### `.table-container`

- النسخ: **5** في `src/app/design-overrides.css` · `src/app/globals/04-tables-stats-shell.css` · `src/app/globals/18-responsive-scrollbars.css` · `src/app/responsive/responsive-01.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 9

### `[data-section="raw-materials"] .rm-table-card .rm-name-val`

- النسخ: **2** في `src/app/globals/10-raw-materials-lab.css` · `src/app/globals/14-raw-materials-fixes.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 9

### `.sidebar-collapse-icon`

- النسخ: **2** في `src/app/globals/13-pricing-result-sidebar.css` · `src/design/components/components-06.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 9

### `[data-section="formula-lab"] .lab-wizard-stepper`

- النسخ: **3** في `src/app/globals/17-pricing-wizard.css` · `src/design/screens/formula-lab.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 9

### `.bravo-list-item-value`

- النسخ: **2** في `src/design/components/components-02.css` · `src/design/motion/motion-01.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 9

### `.stat-card`

- النسخ: **2** في `src/app/design-overrides.css` · `src/app/globals/04-tables-stats-shell.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 8

### `.sidebar-nav`

- النسخ: **2** في `src/app/globals/04-tables-stats-shell.css` · `src/app/globals/12-hover-unified.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 8

### `.page-header`

- النسخ: **4** في `src/app/globals/07-layout-spacing-colors.css` · `src/app/globals/18-responsive-scrollbars.css` · `src/app/responsive/responsive-01.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 8

### `.page-header-actions`

- النسخ: **2** في `src/app/globals/07-layout-spacing-colors.css` · `src/app/globals/18-responsive-scrollbars.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 8

### `[data-section="formula-lab"] .table th`

- النسخ: **3** في `src/app/globals/07-layout-spacing-colors.css` · `src/design/screens/formula-lab.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 8

### `[data-section="raw-materials"] .rm-table-card .table`

- النسخ: **4** في `src/app/globals/10-raw-materials-lab.css` · `src/app/globals/14-raw-materials-fixes.css` · `src/app/tables.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 8

### `[data-section="raw-materials"] .rm-table-card .table thead th`

- النسخ: **2** في `src/app/globals/10-raw-materials-lab.css` · `src/app/tables.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 8

### `.frm-swatches`

- النسخ: **2** في `src/app/globals/10-raw-materials-lab.css` · `src/app/globals/17-pricing-wizard.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 8

### `[data-section="formula-lab"] .lab-step-guide-body`

- النسخ: **2** في `src/app/globals/17-pricing-wizard.css` · `src/design/screens/formula-lab.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 8

### `.sidebar .nav-logout .nav-logout-icon svg`

- النسخ: **2** في `src/design/components/components-06.css` · `src/design/components/components-07.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 8

> عُرض 60 من 124. للقائمة الكاملة: `node scripts/css-dupes-report.mjs --all`.

