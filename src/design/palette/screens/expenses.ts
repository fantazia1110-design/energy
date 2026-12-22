/**
 * عائلة ألوان «المصروفات» — المصروفات ونموذج المصروف
 * ---------------------------------------------------------------------------
 * لوحتان كانتا في ملفين مستقلين، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { SHARED_COLORS } from '../shared';

/* ═════════ expv-palette.ts ═════════ */
/* Expenses view (ExpensesView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ExpensesView.tsx */

export const EXPV_COLORS = {
  black: SHARED_COLORS.black,
  sky600: SHARED_COLORS.sky600,
  sky700: SHARED_COLORS.sky700,
};

/* ═════════ exf-palette.ts ═════════ */
/* Expense form (ExpenseForm.tsx) — المصدر الوحيد لألوان src/components/sections/views/ExpenseForm.tsx */

export const EXF_COLORS = {
  amber200: SHARED_COLORS.amber200,
  amber400: SHARED_COLORS.amber400,
  amber50: SHARED_COLORS.amber50,
  blue500: SHARED_COLORS.blue500,
  green600: SHARED_COLORS.green600,
  orange500: SHARED_COLORS.orange500,
  pink500: SHARED_COLORS.pink500,
  slate500: SHARED_COLORS.slate500,
  violet500: SHARED_COLORS.violet500,
  yellow500: SHARED_COLORS.yellow500,
  yellow600: SHARED_COLORS.yellow600,
};
