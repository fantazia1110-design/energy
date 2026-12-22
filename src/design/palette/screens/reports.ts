/**
 * عائلة ألوان «التقارير» — التقارير وتفاصيل التقرير
 * ---------------------------------------------------------------------------
 * لوحتان كانتا في ملفين مستقلين، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { SHARED_COLORS } from '../shared';

/* ═════════ rpv-palette.ts ═════════ */
/* Reports view (ReportsView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ReportsView.tsx */

export const RPV_COLORS = {
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  red400: SHARED_COLORS.red400,
  red500: SHARED_COLORS.red500,
  red600: SHARED_COLORS.red600,
};

/* ═════════ rdv-palette.ts ═════════ */
/* Report detail view (ReportDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ReportDetailView.tsx */

export const RDV_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  cyan400: SHARED_COLORS.cyan400,
  cyan600: SHARED_COLORS.cyan600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
};
