# السلوك المكرّرة بين ملفات CSS — قائمة مراجعة (B2b)

> مُولَّد آليًا بـ `node scripts/css-dupes-report.mjs` · 2026-12-06
> **لا يُعدّل أي ملف.** كل سطر هنا يحتاج قرارًا: أي قيمة تبقى، وأين يقيم السلوك.

## الملخّص

- سلوكيات ظاهرة في أكثر من ملف: **157**
- خصائص تختلف قيمتها بين النسخ (تمنع الدمج الآلي): **16**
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

### `[data-section="formula-lab"] .lab-box`

- النسخ: **2** في `src/app/globals/10-raw-materials-lab.css` · `src/design/screens/formula-lab.css`
- خصائص متعارضة: **3** من 13 تصريحًا

| الخاصية | القيم عبر النسخ | الفائز اليوم |
|---|---|---|
| `border` | `1.5px solid var(--rml-c-ffd867) !important`<br>`3px solid var(--flab-c-d97706)` | `1.5px solid var(--rml-c-ffd867) !important`
| `background` | `var(--grad-9) !important`<br>`linear-gradient(135deg, var(--flab-c-fff8e1), var(--flab-c-ffe082), var(--flab-c-ffd54f))` | `var(--grad-9) !important`
| `box-shadow` | `inset 0 1px 0 var(--rml-rgba-255-255-255-0-35) !important`<br>`0 10px 28px -10px var(--flab-c-d97706)` | `inset 0 1px 0 var(--rml-rgba-255-255-255-0-35) !important`

### `.select-empty`

- النسخ: **2** في `src/app/globals/08-forms-dropdowns-details.css` · `src/design/dropdown-unified.css`
- خصائص متعارضة: **2** من 6 تصريحًا

| الخاصية | القيم عبر النسخ | الفائز اليوم |
|---|---|---|
| `color` | `var(--text-muted)`<br>`var(--dropdownunified-c-ffffff) !important` | `var(--dropdownunified-c-ffffff) !important`
| `text-align` | `center`<br>`center !important` | `center !important`

### `.card-body .grid > a, .card-body .grid > a:hover`

- النسخ: **2** في `src/app/globals/02-typography-buttons-cards.css` · `src/app/globals/07-layout-spacing-colors.css`
- خصائص متعارضة: **2** من 5 تصريحًا

| الخاصية | القيم عبر النسخ | الفائز اليوم |
|---|---|---|
| `color` | `var(--02typographybuttonscards-c-ffffff) !important`<br>`inherit` | `var(--02typographybuttonscards-c-ffffff) !important`
| `transition` | `transform var(--ds-t-0p35) ease, box-shadow var(--ds-t-0p35) ease, border var(--ds-t-0p35) ease !important`<br>`transform var(--ds-t-0p35) ease, box-shadow var(--ds-t-0p35) ease, border-color var(--ds-t-0p35) ease, background var(--ds-t-0p35) ease` | `transform var(--ds-t-0p35) ease, box-shadow var(--ds-t-0p35) ease, border var(--ds-t-0p35) ease !important`

### `[data-section="formula-lab"] :not(.modal) :not(.fixed) .lab-box .select-value, [data-section="formula-lab"] :not(.modal) :not(.fixed) .lab-box .select-placeholder`

- النسخ: **2** في `src/app/globals/08-forms-dropdowns-details.css` · `src/app/globals/11-pricing.css`
- خصائص متعارضة: **2** من 5 تصريحًا

| الخاصية | القيم عبر النسخ | الفائز اليوم |
|---|---|---|
| `flex` | `1 1 auto !important`<br>`1 1 auto` | `1 1 auto !important`
| `text-align` | `center !important`<br>`center` | `center !important`

### `html[data-computer-density="spacious"] .main-content > *, html[data-computer-density="roomy"] .main-content > *`

- النسخ: **2** في `src/app/design-overrides.css` · `src/app/responsive/responsive-02.css`
- خصائص متعارضة: **2** من 4 تصريحًا

| الخاصية | القيم عبر النسخ | الفائز اليوم |
|---|---|---|
| `max-width` | `none !important`<br>`var(--sizing-content-max, none)` | `none !important`
| `margin-inline` | `0 !important`<br>`auto` | `0 !important`

### `.select-search-input`

- النسخ: **2** في `src/app/globals/08-forms-dropdowns-details.css` · `src/design/dropdown-unified.css`
- خصائص متعارضة: **1** من 18 تصريحًا

| الخاصية | القيم عبر النسخ | الفائز اليوم |
|---|---|---|
| `color` | `var(--select-search-fg, var(--fdd-c-0f172a)) !important`<br>`var(--dropdownunified-c-ffffff) !important` | `var(--select-search-fg, var(--fdd-c-0f172a)) !important`

### `[data-section="raw-materials"] .rm-table-card .table td`

- النسخ: **4** في `src/app/globals/10-raw-materials-lab.css` · `src/app/globals/14-raw-materials-fixes.css`
- خصائص متعارضة: **1** من 12 تصريحًا

| الخاصية | القيم عبر النسخ | الفائز اليوم |
|---|---|---|
| `padding` | `calc(1.15rem * var(--density)) calc(1.35rem * var(--density)) !important`<br>`calc(0.55rem * var(--density)) calc(0.35rem * var(--density))` | `calc(1.15rem * var(--density)) calc(1.35rem * var(--density)) !important`

### `.nav-item:hover`

- النسخ: **2** في `src/app/design-overrides.css` · `src/app/globals/04-tables-stats-shell.css`
- خصائص متعارضة: **1** من 7 تصريحًا

| الخاصية | القيم عبر النسخ | الفائز اليوم |
|---|---|---|
| `border-color` | `var(--section-color) !important`<br>`var(--ds-nav-active)` | `var(--section-color) !important`

### `.select-search-input::placeholder`

- النسخ: **2** في `src/app/globals/08-forms-dropdowns-details.css` · `src/design/dropdown-unified.css`
- خصائص متعارضة: **1** من 3 تصريحًا

| الخاصية | القيم عبر النسخ | الفائز اليوم |
|---|---|---|
| `color` | `var(--select-search-ph, var(--fdd-c-94a3b8)) !important`<br>`var(--dropdownunified-rgba-255-255-255-0-75) !important` | `var(--select-search-ph, var(--fdd-c-94a3b8)) !important`

### `.main-content` — داخل `@media (max-width: 1024px)`

- النسخ: **2** في `src/app/responsive/responsive-01.css` · `src/app/responsive/responsive-02.css`
- خصائص متعارضة: **1** من 2 تصريحًا

| الخاصية | القيم عبر النسخ | الفائز اليوم |
|---|---|---|
| `margin-right` | `0 !important`<br>`0` | `0 !important`

### `:root`

- النسخ: **49** في `src/app/globals/15-template-gallery-fields.css` · `src/app/globals/18-responsive-scrollbars.css` · `src/app/responsive/responsive-01.css` · `src/app/responsive/responsive-05.css` · `src/app/tables.css` · `src/design/button-icon.css` · `src/design/button-scale.css` · `src/design/cards.css` · `src/design/fonts/arabic.css` · `src/design/fonts/english.css` · `src/design/fonts/french.css` · `src/design/form-surface.css` · `src/design/foundations.css` · `src/design/mobile/phone-ui.css` · `src/design/money.css` · `src/design/numbers.css` · `src/design/palette/palette-01.css` · `src/design/palette/palette-02.css` · `src/design/palette/palette-03.css` · `src/design/palette/palette-04.css` · `src/design/palette/palette-05.css` · `src/design/palette/palette-06.css` · `src/design/palette/palette-07.css` · `src/design/scrollbar-unified.css` · `src/design/spacing.css` · `src/design/system/buttons-unified.css` · `src/design/system/control/control.css` · `src/design/system/form-system.css` · `src/design/system/header-row.css` · `src/design/system/palette.css` · `src/design/system/scale.css` · `src/design/system/tokens.css` · `src/design/tokens.css`
- خصائص متعارضة: **0** من 5492 تصريحًا

### `.sidebar-toggle` — داخل `@media (max-width: 1024px)`

- النسخ: **2** في `src/app/responsive/responsive-01.css` · `src/app/responsive/responsive-02.css`
- خصائص متعارضة: **0** من 24 تصريحًا

### `.sidebar .nav-row-pair > .nav-caret`

- النسخ: **3** في `src/app/globals/13-pricing-result-sidebar.css` · `src/design/components/components-06.css`
- خصائص متعارضة: **0** من 21 تصريحًا

### `.btn`

- النسخ: **3** في `src/app/design-overrides.css` · `src/app/globals/02-typography-buttons-cards.css` · `src/app/globals/18-responsive-scrollbars.css`
- خصائص متعارضة: **0** من 20 تصريحًا

### `.nav-item`

- النسخ: **3** في `src/app/design-overrides.css` · `src/app/globals/04-tables-stats-shell.css` · `src/app/globals/07-layout-spacing-colors.css`
- خصائص متعارضة: **0** من 18 تصريحًا

### `.tooltip::after`

- النسخ: **2** في `src/app/globals/06-states-utilities.css` · `src/app/responsive/responsive-01.css`
- خصائص متعارضة: **0** من 18 تصريحًا

### `.bravo-stat-card-icon`

- النسخ: **2** في `src/design/components/components-08.css` · `src/design/motion/motion-01.css`
- خصائص متعارضة: **0** من 18 تصريحًا

### `.sidebar-collapse`

- النسخ: **3** في `src/app/globals/13-pricing-result-sidebar.css` · `src/design/components/components-06.css`
- خصائص متعارضة: **0** من 17 تصريحًا

### `[data-section] .select-trigger, [data-section] .unit-select-trigger`

- النسخ: **2** في `src/app/globals/15-template-gallery-fields.css` · `src/app/globals/16-form-tinted-quality.css`
- خصائص متعارضة: **0** من 17 تصريحًا

### `[data-section="formula-lab"] .lab-step-guide-toggle`

- النسخ: **2** في `src/app/globals/17-pricing-wizard.css` · `src/design/screens/formula-lab.css`
- خصائص متعارضة: **0** من 17 تصريحًا

### `.bravo-add-btn`

- النسخ: **2** في `src/design/components/components-02.css` · `src/design/motion/motion-01.css`
- خصائص متعارضة: **0** من 17 تصريحًا

### `.sidebar`

- النسخ: **3** في `src/app/globals/04-tables-stats-shell.css` · `src/app/globals/18-responsive-scrollbars.css` · `src/design/components/components-06.css`
- خصائص متعارضة: **0** من 16 تصريحًا

### `[data-section="raw-materials"] .rm-table-card .rm-name-key`

- النسخ: **2** في `src/app/globals/10-raw-materials-lab.css` · `src/app/globals/14-raw-materials-fixes.css`
- خصائص متعارضة: **0** من 16 تصريحًا

### `.unit-select-trigger`

- النسخ: **2** في `src/app/globals/11-pricing.css` · `src/app/globals/15-template-gallery-fields.css`
- خصائص متعارضة: **0** من 16 تصريحًا

### `.sidebar-brand-mark`

- النسخ: **5** في `src/app/globals/13-pricing-result-sidebar.css` · `src/design/components/components-06.css` · `src/design/components/components-07.css`
- خصائص متعارضة: **0** من 16 تصريحًا

### `.table th`

- النسخ: **5** في `src/app/design-overrides.css` · `src/app/globals/04-tables-stats-shell.css` · `src/app/globals/07-layout-spacing-colors.css` · `src/app/globals/18-responsive-scrollbars.css`
- خصائص متعارضة: **0** من 15 تصريحًا

### `.rm-table-card .table thead th`

- النسخ: **2** في `src/app/globals/02-typography-buttons-cards.css` · `src/app/globals/10-raw-materials-lab.css`
- خصائص متعارضة: **0** من 15 تصريحًا

### `[data-section="raw-materials"] .rm-table-card .table thead tr th`

- النسخ: **2** في `src/app/globals/10-raw-materials-lab.css` · `src/app/tables.css`
- خصائص متعارضة: **0** من 15 تصريحًا

### `.sidebar-section-badge`

- النسخ: **4** في `src/app/globals/13-pricing-result-sidebar.css` · `src/design/components/components-06.css` · `src/design/components/components-07.css`
- خصائص متعارضة: **0** من 15 تصريحًا

### `.bravo-quick-action-icon`

- النسخ: **2** في `src/design/components/components-02.css` · `src/design/motion/motion-01.css`
- خصائص متعارضة: **0** من 15 تصريحًا

### `.sidebar .nav-sub-item`

- النسخ: **5** في `src/app/globals/13-pricing-result-sidebar.css` · `src/design/components/components-06.css`
- خصائص متعارضة: **0** من 14 تصريحًا

### `[data-section="formula-lab"] .lab-wizard-count`

- النسخ: **4** في `src/app/globals/17-pricing-wizard.css` · `src/design/screens/formula-lab.css`
- خصائص متعارضة: **0** من 14 تصريحًا

### `[data-section="formula-lab"] .lab-step-locked`

- النسخ: **2** في `src/app/globals/17-pricing-wizard.css` · `src/design/screens/formula-lab.css`
- خصائص متعارضة: **0** من 14 تصريحًا

### `.bravo-list-item-visual`

- النسخ: **2** في `src/design/components/components-02.css` · `src/design/motion/motion-01.css`
- خصائص متعارضة: **0** من 13 تصريحًا

### `.bravo-stat-card-value`

- النسخ: **2** في `src/design/components/components-08.css` · `src/design/motion/motion-01.css`
- خصائص متعارضة: **0** من 13 تصريحًا

### `body`

- النسخ: **4** في `src/app/design-overrides.css` · `src/app/globals/01-theme-tokens.css` · `src/app/globals/18-responsive-scrollbars.css` · `src/app/responsive/responsive-01.css`
- خصائص متعارضة: **0** من 12 تصريحًا

### `.table td`

- النسخ: **4** في `src/app/globals/04-tables-stats-shell.css` · `src/app/globals/07-layout-spacing-colors.css` · `src/app/globals/18-responsive-scrollbars.css`
- خصائص متعارضة: **0** من 12 تصريحًا

### `[data-section="raw-materials"] .rm-table-card .rm-name-extra`

- النسخ: **2** في `src/app/globals/10-raw-materials-lab.css` · `src/app/globals/14-raw-materials-fixes.css`
- خصائص متعارضة: **0** من 12 تصريحًا

### `.bravo-quick-action`

- النسخ: **2** في `src/design/components/components-02.css` · `src/design/motion/motion-01.css`
- خصائص متعارضة: **0** من 12 تصريحًا

### `.bravo-stat-card`

- النسخ: **2** في `src/design/components/components-08.css` · `src/design/motion/motion-01.css`
- خصائص متعارضة: **0** من 12 تصريحًا

### `.toast-item`

- النسخ: **2** في `src/app/design-overrides.css` · `src/app/globals/03-toasts-badges.css`
- خصائص متعارضة: **0** من 11 تصريحًا

### `.select-popup`

- النسخ: **4** في `src/app/design-overrides.css` · `src/app/globals/08-forms-dropdowns-details.css` · `src/app/globals/18-responsive-scrollbars.css` · `src/app/responsive/responsive-01.css`
- خصائص متعارضة: **0** من 11 تصريحًا

### `[data-section="raw-materials"] .rm-table-card .table td .rm-name-cell`

- النسخ: **3** في `src/app/globals/10-raw-materials-lab.css` · `src/app/globals/14-raw-materials-fixes.css`
- خصائص متعارضة: **0** من 11 تصريحًا

### `.modal-overlay`

- النسخ: **4** في `src/app/globals/11-pricing.css` · `src/app/responsive/responsive-01.css` · `src/design/components/components-07.css`
- خصائص متعارضة: **0** من 11 تصريحًا

### `.sidebar .sidebar-nav .nav-item .nav-item-icon, .sidebar .nav-flat .nav-item-icon`

- النسخ: **3** في `src/app/globals/13-pricing-result-sidebar.css` · `src/design/components/components-06.css`
- خصائص متعارضة: **0** من 11 تصريحًا

### `.sidebar .nav-group-heading`

- النسخ: **2** في `src/app/globals/13-pricing-result-sidebar.css` · `src/design/components/components-06.css`
- خصائص متعارضة: **0** من 11 تصريحًا

### `[data-section="formula-lab"] .lab-step-locked strong`

- النسخ: **2** في `src/app/globals/17-pricing-wizard.css` · `src/design/screens/formula-lab.css`
- خصائص متعارضة: **0** من 11 تصريحًا

### `.modal-footer`

- النسخ: **3** في `src/app/globals/18-responsive-scrollbars.css` · `src/app/responsive/responsive-01.css` · `src/design/components/components-07.css`
- خصائص متعارضة: **0** من 11 تصريحًا

### `html body .currency-badge.currency-badge--text:not(#_):not(#__):not(#___)`

- النسخ: **2** في `src/design/button-scale.css` · `src/design/money.css`
- خصائص متعارضة: **0** من 11 تصريحًا

### `.bravo-list-item`

- النسخ: **2** في `src/design/components/components-02.css` · `src/design/motion/motion-01.css`
- خصائص متعارضة: **0** من 11 تصريحًا

### `.modal`

- النسخ: **3** في `src/app/globals/05-overlays-cards.css` · `src/app/responsive/responsive-01.css` · `src/design/components/components-07.css`
- خصائص متعارضة: **0** من 10 تصريحًا

### `.sidebar .nav-logout .nav-logout-icon`

- النسخ: **3** في `src/app/globals/13-pricing-result-sidebar.css` · `src/design/components/components-06.css` · `src/design/components/components-07.css`
- خصائص متعارضة: **0** من 10 تصريحًا

### `.bravo-quick-action-label`

- النسخ: **2** في `src/design/components/components-02.css` · `src/design/motion/motion-01.css`
- خصائص متعارضة: **0** من 10 تصريحًا

### `.card`

- النسخ: **3** في `src/app/design-overrides.css` · `src/app/globals/02-typography-buttons-cards.css`
- خصائص متعارضة: **0** من 9 تصريحًا

### `.table-container`

- النسخ: **7** في `src/app/design-overrides.css` · `src/app/globals/04-tables-stats-shell.css` · `src/app/globals/07-layout-spacing-colors.css` · `src/app/globals/18-responsive-scrollbars.css` · `src/app/responsive/responsive-01.css` · `src/app/tables.css`
- خصائص متعارضة: **0** من 9 تصريحًا

### `[data-section="raw-materials"] .rm-table-card .rm-name-val`

- النسخ: **2** في `src/app/globals/10-raw-materials-lab.css` · `src/app/globals/14-raw-materials-fixes.css`
- خصائص متعارضة: **0** من 9 تصريحًا

### `.sidebar-collapse-icon`

- النسخ: **2** في `src/app/globals/13-pricing-result-sidebar.css` · `src/design/components/components-06.css`
- خصائص متعارضة: **0** من 9 تصريحًا

### `[data-section="formula-lab"] .lab-wizard-stepper`

- النسخ: **3** في `src/app/globals/17-pricing-wizard.css` · `src/design/screens/formula-lab.css`
- خصائص متعارضة: **0** من 9 تصريحًا

### `[data-section="formula-lab"] .lab-step.is-locked .lab-step-content`

- النسخ: **3** في `src/app/globals/17-pricing-wizard.css` · `src/design/screens/formula-lab.css`
- خصائص متعارضة: **0** من 9 تصريحًا

### `.modal` — داخل `@media (max-width: 767px)`

- النسخ: **2** في `src/app/responsive/responsive-01.css` · `src/design/mobile/phone-ui.css`
- خصائص متعارضة: **0** من 9 تصريحًا

> عُرض 60 من 157. للقائمة الكاملة: `node scripts/css-dupes-report.mjs --all`.

