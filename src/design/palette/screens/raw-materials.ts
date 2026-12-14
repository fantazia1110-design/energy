/**
 * عائلة ألوان «المواد الخام» — المواد الخام، أسعارها، قوائمها، نموذجها
 * ---------------------------------------------------------------------------
 * 4 لوحات كانت في 4 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * المصدر الوحيد للقيم الخام: P المولَّد من توكنات --p-* في
 * src/design/styles/01-tokens.css — ممنوع كتابة hex هنا، ولا قاموس أسماء وسيط.
 */
import { P } from '../../system/palette';

/* ═════════ rmp-palette.ts ═════════ */
/* Raw material prices view (RawMaterialPricesView.tsx) — المصدر الوحيد لألوان src/components/sections/views/RawMaterialPricesView.tsx */

export const RMP_COLORS = {
  black: P['000000'],
  blue500: P['3b82f6'],
  blue600: P['2563eb'],
  blue700: P['1d4ed8'],
  red100: P['fee2e2'],
  red600: P['dc2626'],
};

/* ═════════ rmpl-palette.ts ═════════ */
/* Raw material prices list (RawMaterialPricesListView.tsx) — المصدر الوحيد لألوان src/components/sections/views/RawMaterialPricesListView.tsx */

export const RMPL_COLORS = {
  blue400: P['60a5fa'],
  blue600: P['2563eb'],
  cyan400: P['22d3ee'],
  cyan600: P['0891b2'],
  violet400: P['a78bfa'],
  violet600: P['7c3aed'],
};

/* ═════════ rmf-palette.ts ═════════ */
/**
 * لوحة ألوان «نموذج المادة الخام» — مصدر واحد للقيم الخام المستخدمة في
 * الحساب البرمجي للدرجات (lightenColor) وقوائم عائلات الألوان.
 * القيم نفسها تُعرَّف كـ CSS tokens في src/design/palette.css للاستخدام في الأنماط.
 */

export const RMF_COLORS = {
  black: P['000000'],
  blue50: P['eff6ff'],
  blue100: P['dbeafe'],
  blue300: P['93c5fd'],
  blue400: P['60a5fa'],
  blue500: P['3b82f6'],
  blue600: P['2563eb'],
  blue700: P['1d4ed8'],
  blue900: P['1e3a8a'],
  indigo100: P['e0e7ff'],
  indigo300: P['a5b4fc'],
  indigo400: P['818cf8'],
  indigo500: P['6366f1'],
  indigo600: P['4f46e5'],
  indigo700: P['4338ca'],
  indigo900: P['312e81'],
  violet100: P['ede9fe'],
  violet300: P['c4b5fd'],
  violet400: P['a78bfa'],
  violet500: P['8b5cf6'],
  violet600: P['7c3aed'],
  violet700: P['6d28d9'],
  violet900: P['4c1d95'],
  cyan100: P['cffafe'],
  cyan300: P['67e8f9'],
  cyan400: P['22d3ee'],
  cyan500: P['06b6d4'],
  cyan600: P['0891b2'],
  cyan700: P['0e7490'],
  cyan800: P['155e75'],
  green100: P['dcfce7'],
  green300: P['86efac'],
  green400: P['4ade80'],
  green500: P['22c55e'],
  green600: P['16a34a'],
  green700: P['15803d'],
  green900: P['14532d'],
  yellow100: P['fef9c3'],
  yellow300: P['fde047'],
  yellow400: P['facc15'],
  yellow500: P['eab308'],
  yellow600: P['ca8a04'],
  yellow700: P['a16207'],
  yellow900: P['713f12'],
  orange100: P['ffedd5'],
  orange300: P['fdba74'],
  orange400: P['fb923c'],
  orange500: P['f97316'],
  orange600: P['ea580c'],
  orange700: P['c2410c'],
  orange900: P['7c2d12'],
  red200: P['fee2e2'],
  red300: P['fca5a5'],
  red400: P['f87171'],
  red500: P['ef4444'],
  red600: P['dc2626'],
  red700: P['b91c1c'],
  red900: P['7f1d1d'],
  pink100: P['fce7f3'],
  pink300: P['f9a8d4'],
  pink400: P['f472b6'],
  pink500: P['ec4899'],
  pink600: P['db2777'],
  pink700: P['be185d'],
  pink900: P['831843'],
  fuchsia100: P['fae8ff'],
  fuchsia300: P['f0abfc'],
  fuchsia400: P['e879f9'],
  fuchsia500: P['d946ef'],
  fuchsia600: P['c026d3'],
  fuchsia700: P['a21caf'],
  fuchsia900: P['701a75'],
  amber600: P['d97706'],
  slate100: P['f1f5f9'],
  slate300: P['cbd5e1'],
  slate400: P['94a3b8'],
  slate500: P['64748b'],
  slate600: P['475569'],
  slate700: P['334155'],
  slate900: P['0f172a'],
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
  blue400: P['60a5fa'],
  blue500: P['3b82f6'],
  blue600: P['2563eb'],
  blue700: P['1d4ed8'],
  red100: P['fee2e2'],
  red400: P['f87171'],
  red600: P['dc2626'],
  red700: P['b91c1c'],
  slate400: P['94a3b8'],
  slate600: P['475569'],
  teal400: P['2dd4bf'],
  teal600: P['0d9488'],
  violet400: P['a78bfa'],
  violet800: P['5b21b6'],
};
