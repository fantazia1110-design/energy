/**
 * عائلة ألوان «المصروفات» — المصروفات ونموذج المصروف
 * ---------------------------------------------------------------------------
 * لوحتان كانتا في ملفين مستقلين، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * المصدر الوحيد للقيم الخام: P المولَّد من توكنات --p-* في
 * src/design/styles/01-tokens.css — ممنوع كتابة hex هنا، ولا قاموس أسماء وسيط.
 */
import { P } from '../../system/palette';

/* ═════════ expv-palette.ts ═════════ */
/* Expenses view (ExpensesView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ExpensesView.tsx */

export const EXPV_COLORS = {
  black: P['000000'],
  sky600: P['0284c7'],
  sky700: P['0369a1'],
};

/* ═════════ exf-palette.ts ═════════ */
/* Expense form (ExpenseForm.tsx) — المصدر الوحيد لألوان src/components/sections/views/ExpenseForm.tsx */

export const EXF_COLORS = {
  amber200: P['fde68a'],
  amber400: P['fbbf24'],
  amber50: P['fffbeb'],
  blue500: P['3b82f6'],
  green600: P['16a34a'],
  orange500: P['f97316'],
  pink500: P['ec4899'],
  slate500: P['64748b'],
  violet500: P['8b5cf6'],
  yellow500: P['eab308'],
  yellow600: P['ca8a04'],
};
