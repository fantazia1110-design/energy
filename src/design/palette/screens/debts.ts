/**
 * عائلة ألوان «الديون» — الديون، تحصيل الديون، تفاصيل التحصيل
 * ---------------------------------------------------------------------------
 * 3 لوحة كانت في 3 ملفًا منفصلًا، مجمَّعة هنا بدون
 * أي تغيير في الأسماء أو القيم. المصدر الوحيد للقيم الخام هو P المولَّد من
 * توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { CORE_COLORS_W } from '../../palette-core';

/* ═════════ dbv-palette.ts ═════════ */
/* Debts view (DebtsView.tsx) — المصدر الوحيد لألوان src/components/sections/views/DebtsView.tsx */

export const DBV_COLORS = {
  amber500: CORE_COLORS_W.amber500,
  amber600: CORE_COLORS_W.amber600,
  blue400: CORE_COLORS_W.blue400,
  blue600: CORE_COLORS_W.blue600,
  green600: CORE_COLORS_W.green600,
  green700: CORE_COLORS_W.green700,
  orange400: CORE_COLORS_W.orange400,
  orange600: CORE_COLORS_W.orange600,
  pink100: CORE_COLORS_W.pink100,
  red400: CORE_COLORS_W.red400,
  red600: CORE_COLORS_W.red600,
  red700: CORE_COLORS_W.red700,
  rose300: CORE_COLORS_W.rose300,
  rose600: CORE_COLORS_W.rose600,
  sky600: CORE_COLORS_W.sky600,
  sky700: CORE_COLORS_W.sky700,
};

/* ═════════ dbc-palette.ts ═════════ */
/* Debts collect view (DebtsCollectView.tsx) — المصدر الوحيد لألوان src/components/sections/views/DebtsCollectView.tsx */

export const DBC_COLORS = {
  amber400: CORE_COLORS_W.amber400,
  amber500: CORE_COLORS_W.amber500,
  amber600: CORE_COLORS_W.amber600,
  green400: CORE_COLORS_W.green400,
  green600: CORE_COLORS_W.green600,
  green700: CORE_COLORS_W.green700,
  pink100: CORE_COLORS_W.pink100,
  red400: CORE_COLORS_W.red400,
  red600: CORE_COLORS_W.red600,
  red700: CORE_COLORS_W.red700,
  rose600: CORE_COLORS_W.rose600,
  sky600: CORE_COLORS_W.sky600,
  sky700: CORE_COLORS_W.sky700,
  slate500: CORE_COLORS_W.slate500,
  slate600: CORE_COLORS_W.slate600,
  violet400: CORE_COLORS_W.violet400,
  violet600: CORE_COLORS_W.violet600,
};

/* ═════════ dcv-palette.ts ═════════ */
/* Debts collect detail (DebtsCollectDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/DebtsCollectDetailView.tsx */

export const DCV_COLORS = {
  amber500: CORE_COLORS_W.amber500,
  amber600: CORE_COLORS_W.amber600,
  green600: CORE_COLORS_W.green600,
  green700: CORE_COLORS_W.green700,
  red500: CORE_COLORS_W.red500,
  red600: CORE_COLORS_W.red600,
  red700: CORE_COLORS_W.red700,
  rose600: CORE_COLORS_W.rose600,
  sky600: CORE_COLORS_W.sky600,
  sky700: CORE_COLORS_W.sky700,
  slate500: CORE_COLORS_W.slate500,
  slate600: CORE_COLORS_W.slate600,
};
