/**
 * عائلة ألوان «المواد الخام» — المواد الخام، أسعارها، قوائمها، نموذجها
 * ---------------------------------------------------------------------------
 * 4 لوحات كانت في 4 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { P } from '../../system/palette';
import { SHARED_COLORS } from '../shared';

/* ═════════ rmp-palette.ts ═════════ */
/* Raw material prices view (RawMaterialPricesView.tsx) — المصدر الوحيد لألوان src/components/sections/views/RawMaterialPricesView.tsx */

export const RMP_COLORS = {
  black: SHARED_COLORS.black,
  blue500: SHARED_COLORS.blue500,
  blue600: SHARED_COLORS.blue600,
  blue700: SHARED_COLORS.blue700,
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
};

/* ═════════ rmpl-palette.ts ═════════ */
/* Raw material prices list (RawMaterialPricesListView.tsx) — المصدر الوحيد لألوان src/components/sections/views/RawMaterialPricesListView.tsx */

export const RMPL_COLORS = {
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  cyan400: SHARED_COLORS.cyan400,
  cyan600: SHARED_COLORS.cyan600,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
};

/* ═════════ rmf-palette.ts ═════════ */
/**
 * لوحة ألوان «نموذج المادة الخام» — مصدر واحد للقيم الخام المستخدمة في
 * الحساب البرمجي للدرجات (lightenColor) وقوائم عائلات الألوان.
 * القيم نفسها تُعرَّف كـ CSS tokens في src/design/palette.css للاستخدام في الأنماط.
 */

export const RMF_COLORS = {
  black: SHARED_COLORS.black,
  blue50: P['eff6ff'],
  blue100: SHARED_COLORS.blue100,
  blue300: SHARED_COLORS.blue300,
  blue400: SHARED_COLORS.blue400,
  blue500: SHARED_COLORS.blue500,
  blue600: SHARED_COLORS.blue600,
  blue700: SHARED_COLORS.blue700,
  blue900: P['1e3a8a'],
  indigo100: SHARED_COLORS.indigo100,
  indigo300: SHARED_COLORS.indigo300,
  indigo400: SHARED_COLORS.indigo400,
  indigo500: SHARED_COLORS.indigo500,
  indigo600: SHARED_COLORS.indigo600,
  indigo700: SHARED_COLORS.indigo700,
  indigo900: P['312e81'],
  violet100: SHARED_COLORS.violet100,
  violet300: SHARED_COLORS.violet300,
  violet400: SHARED_COLORS.violet400,
  violet500: SHARED_COLORS.violet500,
  violet600: SHARED_COLORS.violet600,
  violet700: SHARED_COLORS.violet700,
  violet900: SHARED_COLORS.violet900,
  cyan100: P['cffafe'],
  cyan300: SHARED_COLORS.cyan300,
  cyan400: SHARED_COLORS.cyan400,
  cyan500: SHARED_COLORS.cyan500,
  cyan600: SHARED_COLORS.cyan600,
  cyan700: SHARED_COLORS.cyan700,
  cyan800: P['155e75'],
  green100: P['dcfce7'],
  green300: SHARED_COLORS.green300,
  green400: SHARED_COLORS.green400,
  green500: SHARED_COLORS.green500,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  green900: SHARED_COLORS.green900,
  yellow100: P['fef9c3'],
  yellow300: SHARED_COLORS.yellow300,
  yellow400: SHARED_COLORS.yellow400,
  yellow500: SHARED_COLORS.yellow500,
  yellow600: SHARED_COLORS.yellow600,
  yellow700: SHARED_COLORS.yellow700,
  yellow900: P['713f12'],
  orange100: SHARED_COLORS.orange100,
  orange300: SHARED_COLORS.orange300,
  orange400: SHARED_COLORS.orange400,
  orange500: SHARED_COLORS.orange500,
  orange600: SHARED_COLORS.orange600,
  orange700: SHARED_COLORS.orange700,
  orange900: P['7c2d12'],
  red200: SHARED_COLORS.red200,
  red300: SHARED_COLORS.red300,
  red400: SHARED_COLORS.red400,
  red500: SHARED_COLORS.red500,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  red900: SHARED_COLORS.red900,
  pink100: SHARED_COLORS.pink100,
  pink300: SHARED_COLORS.pink300,
  pink400: SHARED_COLORS.pink400,
  pink500: SHARED_COLORS.pink500,
  pink600: SHARED_COLORS.pink600,
  pink700: SHARED_COLORS.pink700,
  pink900: P['831843'],
  fuchsia100: P['fae8ff'],
  fuchsia300: P['f0abfc'],
  fuchsia400: SHARED_COLORS.fuchsia400,
  fuchsia500: SHARED_COLORS.fuchsia500,
  fuchsia600: SHARED_COLORS.fuchsia600,
  fuchsia700: SHARED_COLORS.fuchsia700,
  fuchsia900: P['701a75'],
  amber600: SHARED_COLORS.amber600,
  slate100: P['f1f5f9'],
  slate300: SHARED_COLORS.slate300,
  slate400: SHARED_COLORS.slate400,
  slate500: SHARED_COLORS.slate500,
  slate600: SHARED_COLORS.slate600,
  slate700: SHARED_COLORS.slate700,
  slate900: SHARED_COLORS.slate900,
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
  black: SHARED_COLORS.black,
  blue400: SHARED_COLORS.blue400,
  blue500: SHARED_COLORS.blue500,
  blue600: SHARED_COLORS.blue600,
  blue700: SHARED_COLORS.blue700,
  red100: SHARED_COLORS.red100,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  slate400: SHARED_COLORS.slate400,
  slate600: SHARED_COLORS.slate600,
  teal400: SHARED_COLORS.teal400,
  teal600: SHARED_COLORS.teal600,
  violet400: SHARED_COLORS.violet400,
  violet800: SHARED_COLORS.violet800,
};
