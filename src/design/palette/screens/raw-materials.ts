/**
 * عائلة ألوان «المواد الخام» — المواد الخام، أسعارها، قوائمها، نموذجها
 * ---------------------------------------------------------------------------
 * 4 لوحة كانت في 4 ملفًا منفصلًا، مجمَّعة هنا بدون
 * أي تغيير في الأسماء أو القيم. المصدر الوحيد للقيم الخام هو P المولَّد من
 * توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { P } from '../../system/palette';
import { CORE_COLORS, CORE_COLORS_W } from '../../palette-core';

/* ═════════ rmp-palette.ts ═════════ */
/* Raw material prices view (RawMaterialPricesView.tsx) — المصدر الوحيد لألوان src/components/sections/views/RawMaterialPricesView.tsx */

export const RMP_COLORS = {
  black: P['000000'],
  blue500: CORE_COLORS_W.blue500,
  blue600: CORE_COLORS_W.blue600,
  blue700: CORE_COLORS_W.blue700,
  red100: CORE_COLORS_W.red100,
  red600: CORE_COLORS_W.red600,
};

/* ═════════ rmpl-palette.ts ═════════ */
/* Raw material prices list (RawMaterialPricesListView.tsx) — المصدر الوحيد لألوان src/components/sections/views/RawMaterialPricesListView.tsx */

export const RMPL_COLORS = {
  blue400: CORE_COLORS_W.blue400,
  blue600: CORE_COLORS_W.blue600,
  cyan400: CORE_COLORS_W.cyan400,
  cyan600: CORE_COLORS_W.cyan600,
  violet400: CORE_COLORS_W.violet400,
  violet600: CORE_COLORS_W.violet600,
};

/* ═════════ rmf-palette.ts ═════════ */
/**
 * لوحة ألوان «نموذج المادة الخام» — مصدر واحد للقيم الخام المستخدمة في
 * الحساب البرمجي للدرجات (lightenColor) وقوائم عائلات الألوان.
 * القيم نفسها تُعرَّف كـ CSS tokens في src/design/palette.css للاستخدام في الأنماط.
 */

export const RMF_COLORS = {
  black: P['000000'],
  blue50: CORE_COLORS.blue50,
  blue100: CORE_COLORS.blue100,
  blue300: CORE_COLORS.blue300,
  blue400: CORE_COLORS.blue400,
  blue500: CORE_COLORS.blue500,
  blue600: CORE_COLORS.blue600,
  blue700: CORE_COLORS.blue700,
  blue900: CORE_COLORS.blue900,
  indigo100: CORE_COLORS.indigo100,
  indigo300: CORE_COLORS.indigo300,
  indigo400: CORE_COLORS.indigo400,
  indigo500: CORE_COLORS.indigo500,
  indigo600: CORE_COLORS.indigo600,
  indigo700: CORE_COLORS.indigo700,
  indigo900: CORE_COLORS.indigo900,
  violet100: CORE_COLORS.violet100,
  violet300: CORE_COLORS.violet300,
  violet400: CORE_COLORS.violet400,
  violet500: CORE_COLORS.violet500,
  violet600: CORE_COLORS.violet600,
  violet700: CORE_COLORS.violet700,
  violet900: CORE_COLORS.violet900,
  cyan100: CORE_COLORS.cyan100,
  cyan300: CORE_COLORS.cyan300,
  cyan400: CORE_COLORS.cyan400,
  cyan500: CORE_COLORS.cyan500,
  cyan600: CORE_COLORS.cyan600,
  cyan700: CORE_COLORS.cyan700,
  cyan800: CORE_COLORS.cyan800,
  green100: CORE_COLORS.green100,
  green300: CORE_COLORS.green300,
  green400: CORE_COLORS.green400,
  green500: CORE_COLORS.green500,
  green600: CORE_COLORS.green600,
  green700: CORE_COLORS.green700,
  green900: CORE_COLORS.green900,
  yellow100: CORE_COLORS.yellow100,
  yellow300: CORE_COLORS.yellow300,
  yellow400: CORE_COLORS.yellow400,
  yellow500: CORE_COLORS.yellow500,
  yellow600: CORE_COLORS.yellow600,
  yellow700: CORE_COLORS.yellow700,
  yellow900: CORE_COLORS.yellow900,
  orange100: CORE_COLORS.orange100,
  orange300: CORE_COLORS.orange300,
  orange400: CORE_COLORS.orange400,
  orange500: CORE_COLORS.orange500,
  orange600: CORE_COLORS.orange600,
  orange700: CORE_COLORS.orange700,
  orange900: CORE_COLORS.orange900,
  red200: CORE_COLORS.red200,
  red300: CORE_COLORS.red300,
  red400: CORE_COLORS.red400,
  red500: CORE_COLORS.red500,
  red600: CORE_COLORS.red600,
  red700: CORE_COLORS.red700,
  red900: CORE_COLORS.red900,
  pink100: CORE_COLORS.pink100,
  pink300: CORE_COLORS.pink300,
  pink400: CORE_COLORS.pink400,
  pink500: CORE_COLORS.pink500,
  pink600: CORE_COLORS.pink600,
  pink700: CORE_COLORS.pink700,
  pink900: CORE_COLORS.pink900,
  fuchsia100: CORE_COLORS.fuchsia100,
  fuchsia300: CORE_COLORS.fuchsia300,
  fuchsia400: CORE_COLORS.fuchsia400,
  fuchsia500: CORE_COLORS.fuchsia500,
  fuchsia600: CORE_COLORS.fuchsia600,
  fuchsia700: CORE_COLORS.fuchsia700,
  fuchsia900: CORE_COLORS.fuchsia900,
  amber600: CORE_COLORS.amber600,
  slate100: CORE_COLORS.slate100,
  slate300: CORE_COLORS.slate300,
  slate400: CORE_COLORS.slate400,
  slate500: CORE_COLORS.slate500,
  slate600: CORE_COLORS.slate600,
  slate700: CORE_COLORS.slate700,
  slate900: CORE_COLORS.slate900,
} as const;

export const RMF_CATEGORY_COLORS = [
  RMF_COLORS.blue600, RMF_COLORS.red600, RMF_COLORS.green600, RMF_COLORS.amber600,
  RMF_COLORS.violet600, RMF_COLORS.cyan600, RMF_COLORS.fuchsia600, RMF_COLORS.orange600,
];

export const RMF_CAT_COLOR_FAMILIES: { name: string; shades: string[] }[] = [
  { name: 'أزرق', shades: [RMF_COLORS.blue100, RMF_COLORS.blue300, RMF_COLORS.blue400, RMF_COLORS.blue500, RMF_COLORS.blue600, RMF_COLORS.blue700, RMF_COLORS.blue900] },
  { name: 'بنفسجي', shades: [RMF_COLORS.violet100, RMF_COLORS.violet300, RMF_COLORS.violet400, RMF_COLORS.violet500, RMF_COLORS.violet600, RMF_COLORS.violet700, RMF_COLORS.violet900] },
  { name: 'نيلي', shades: [RMF_COLORS.indigo100, RMF_COLORS.indigo300, RMF_COLORS.indigo400, RMF_COLORS.indigo500, RMF_COLORS.indigo600, RMF_COLORS.indigo700, RMF_COLORS.indigo900] },
  { name: 'سماوي', shades: [RMF_COLORS.cyan100, RMF_COLORS.cyan300, RMF_COLORS.cyan400, RMF_COLORS.cyan500, RMF_COLORS.cyan600, RMF_COLORS.cyan700, RMF_COLORS.cyan800] },
  { name: 'أخضر', shades: [RMF_COLORS.green100, RMF_COLORS.green300, RMF_COLORS.green400, RMF_COLORS.green500, RMF_COLORS.green600, RMF_COLORS.green700, RMF_COLORS.green900] },
  { name: 'ليموني', shades: [RMF_COLORS.yellow100, RMF_COLORS.yellow300, RMF_COLORS.yellow400, RMF_COLORS.yellow500, RMF_COLORS.yellow600, RMF_COLORS.yellow700, RMF_COLORS.yellow900] },
  { name: 'برتقالي', shades: [RMF_COLORS.orange100, RMF_COLORS.orange300, RMF_COLORS.orange400, RMF_COLORS.orange500, RMF_COLORS.orange600, RMF_COLORS.orange700, RMF_COLORS.orange900] },
  { name: 'أحمر', shades: [RMF_COLORS.red200, RMF_COLORS.red300, RMF_COLORS.red400, RMF_COLORS.red500, RMF_COLORS.red600, RMF_COLORS.red700, RMF_COLORS.red900] },
  { name: 'وردي', shades: [RMF_COLORS.pink100, RMF_COLORS.pink300, RMF_COLORS.pink400, RMF_COLORS.pink500, RMF_COLORS.pink600, RMF_COLORS.pink700, RMF_COLORS.pink900] },
  { name: 'بمبي', shades: [RMF_COLORS.fuchsia100, RMF_COLORS.fuchsia300, RMF_COLORS.fuchsia400, RMF_COLORS.fuchsia500, RMF_COLORS.fuchsia600, RMF_COLORS.fuchsia700, RMF_COLORS.fuchsia900] },
  { name: 'رمادي', shades: [RMF_COLORS.slate100, RMF_COLORS.slate300, RMF_COLORS.slate400, RMF_COLORS.slate500, RMF_COLORS.slate600, RMF_COLORS.slate700, RMF_COLORS.slate900] },
];

/** هوية نموذج وحدات القياس — أزرق مطابق لشاشة الإعدادات */
export const RMF_UNIT_SC = {
  main: RMF_COLORS.blue500,
  deep: RMF_COLORS.blue700,
  bright: RMF_COLORS.blue400,
  light: RMF_COLORS.blue50,
  softer: RMF_COLORS.blue100,
  soft: RMF_COLORS.blue300,
  subtle: RMF_COLORS.blue500,
} as const;

export const RMF_UNIT_CATEGORY_COLORS = {
  weight: { color: RMF_COLORS.blue600, bg: RMF_COLORS.blue50, border: RMF_COLORS.blue300 },
  volume: { color: RMF_COLORS.blue700, bg: RMF_COLORS.blue100, border: RMF_COLORS.blue300 },
  count: { color: RMF_COLORS.blue500, bg: RMF_COLORS.blue50, border: RMF_COLORS.blue300 },
} as const;

/* ═════════ rmv-palette.ts ═════════ */
/* Raw materials view (RawMaterialsView/view.tsx) — المصدر الوحيد لألوان src/components/sections/views/RawMaterialsView/view.tsx */

export const RMV_COLORS = {
  black: P['000000'],
  blue400: CORE_COLORS_W.blue400,
  blue500: CORE_COLORS_W.blue500,
  blue600: CORE_COLORS_W.blue600,
  blue700: CORE_COLORS_W.blue700,
  red100: CORE_COLORS_W.red100,
  red400: CORE_COLORS_W.red400,
  red600: CORE_COLORS_W.red600,
  red700: CORE_COLORS_W.red700,
  slate400: CORE_COLORS_W.slate400,
  slate600: CORE_COLORS_W.slate600,
  teal400: CORE_COLORS_W.teal400,
  teal600: CORE_COLORS_W.teal600,
  violet400: CORE_COLORS_W.violet400,
  violet800: CORE_COLORS_W.violet800,
};
