/**
 * عائلة ألوان «الجودة» — مراقبة الجودة ومخزنها
 * ---------------------------------------------------------------------------
 * 2 لوحة كانت في 2 ملفًا منفصلًا، مجمَّعة هنا بدون
 * أي تغيير في الأسماء أو القيم. المصدر الوحيد للقيم الخام هو P المولَّد من
 * توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { P } from '../../system/palette';
import { CORE_COLORS_W } from '../../palette-core';

/* ═════════ qm-palette.ts ═════════ */
/* Quality meta (quality-meta.tsx) — المصدر الوحيد لألوان src/design/quality/quality-meta.tsx */

export const QM_COLORS = {
  amber400: CORE_COLORS_W.amber400,
  amber500: CORE_COLORS_W.amber500,
  amber600: CORE_COLORS_W.amber600,
  blue300: CORE_COLORS_W.blue300,
  blue400: CORE_COLORS_W.blue400,
  blue500: CORE_COLORS_W.blue500,
  blue600: CORE_COLORS_W.blue600,
  blue700: CORE_COLORS_W.blue700,
  cd98200: P['d98200'],
  cffd24a: P['ffd24a'],
  cfff7d1: P['fff7d1'],
  cyan300: CORE_COLORS_W.cyan300,
  cyan400: CORE_COLORS_W.cyan400,
  cyan500: CORE_COLORS_W.cyan500,
  cyan600: CORE_COLORS_W.cyan600,
  cyan700: CORE_COLORS_W.cyan700,
  emerald300: CORE_COLORS_W.emerald300,
  emerald400: CORE_COLORS_W.emerald400,
  emerald500: CORE_COLORS_W.emerald500,
  emerald600: CORE_COLORS_W.emerald600,
  emerald700: CORE_COLORS_W.emerald700,
  indigo300: CORE_COLORS_W.indigo300,
  indigo400: CORE_COLORS_W.indigo400,
  indigo500: CORE_COLORS_W.indigo500,
  indigo600: CORE_COLORS_W.indigo600,
  indigo700: CORE_COLORS_W.indigo700,
  orange400: CORE_COLORS_W.orange400,
  orange600: CORE_COLORS_W.orange600,
  pink300: CORE_COLORS_W.pink300,
  pink400: CORE_COLORS_W.pink400,
  pink500: CORE_COLORS_W.pink500,
  pink600: CORE_COLORS_W.pink600,
  pink700: CORE_COLORS_W.pink700,
  red200: P['fecaca'],
  red400: CORE_COLORS_W.red400,
  red500: CORE_COLORS_W.red500,
  red600: CORE_COLORS_W.red600,
  red700: CORE_COLORS_W.red700,
  slate300: CORE_COLORS_W.slate300,
  slate400: CORE_COLORS_W.slate400,
  slate500: CORE_COLORS_W.slate500,
  slate600: CORE_COLORS_W.slate600,
  slate700: CORE_COLORS_W.slate700,
  violet400: CORE_COLORS_W.violet400,
  violet500: CORE_COLORS_W.violet500,
  violet600: CORE_COLORS_W.violet600,
  violet700: CORE_COLORS_W.violet700,
  violet800: CORE_COLORS_W.violet800,
  yellow300: CORE_COLORS_W.yellow300,
  yellow500: CORE_COLORS_W.yellow500,
  yellow600: CORE_COLORS_W.yellow600,
  yellow700: CORE_COLORS_W.yellow700,
  yellow800: CORE_COLORS_W.yellow800,
};

/* ═════════ qs-palette.ts ═════════ */
/* Quality store (quality-store.ts) — المصدر الوحيد لألوان src/lib/quality-store.ts */

export const QS_COLORS = {
  amber200: CORE_COLORS_W.amber200,
  amber500: CORE_COLORS_W.amber500,
  blue300: CORE_COLORS_W.blue300,
  blue600: CORE_COLORS_W.blue600,
  violet400: CORE_COLORS_W.violet400,
  violet600: CORE_COLORS_W.violet600,
};
