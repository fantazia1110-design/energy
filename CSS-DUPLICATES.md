# السلوك المكرّرة بين ملفات CSS — قائمة مراجعة (B2b)

> مُولَّد آليًا بـ `node scripts/css-dupes-report.mjs` · 2026-12-07
> **لا يُعدّل أي ملف.** كل سطر هنا يحتاج قرارًا: أي قيمة تبقى، وأين يقيم السلوك.

## الملخّص

- سلوكيات ظاهرة في أكثر من ملف: **90**
- منها **0** فيها خاصية بقيم مختلفة (تعارض حقيقي)
- ومنها **0** تُعيد كتابة نفس الخاصية بنفس القيمة (تكرار صافٍ)
- ومنها **90** كل نسخة تضيف خصائص مختلفة (توزيع تعريف)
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

- النسخ: **48** في `src/design/styles/01-tokens.css` · `src/design/styles/02-fonts.css` · `src/design/styles/03-kernel.css` · `src/design/styles/06-data-views.css` · `src/design/styles/07-components.css` · `src/design/styles/09-parts.css` · `src/design/styles/10-responsive.css` · `src/design/styles/11-final-unification.css` · `src/design/styles/12-phone.css` · `src/design/styles/13-control-system.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 3339

### `.form-tab`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/14-section-console.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 23

### `.sidebar .nav-row-pair > .nav-caret`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 21

### `.btn`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/04-app-overrides.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 20

### `.bravo-stat-card-icon`

- النسخ: **2** في `src/design/styles/05-motion.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 19

### `.nav-item`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/04-app-overrides.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 18

### `.tooltip::after`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/10-responsive.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 18

### `.bravo-stat-card`

- النسخ: **2** في `src/design/styles/05-motion.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 18

### `.select-search-input`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/09-parts.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 17

### `.sidebar-collapse`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 17

### `[data-section="formula-lab"] .lab-step-guide-toggle`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/08-screens.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 17

### `.bravo-add-btn`

- النسخ: **2** في `src/design/styles/05-motion.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 17

### `.sidebar`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 16

### `.empty-state-icon`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/14-section-console.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 16

### `.sidebar-brand-mark`

- النسخ: **4** في `src/design/styles/03-kernel.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 16

### `.table th`

- النسخ: **5** في `src/design/styles/03-kernel.css` · `src/design/styles/04-app-overrides.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 15

### `[data-section="raw-materials"] .rm-table-card .table thead tr th`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/06-data-views.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 15

### `.sidebar-section-badge`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 15

### `.bravo-quick-action-icon`

- النسخ: **2** في `src/design/styles/05-motion.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 15

### `.sidebar .nav-sub-item`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 14

### `[data-section="formula-lab"] .lab-wizard-count`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/08-screens.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 14

### `.bravo-stat-card-value`

- النسخ: **2** في `src/design/styles/05-motion.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 13

### `.bravo-list-item-visual`

- النسخ: **2** في `src/design/styles/05-motion.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 13

### `body`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/04-app-overrides.css` · `src/design/styles/10-responsive.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 12

### `.bravo-quick-action`

- النسخ: **2** في `src/design/styles/05-motion.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 12

### `.toast-item`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/04-app-overrides.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 11

### `.select-popup`

- النسخ: **4** في `src/design/styles/03-kernel.css` · `src/design/styles/04-app-overrides.css` · `src/design/styles/10-responsive.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 11

### `.modal-overlay`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/07-components.css` · `src/design/styles/10-responsive.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 11

### `.sidebar .sidebar-nav .nav-item .nav-item-icon, .sidebar .nav-flat .nav-item-icon`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 11

### `.sidebar .nav-group-heading`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 11

### `.modal-footer`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/07-components.css` · `src/design/styles/10-responsive.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 11

### `.bravo-list-item`

- النسخ: **2** في `src/design/styles/05-motion.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 11

### `.modal`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/07-components.css` · `src/design/styles/10-responsive.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 10

### `[data-section="formula-lab"] .lab-box`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/08-screens.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 10

### `.sidebar .nav-logout .nav-logout-icon`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 10

### `.bravo-quick-action-label`

- النسخ: **2** في `src/design/styles/05-motion.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 10

### `.card`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/04-app-overrides.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 9

### `.table-container`

- النسخ: **5** في `src/design/styles/03-kernel.css` · `src/design/styles/04-app-overrides.css` · `src/design/styles/10-responsive.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 9

### `[data-section="formula-lab"] .table th`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/08-screens.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 9

### `.sidebar-collapse-icon`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 9

### `[data-section="formula-lab"] .lab-wizard-stepper`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/08-screens.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 9

### `.bravo-list-item-value`

- النسخ: **2** في `src/design/styles/05-motion.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 9

### `.page-header`

- النسخ: **4** في `src/design/styles/03-kernel.css` · `src/design/styles/10-responsive.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 8

### `[data-section="raw-materials"] .rm-table-card .table`

- النسخ: **4** في `src/design/styles/03-kernel.css` · `src/design/styles/06-data-views.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 8

### `[data-section="raw-materials"] .rm-table-card .table thead th`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/06-data-views.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 8

### `[data-section="formula-lab"] .lab-step-guide-body`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/08-screens.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 8

### `.page-title`

- النسخ: **4** في `src/design/styles/03-kernel.css` · `src/design/styles/10-responsive.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 7

### `[data-section="raw-materials"] .rm-table-card`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/06-data-views.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 7

### `.bravo-stat-card-heading`

- النسخ: **2** في `src/design/styles/05-motion.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 7

### `html`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/10-responsive.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 6

### `.card-header`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/10-responsive.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 6

### `.nav-item:hover`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/04-app-overrides.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 6

### `.main-content`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/10-responsive.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 6

### `.sidebar .nav-sub-item:hover`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 6

### `.sidebar .sidebar-header`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 6

### `.sidebar-brand-name`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 6

### `.sidebar .nav-group-heading::before`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/07-components.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 6

### `[data-section="formula-lab"] .lab-wizard-progress`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/08-screens.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 6

### `[data-section="formula-lab"] .lab-wizard-progress > span`

- النسخ: **3** في `src/design/styles/03-kernel.css` · `src/design/styles/08-screens.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 6

### `[data-section="formula-lab"] .lab-step-card`

- النسخ: **2** في `src/design/styles/03-kernel.css` · `src/design/styles/08-screens.css`
- النوع: **توزيع** · خصائص متعارضة: **0** · خصائص مكتوبة أكثر من مرة: **0** · إجمالي التصريحات: 6

> عُرض 60 من 90. للقائمة الكاملة: `node scripts/css-dupes-report.mjs --all`.

