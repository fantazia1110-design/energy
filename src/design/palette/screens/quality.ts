/**
 * عائلة ألوان «الجودة» — مراقبة الجودة ومخزنها
 * ---------------------------------------------------------------------------
 * لوحتان كانتا في ملفين مستقلين، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { P } from '../../system/palette';
import { SHARED_COLORS } from '../shared';

/* ═════════ qm-palette.ts ═════════ */
/* Quality meta (quality-meta.tsx) — المصدر الوحيد لألوان src/design/quality/quality-meta.tsx */

export const QM_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber500: SHARED_COLORS.amber500,
  amber600: SHARED_COLORS.amber600,
  blue300: SHARED_COLORS.blue300,
  blue400: SHARED_COLORS.blue400,
  blue500: SHARED_COLORS.blue500,
  blue600: SHARED_COLORS.blue600,
  blue700: SHARED_COLORS.blue700,
  cd98200: P['d98200'],
  cffd24a: P['ffd24a'],
  cfff7d1: P['fff7d1'],
  cyan300: SHARED_COLORS.cyan300,
  cyan400: SHARED_COLORS.cyan400,
  cyan500: SHARED_COLORS.cyan500,
  cyan600: SHARED_COLORS.cyan600,
  cyan700: SHARED_COLORS.cyan700,
  emerald300: P['6ee7b7'],
  emerald400: SHARED_COLORS.emerald400,
  emerald500: SHARED_COLORS.emerald500,
  emerald600: SHARED_COLORS.emerald600,
  emerald700: SHARED_COLORS.emerald700,
  indigo300: SHARED_COLORS.indigo300,
  indigo400: SHARED_COLORS.indigo400,
  indigo500: SHARED_COLORS.indigo500,
  indigo600: SHARED_COLORS.indigo600,
  indigo700: SHARED_COLORS.indigo700,
  orange400: SHARED_COLORS.orange400,
  orange600: SHARED_COLORS.orange600,
  pink300: SHARED_COLORS.pink300,
  pink400: SHARED_COLORS.pink400,
  pink500: SHARED_COLORS.pink500,
  pink600: SHARED_COLORS.pink600,
  pink700: SHARED_COLORS.pink700,
  red200: P['fecaca'],
  red400: SHARED_COLORS.red400,
  red500: SHARED_COLORS.red500,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  slate300: SHARED_COLORS.slate300,
  slate400: SHARED_COLORS.slate400,
  slate500: SHARED_COLORS.slate500,
  slate600: SHARED_COLORS.slate600,
  slate700: SHARED_COLORS.slate700,
  violet400: SHARED_COLORS.violet400,
  violet500: SHARED_COLORS.violet500,
  violet600: SHARED_COLORS.violet600,
  violet700: SHARED_COLORS.violet700,
  violet800: SHARED_COLORS.violet800,
  yellow300: SHARED_COLORS.yellow300,
  yellow500: SHARED_COLORS.yellow500,
  yellow600: SHARED_COLORS.yellow600,
  yellow700: SHARED_COLORS.yellow700,
  yellow800: P['854d0e'],
};

/* ═════════ qs-palette.ts ═════════ */
/* Quality store (quality-store.ts) — المصدر الوحيد لألوان src/lib/quality-store.ts */

export const QS_COLORS = {
  amber200: SHARED_COLORS.amber200,
  amber500: SHARED_COLORS.amber500,
  blue300: SHARED_COLORS.blue300,
  blue600: SHARED_COLORS.blue600,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
};
