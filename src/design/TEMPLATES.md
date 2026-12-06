# قوالب الواجهة (Templates)

لكل عنصر قالب واحد. الصفحات تستخدمه ولا تكتب نسخة يدوية. التغيير في القالب أو في متغيره ينعكس على كل الصفحات.
الحارس: `node scripts/template-guard.mjs` (يفشل لو زادت نسخة يدوية عن السقف في `scripts/template-guard-baseline.json`).
بعد استبدال نسخ يدوية بالقالب: `npm run templates:baseline` لتنزيل السقف. ممنوع رفعه.

| العنصر | القالب | الملف | يُستخدم في (عدد ملفات بالاستخدام المباشر) |
|---|---|---|---|
| هيدر الصفحة | PageHeader (props: title, subtitle, icon, color, colorLight, search, actions, children, className) | src/components/shell/PageHeader.tsx | 3 مباشر، و`.page-header` من الأقسام |
| ارتفاع تحكمات الهيدر | المتغير `--hdr-control-h` | src/design/system/header-row.css | كل الصفحات (40px ديسكتوب، 44px موبايل) |
| زر الهيدر | HeaderActionButton | src/components/ui/HeaderActionButton.tsx | 15 |
| زر إجراء | ActionButton | src/components/ui/ActionButton.tsx | 1 |
| كارت إحصائية | StatCard (وصف الصف: stat-row.css) | src/components/ui/StatCard.tsx | 30 |
| شارة حالة | StatusBadge، ونغماتها في badgeTone.ts | src/components/ui/StatusBadge.tsx | 28 |
| شارة وحدة / عملة | UnitBadge / CurrencyBadge | src/components/ui/UnitBadge.tsx، CurrencyBadge.tsx | 7 / 8 |
| كارت النموذج | FormCard (حدود الكروت: card-edges.css، الرأس: form-card.css) | src/components/ui/FormCard.tsx | 8 |
| نافذة | Modal | src/components/ui/Modal.tsx | 2 مباشر |
| حقول | Field, TextField, NumberField, Select | src/components/ui/ | 26 / 22 / 10 / 6 |
| جدول | DataTable، حالة فارغة EmptyState | src/components/ui/DataTable.tsx، EmptyState.tsx | 3 / 3 |
| تابات الصفحة | PageTabs (المصدر الوحيد لشريط تابات أي صفحة، بيتحط فوق الجدول عبر TabsDock؛ props: tabs[{key,label,icon,href?}], active, onChange, ariaLabel, dock) | src/design/primitives/PageTabs.tsx | 8 |
| صف الإحصائيات | StatRow (4 في الصف، مقاسه في stat-row.css) | src/design/primitives/StatRow.tsx | 20 |
| تابات الفورم | FormTabs, ViewModeToggle، وTabsDock لوضع التابات فوق الجدول | src/components/ui/، src/components/shell/TabsDock.tsx | 3 / 6 / 2 |
| بانر الترحيب | HomeWelcomeBanner | src/components/shell/HomeWelcomeBanner.tsx | 1 |
| شبكة الأقسام | SectionAreasGrid | src/components/shell/SectionAreasGrid.tsx | 1 |
| لون القسم | `--sc` و `--sc-soft` (يُضبط لكل قسم) | src/design/system/palette.css | كل الصفحات |

ملاحظات:
- الأعداد من بحث نصي عن `<Component` داخل src (استخدام مباشر فقط)، تقريبية.
- أي لون أو مقاس خام يُكتب فقط تحت `src/design/system` (حارس `design-guard.mjs`).
- نسخ يدوية متبقية (سقف الحارس الحالي): انظر الحقل `total` في `scripts/template-guard-baseline.json`.
