/**
 * عائلة ألوان «الديون» — الديون، تحصيل الديون، تفاصيل التحصيل
 * ---------------------------------------------------------------------------
 * 3 لوحات كانت في 3 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { P } from '../../system/palette';
import { SHARED_COLORS } from '../shared';

/* ═════════ dbv-palette.ts ═════════ */
/* Debts view (DebtsView.tsx) — المصدر الوحيد لألوان src/components/sections/views/DebtsView.tsx */

export const DBV_COLORS = {
  amber500: SHARED_COLORS.amber500,
  amber600: SHARED_COLORS.amber600,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  orange400: SHARED_COLORS.orange400,
  orange600: SHARED_COLORS.orange600,
  pink100: SHARED_COLORS.pink100,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  rose300: P['fda4af'],
  rose600: SHARED_COLORS.rose600,
  sky600: SHARED_COLORS.sky600,
  sky700: SHARED_COLORS.sky700,
};

/* ═════════ dbc-palette.ts ═════════ */
/* Debts collect view (DebtsCollectView.tsx) — المصدر الوحيد لألوان src/components/sections/views/DebtsCollectView.tsx */

export const DBC_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber500: SHARED_COLORS.amber500,
  amber600: SHARED_COLORS.amber600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  pink100: SHARED_COLORS.pink100,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  rose600: SHARED_COLORS.rose600,
  sky600: SHARED_COLORS.sky600,
  sky700: SHARED_COLORS.sky700,
  slate500: SHARED_COLORS.slate500,
  slate600: SHARED_COLORS.slate600,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
};

/* ═════════ dcv-palette.ts ═════════ */
/* Debts collect detail (DebtsCollectDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/DebtsCollectDetailView.tsx */

export const DCV_COLORS = {
  amber500: SHARED_COLORS.amber500,
  amber600: SHARED_COLORS.amber600,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  red500: SHARED_COLORS.red500,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  rose600: SHARED_COLORS.rose600,
  sky600: SHARED_COLORS.sky600,
  sky700: SHARED_COLORS.sky700,
  slate500: SHARED_COLORS.slate500,
  slate600: SHARED_COLORS.slate600,
};
