/**
 * عائلة ألوان «التقارير» — التقارير وتفاصيل التقرير
 * ---------------------------------------------------------------------------
 * 2 لوحة كانت في 2 ملفًا منفصلًا، مجمَّعة هنا بدون
 * أي تغيير في الأسماء أو القيم. المصدر الوحيد للقيم الخام هو P المولَّد من
 * توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { CORE_COLORS_W } from '../../palette-core';

/* ═════════ rpv-palette.ts ═════════ */
/* Reports view (ReportsView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ReportsView.tsx */

export const RPV_COLORS = {
  blue400: CORE_COLORS_W.blue400,
  blue600: CORE_COLORS_W.blue600,
  green400: CORE_COLORS_W.green400,
  green600: CORE_COLORS_W.green600,
  red400: CORE_COLORS_W.red400,
  red500: CORE_COLORS_W.red500,
  red600: CORE_COLORS_W.red600,
};

/* ═════════ rdv-palette.ts ═════════ */
/* Report detail view (ReportDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ReportDetailView.tsx */

export const RDV_COLORS = {
  amber400: CORE_COLORS_W.amber400,
  amber600: CORE_COLORS_W.amber600,
  blue400: CORE_COLORS_W.blue400,
  blue600: CORE_COLORS_W.blue600,
  cyan400: CORE_COLORS_W.cyan400,
  cyan600: CORE_COLORS_W.cyan600,
  green400: CORE_COLORS_W.green400,
  green600: CORE_COLORS_W.green600,
  red400: CORE_COLORS_W.red400,
  red600: CORE_COLORS_W.red600,
  violet400: CORE_COLORS_W.violet400,
  violet600: CORE_COLORS_W.violet600,
};
