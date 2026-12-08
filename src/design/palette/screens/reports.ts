/**
 * عائلة ألوان «التقارير» — التقارير وتفاصيل التقرير
 * ---------------------------------------------------------------------------
 * لوحتان كانتا في ملفين مستقلين، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * المصدر الوحيد للقيم الخام: P المولَّد من توكنات --p-* في
 * src/design/styles/01-tokens.css — ممنوع كتابة hex هنا، ولا قاموس أسماء وسيط.
 */
import { P } from '../../system/palette';

/* ═════════ rpv-palette.ts ═════════ */
/* Reports view (ReportsView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ReportsView.tsx */

export const RPV_COLORS = {
  blue400: P['60a5fa'],
  blue600: P['2563eb'],
  green400: P['4ade80'],
  green600: P['16a34a'],
  red400: P['f87171'],
  red500: P['ef4444'],
  red600: P['dc2626'],
};

/* ═════════ rdv-palette.ts ═════════ */
/* Report detail view (ReportDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ReportDetailView.tsx */

export const RDV_COLORS = {
  amber400: P['fbbf24'],
  amber600: P['d97706'],
  blue400: P['60a5fa'],
  blue600: P['2563eb'],
  cyan400: P['22d3ee'],
  cyan600: P['0891b2'],
  green400: P['4ade80'],
  green600: P['16a34a'],
  red400: P['f87171'],
  red600: P['dc2626'],
  violet400: P['a78bfa'],
  violet600: P['7c3aed'],
};
