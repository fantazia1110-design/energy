# مراجعة التدرّجات الـ118 (المرحلة ٤ — الجزء ٣)

المنهج: جرد آلي لكل `linear-gradient`/`radial-gradient` في `src/design/**` بالسلكتور المالك،
ثم قرار لكل واحد: **تسطيح** للون واحد من اللوحة (أو صبغة مسطّحة) لو التدرّج بيحمّل **هوية لونية**،
و**إبقاء** لو التدرّج **نسيج/لمعة/سكريم** (rgbA شفاف) أو صيغة `border-image` لازمة.

| # | الملف:السطر | السلكتور | القرار | النتيجة |
|---|---|---|---|---|
| 1 | `screens/views.css:47` | `.bravo-cat-card__cover` | تسطيح | `var(--cat-c)` |
| 2 | `screens/views.css:350` | `.fcd-cat` | تسطيح | `var(--fcd-cat-mid)` |
| 3 | `screens/views.css:423` | `.fcd-d3 .fcd-media` | تسطيح | `var(--fcd-cat-deep)` |
| 4 | `screens/views.css:466` | `.fcd-d3 .fcd-cat` | تسطيح | `var(--fcd-cat)` |
| 5 | `screens/views.css:481` | `.fcd-d3 .fcd-code` | تسطيح | `var(--formulacarddesigns-c-1e3a8a)` |
| 6 | `styles/01-tokens.css:1382` | `.hw-banner` | تسطيح | `var(--sp-c, var(--p-1d4ed8))` |
| 7 | `styles/01-tokens.css:1385` | `.hw-avatar` | تسطيح | `var(--p-3b3bb0)` |
| 8 | `styles/01-tokens.css:1387` | `.hw-new` | تسطيح | `var(--p-6d28d9)` |
| 9 | `styles/01-tokens.css:1392` | `.hw-btn` | إبقاء | `صبغة شفافة فوق الأبيض — تسطيحها بيغيّر درجة الكارت (المصدر شفاف)` |
| 10 | `styles/01-tokens.css:1407` | `.area-card` | إبقاء | `صبغة شفافة فوق الأبيض — تسطيحها بيغيّر درجة الكارت (المصدر شفاف)` |
| 11 | `styles/01-tokens.css:1409` | `.area-card::before` | إبقاء | `شين أبيض فوق السطح (لمعان)` |
| 12 | `styles/01-tokens.css:1411` | `.area-card.tone-teal` | إبقاء | `صبغة شفافة فوق الأبيض — تسطيحها بيغيّر درجة الكارت (المصدر شفاف)` |
| 13 | `styles/01-tokens.css:1412` | `.area-card.tone-pink` | إبقاء | `صبغة شفافة فوق الأبيض — تسطيحها بيغيّر درجة الكارت (المصدر شفاف)` |
| 14 | `styles/01-tokens.css:1413` | `.area-card.tone-blue` | إبقاء | `صبغة شفافة فوق الأبيض — تسطيحها بيغيّر درجة الكارت (المصدر شفاف)` |
| 15 | `styles/01-tokens.css:1414` | `.area-card.tone-gold` | إبقاء | `صبغة شفافة فوق الأبيض — تسطيحها بيغيّر درجة الكارت (المصدر شفاف)` |
| 16 | `styles/01-tokens.css:1653` | `*` | تسطيح | `var(--ds-color-amber-600)` |
| 17 | `styles/01-tokens.css:1654` | `*` | تسطيح | `var(--pchip2)` |
| 18 | `styles/01-tokens.css:1655` | `*` | تسطيح | `var(--ftq-c-f97316)` |
| 19 | `styles/01-tokens.css:1656` | `*` | تسطيح | `var(--ds-color-amber-600)` |
| 20 | `styles/01-tokens.css:1657` | `*` | تسطيح | `var(--ds-color-amber-600)` |
| 21 | `styles/01-tokens.css:1658` | `*` | تسطيح | `var(--fl-amber-600)` |
| 22 | `styles/01-tokens.css:1660` | `*` | تسطيح | `var(--rml-c-d97706)` |
| 23 | `styles/01-tokens.css:1663` | `*` | تسطيح | `var(--fsf-c-d97706)` |
| 24 | `styles/01-tokens.css:1664` | `*` | تسطيح | `var(--fl-orange-50)` |
| 25 | `styles/01-tokens.css:1751` | `:root` | إبقاء | `لمعة متحركة (--ds-shine-rgb)` |
| 26 | `styles/01-tokens.css:1813` | `:root` | تسطيح | `var(--p-d97706)` |
| 27 | `styles/01-tokens.css:1814` | `:root` | تسطيح | `var(--p-b45309)` |
| 28 | `styles/01-tokens.css:1815` | `:root` | تسطيح | `var(--p-b45309)` |
| 29 | `styles/01-tokens.css:1958` | `et, .pkg-detail-extra-group, .bravo-stat-card)` | إبقاء | `هالة شفافة 18% من لون القسم` |
| 30 | `styles/03-kernel.css:133` | `body` | تسطيح | `var(--ds-theme-background)` |
| 31 | `styles/03-kernel.css:317` | `.btn-red-solid` | تسطيح | `var(--02typographybuttonscards-c-dc2626)` |
| 32 | `styles/03-kernel.css:334` | `.btn-ghost:hover:not(:disabled)` | تسطيح | `var(--border)` |
| 33 | `styles/03-kernel.css:338` | `.btn-danger` | تسطيح | `var(--02typographybuttonscards-c-dc2626)` |
| 34 | `styles/03-kernel.css:445` | `.card::before` | إبقاء | `شين علوي للكارت (rgba أبيض)` |
| 35 | `styles/03-kernel.css:456` | `.card-header` | إبقاء | `تدرّج رأس الكارت (rgba شفاف)` |
| 36 | `styles/03-kernel.css:465` | `.card-footer` | إبقاء | `تدرّج تذييل الكارت (rgba شفاف)` |
| 37 | `styles/03-kernel.css:617` | `.btn-del-confirm` | تسطيح | `var(--02typographybuttonscards-c-dc2626)` |
| 38 | `styles/03-kernel.css:932` | `.rm-action-btn::before` | إبقاء | `لمعة زر إجراء (rgba)` |
| 39 | `styles/03-kernel.css:943` | `.rm-action-btn::after` | إبقاء | `هالة زر إجراء (rgba)` |
| 40 | `styles/05-motion.css:343` | `.bravo-quick-action` | تسطيح | `var(--qa-color)` |
| 41 | `styles/05-motion.css:352` | `.bravo-quick-action:hover` | تسطيح | `var(--qa-color-light)` |
| 42 | `styles/05-motion.css:886` | ` body .bravo-mode-pill.bravo-mode-pill--active` | تسطيح | `var(--mot-c-fff7ed)` |
| 43 | `styles/05-motion.css:925` | `.bravo-op-del` | تسطيح | `var(--mot-c-991b1b)` |
| 44 | `styles/05-motion.css:928` | `html body .bravo-op-del:hover` | تسطيح | `var(--mot-c-7f1d1d)` |
| 45 | `styles/05-motion.css:966` | `html body .bravo-stat-edit:hover` | تسطيح | `var(--sb-deep)` |
| 46 | `styles/05-motion.css:974` | `.bravo-stat-remove` | تسطيح | `var(--mot-c-991b1b)` |
| 47 | `styles/05-motion.css:978` | `html body .bravo-stat-remove:hover` | تسطيح | `var(--mot-c-7f1d1d)` |
| 48 | `styles/05-motion.css:1922` | `html body .bravo-pc-card .bravo-pc-ground-glow` | إبقاء | `هالة أرضية (لون → شفاف)` |
| 49 | `styles/06-data-views.css:379` | `e.table.table .rm-name-row > .rm-name-chip--ar` | تسطيح | `var(--tbl-c-0e7490)` |
| 50 | `styles/06-data-views.css:382` | `e.table.table .rm-name-row > .rm-name-chip--en` | تسطيح | `var(--tbl-c-1d4ed8)` |
| 51 | `styles/06-data-views.css:385` | `.table.table .rm-name-row > .rm-name-chip--sci` | تسطيح | `var(--tbl-c-15803d)` |
| 52 | `styles/06-data-views.css:388` | `table.table .rm-name-row > .rm-name-chip--inci` | تسطيح | `var(--tbl-c-6d28d9)` |
| 53 | `styles/06-data-views.css:395` | `able.table .rm-name-row > .rm-name-chip::after` | إبقاء | `لمعة مرور على الشيب (rgba)` |
| 54 | `styles/06-data-views.css:440` | `m-table-card .table.table.table.table .rm-code` | تسطيح | `var(--tbl-c-2563eb)` |
| 55 | `styles/06-data-views.css:2110` | `.prod-pricing-hero[data-tone='loss']` | تسطيح | `var(--prd-c-fef2f2)` |
| 56 | `styles/06-data-views.css:2170` | `-hero[data-tone='loss'] .prod-pricing-hero-pct` | تسطيح | `var(--prd-c-991b1b)` |
| 57 | `styles/06-data-views.css:2174` | `ro[data-tone='neutral'] .prod-pricing-hero-pct` | تسطيح | `var(--prd-c-334155)` |
| 58 | `styles/06-data-views.css:2242` | `.prod-pricing-group.is-cost` | تسطيح | `var(--prd-c-f0f9ff)` |
| 59 | `styles/06-data-views.css:2247` | `.prod-pricing-group.is-sell` | تسطيح | `var(--prd-c-f0fdf4)` |
| 60 | `styles/06-data-views.css:2475` | `.pkg-skel` | تسطيح | `var(--packaging-c-f8fafc)` |
| 61 | `styles/06-data-views.css:2482` | `.pkg-skel-media` | إبقاء | `سكيليتون تحميل (تكسچر)` |
| 62 | `styles/06-data-views.css:2497` | `.pkg-skel-line` | إبقاء | `سكيليتون تحميل (تكسچر)` |
| 63 | `styles/07-components.css:608` | `.bravo-progress-fill` | تسطيح | `var(--pg-color)` |
| 64 | `styles/07-components.css:639` | `.bravo-delete-list-visual` | تسطيح | `var(--inv-red-200)` |
| 65 | `styles/07-components.css:709` | `.sp-auto-1` | تسطيح | `var(--sp-c)` |
| 66 | `styles/07-components.css:716` | `.sp-auto-7` | إبقاء | `طبقة زجاجية شفافة (color-mix → شفاف)` |
| 67 | `styles/07-components.css:722` | `.sp-auto-13` | إبقاء | `طبقة زجاجية شفافة (slate-50-90)` |
| 68 | `styles/07-components.css:724` | `.sp-auto-15` | تسطيح | `var(--sp-violet-600)` |
| 69 | `styles/07-components.css:726` | `.sp-auto-17` | إبقاء | `طبقة زجاجية شفافة (slate-50-90)` |
| 70 | `styles/07-components.css:728` | `.sp-auto-19` | تسطيح | `var(--sp-orange-500)` |
| 71 | `styles/07-components.css:730` | `.sp-auto-21` | إبقاء | `طبقة زجاجية شفافة (slate-50-90)` |
| 72 | `styles/07-components.css:732` | `.sp-auto-23` | تسطيح | `var(--sp-emerald-500)` |
| 73 | `styles/07-components.css:734` | `.sp-auto-25` | إبقاء | `طبقة زجاجية شفافة (slate-50-90)` |
| 74 | `styles/07-components.css:736` | `.sp-auto-27` | تسطيح | `var(--sp-cyan-600)` |
| 75 | `styles/07-components.css:738` | `.sp-auto-29` | إبقاء | `طبقة زجاجية شفافة (slate-50-90)` |
| 76 | `styles/07-components.css:741` | `.sp-auto-32` | إبقاء | `هالة نقطية زخرفية` |
| 77 | `styles/08-screens.css:137` | ` .lab-step.is-locked .lab-step-content::before` | إبقاء | `هالة قفل شفافة 14%` |
| 78 | `styles/09-parts.css:27` | `elect-popup.select-popup, .dtp-popup.dtp-popup` | تسطيح | `var(--popup-accent)` |
| 79 | `styles/09-parts.css:84` | `ect > .unit-select-trigger.unit-select-trigger` | تسطيح | `var(--unit-trigger-accent)` |
| 80 | `styles/09-parts.css:212` | `ard-10.si-supplier-card-10.si-supplier-card-10` | تسطيح | `var(--suc-surface-tint)` |
| 81 | `styles/09-parts.css:345` | `.si-pkgv-12.si-pkgv-12.si-pkgv-12` | تسطيح | `var(--pkg-surface-tint)` |
| 82 | `styles/09-parts.css:415` | `.si-pdv-6.si-pdv-6.si-pdv-6` | تسطيح | `var(--pdv-amber-50)` |
| 83 | `styles/09-parts.css:426` | `.si-pdv-7.si-pdv-7.si-pdv-7` | تسطيح | `var(--pdv-amber-100)` |
| 84 | `styles/09-parts.css:523` | `.si-pdv-21.si-pdv-21.si-pdv-21` | تسطيح | `var(--pdv-amber-600)` |
| 85 | `styles/09-parts.css:609` | `.si-hpg-3.si-hpg-3.si-hpg-3` | إبقاء | `سكريم فوق صورة (أسود شفاف)` |
| 86 | `styles/09-parts.css:733` | `.si-hpg-15.si-hpg-15.si-hpg-15` | تسطيح | `var(--hp-violet-700)` |
| 87 | `styles/09-parts.css:780` | `.si-hpg-20.si-hpg-20.si-hpg-20` | تسطيح | `var(--hp-violet-700)` |
| 88 | `styles/09-parts.css:791` | `.si-hpg-21.si-hpg-21.si-hpg-21` | تسطيح | `var(--hp-violet-600)` |
| 89 | `styles/09-parts.css:950` | `ula-lab-14.si-formula-lab-14.si-formula-lab-14` | تسطيح | `var(--fl-green-100)` |
| 90 | `styles/09-parts.css:960` | `ula-lab-15.si-formula-lab-15.si-formula-lab-15` | تسطيح | `var(--fl-emerald-700)` |
| 91 | `styles/09-parts.css:1143` | `ula-lab-37.si-formula-lab-37.si-formula-lab-37` | تسطيح | `var(--fl-red-700)` |
| 92 | `styles/09-parts.css:1205` | `ula-lab-45.si-formula-lab-45.si-formula-lab-45` | تسطيح | `var(--fl-amber-600)` |
| 93 | `styles/09-parts.css:1362` | `.si-formula-lab-parts-4.si-formula-lab-parts-4` | إبقاء | `لمعة تمرير (أبيض شفاف)` |
| 94 | `styles/09-parts.css:1375` | `i-cost-entry-1.si-cost-entry-1.si-cost-entry-1` | إبقاء | `سكريم فوق صورة` |
| 95 | `styles/09-parts.css:1498` | `ost-entry-18.si-cost-entry-18.si-cost-entry-18` | إبقاء | `سكريم فوق صورة` |
| 96 | `styles/09-parts.css:1662` | `ost-entry-40.si-cost-entry-40.si-cost-entry-40` | تسطيح | `var(--ce-orange-50)` |
| 97 | `styles/09-parts.css:1812` | `data-section="formula-lab"]).form-tinted .card` | إبقاء | `طبقة مسطّحة (padding-box) لصيغة border-image` |
| 98 | `styles/09-parts.css:1813` | `data-section="formula-lab"]).form-tinted .card` | إبقاء | `طبقة مسطّحة (border-box) لصيغة border-image` |
| 99 | `styles/09-parts.css:1828` | `ection="formula-lab"]).form-tinted .card:hover` | إبقاء | `طبقة مسطّحة (padding-box) لصيغة border-image` |
| 100 | `styles/09-parts.css:1829` | `ection="formula-lab"]).form-tinted .card:hover` | إبقاء | `طبقة مسطّحة (border-box) لصيغة border-image` |
| 101 | `styles/09-parts.css:2123` | `formulas"] .card.ingredients-card .card-header` | إبقاء | `تدرّج رأس كارت (rgba شفاف)` |
| 102 | `styles/09-parts.css:2220` | `ormula-lab"] .ingredients-card .form-card-head` | تسطيح | `var(--fsf-c-7c3aed)` |
| 103 | `styles/09-parts.css:2266` | `-card .form-card-head-actions button.is-danger` | تسطيح | `var(--fsf-c-b91c1c)` |
| 104 | `styles/09-parts.css:2274` | `.ingredients-card .card-body .form-card-action` | تسطيح | `var(--fsf-c-5b21b6)` |
| 105 | `styles/09-parts.css:2362` | `ion="formula-lab"] #lab-step-5 .form-card-head` | تسطيح | `var(--fsf-c-047857)` |
| 106 | `styles/09-parts.css:2388` | `b"] #lab-step-5 .form-card-head-actions button` | تسطيح | `var(--fsf-c-047857)` |
| 107 | `styles/09-parts.css:2444` | `lab-locked-card .form-card-head-actions button` | تسطيح | `var(--step-accent-deep, var(--fsf-c-b45309))` |
| 108 | `styles/09-parts.css:2450` | `-card-head-actions button:hover:not(:disabled)` | تسطيح | `var(--step-accent-deep, var(--fsf-c-b45309))` |
| 109 | `styles/09-parts.css:3101` | `[data-section="formula-lab"] .card-header` | تسطيح | `var(--fsf-c-d97706)` |
| 110 | `styles/09-parts.css:3428` | `g-cat):not(#bravo-badge-a):not(#bravo-badge-b)` | تسطيح | `color-mix(in srgb, var(--bu-c) 52%, var(--badgeunified-c-ffffff))` |
| 111 | `styles/09-parts.css:3848` | `.currency-badge .currency-badge-label::after` | إبقاء | `لمعة على شارة العملة (أبيض شفاف)` |
| 112 | `styles/10-responsive.css:2764` | `las"] .grid.grid-cols-1 > .fcd-card .fcd-media` | تسطيح | `var(--fcd-cat-deep)` |
| 113 | `styles/11-final-unification.css:710` | `tification-bell-btn:not(#_):not(#__):not(#___)` | تسطيح | `var(--bell-c)` |
| 114 | `styles/13-control-system.css:673` | `.cc-btn[data-tone='primary']` | تسطيح | `var(--ct-accent)` |
| 115 | `styles/13-control-system.css:728` | `.cc-tab[aria-selected='true']` | تسطيح | `var(--ct-accent)` |
| 116 | `styles/13-control-system.css:755` | `.cc-card` | تسطيح | `var(--ct-bg-elevated)` |
| 117 | `styles/13-control-system.css:1245` | `.cc-kpi` | تسطيح | `var(--kpi-a)` |
| 118 | `styles/13-control-system.css:1254` | `.cc-kpi::after` | إبقاء | `لمعة زاوية (أبيض شفاف)` |

## الحصيلة
- تسطيح: **87** · إبقاء: **31** (منهم 6 صبغات شفافة اتأكد رجوعها).
- التدرّجات في `src/design/**`: **118 → 37**، وكلهم نسيج/لمعة/سكريم أو صيغة `border-image`.
- صفر نظام ألوان جديد: كل التسطيحات بتقرأ من `--p-*` أو من أسماء الوحدات الموجودة (`--tbl-c-*`, `--fsf-c-*` …) اللي هي نفسها `var(--p-*)`.
