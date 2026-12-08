/**
 * عائلة ألوان «المصروفات» — المصروفات ونموذج المصروف
 * ---------------------------------------------------------------------------
 * 2 لوحة كانت في 2 ملفًا منفصلًا، مجمَّعة هنا بدون
 * أي تغيير في الأسماء أو القيم. المصدر الوحيد للقيم الخام هو P المولَّد من
 * توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { P } from '../../system/palette';
import { CORE_COLORS_W } from '../../palette-core';

/* ═════════ expv-palette.ts ═════════ */
/* Expenses view (ExpensesView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ExpensesView.tsx */

export const EXPV_COLORS = {
  black: P['000000'],
  sky600: CORE_COLORS_W.sky600,
  sky700: CORE_COLORS_W.sky700,
};

/* ═════════ exf-palette.ts ═════════ */
/* Expense form (ExpenseForm.tsx) — المصدر الوحيد لألوان src/components/sections/views/ExpenseForm.tsx */

export const EXF_COLORS = {
  amber200: CORE_COLORS_W.amber200,
  amber400: CORE_COLORS_W.amber400,
  amber50: CORE_COLORS_W.amber50,
  blue500: CORE_COLORS_W.blue500,
  green600: CORE_COLORS_W.green600,
  orange500: CORE_COLORS_W.orange500,
  pink500: CORE_COLORS_W.pink500,
  slate500: CORE_COLORS_W.slate500,
  violet500: CORE_COLORS_W.violet500,
  yellow500: CORE_COLORS_W.yellow500,
  yellow600: CORE_COLORS_W.yellow600,
};
