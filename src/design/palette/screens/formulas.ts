/**
 * عائلة ألوان «التركيبات والمعامل» — معمل التركيبات، التركيبات، نموذج التركيبة، مخزن التركيبات، قوالب المكونات، تكلفة التشغيل، معالج المعمل، بطاقة الخطوات، منتقي المواد، تسعير المنتج، مدير التصنيفات
 * ---------------------------------------------------------------------------
 * 13 لوحة كانت في 13 ملفًا مستقلًا، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { P } from '../../system/palette';
import { SHARED_COLORS } from '../shared';

/* ═════════ formula-lab-palette.ts ═════════ */
/**
 * FormulaLabView — single JS-side source for raw colour values used in
 * component props (accent objects, gradients, status glows). CSS-side
 * equivalents live in src/design/palette.css (--fl-* family).
 */
export const FORMULA_LAB_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber50: P['fff7ed'],
  amber600: SHARED_COLORS.amber600,
  amberBorder: P['ffd867'],
  amberGlow: P['rgba-217-119-6-0-45'],
  green600: SHARED_COLORS.green600,
  greenGlow: P['rgba-22-163-74-0-45'],
  emerald400: SHARED_COLORS.emerald400,
  emerald600: SHARED_COLORS.emerald600,
  emerald700: SHARED_COLORS.emerald700,
  emerald800: SHARED_COLORS.emerald800,
  blue600: SHARED_COLORS.blue600,
  blueGlow: P['rgba-37-99-235-0-45'],
  blue400: SHARED_COLORS.blue400,
  slate500: SHARED_COLORS.slate500,
  slateGlow: P['rgba-100-116-139-0-45'],
  white: SHARED_COLORS.white,
  violet600: SHARED_COLORS.violet600,
  violet400: SHARED_COLORS.violet400,
  violet700: SHARED_COLORS.violet700,
  violet200: P['c4b5fd'],
  violet50: SHARED_COLORS.violet50,
  violet900: SHARED_COLORS.violet900,
  red600: SHARED_COLORS.red600,
  red400: SHARED_COLORS.red400,
  red700: SHARED_COLORS.red700,
  red800: SHARED_COLORS.red800,
} as const;

/* ═════════ flvp-palette.ts ═════════ */
/* Formula lab view parts (FormulaLabView.parts.tsx) — المصدر الوحيد لألوان src/components/sections/views/FormulaLabView.parts.tsx */

export const FLVP_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
};

/* ═════════ formulas-palette.ts ═════════ */
/**
 * FormulasView — single JS-side source for colours passed to props/icons.
 * CSS-side equivalents live in src/design/palette.css (--fv-* family).
 */
export const FORMULAS_COLORS = {
  white: P['fff'],
  violet100: SHARED_COLORS.violet100,
  violet500: SHARED_COLORS.violet500,
  violet600: SHARED_COLORS.violet600,
  blue600: SHARED_COLORS.blue600,
  amber600: SHARED_COLORS.amber600,
  slate500: SHARED_COLORS.slate500,
} as const;

/* ═════════ ff-palette.ts ═════════ */
/**
 * Raw hex values used by FormulaFormView for JS-driven color props and canvas fills.
 * Authoritative CSS tokens live in palette.css.
 */
export const FF_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  emerald400: SHARED_COLORS.emerald400,
  emerald600: SHARED_COLORS.emerald600,
  emerald700: SHARED_COLORS.emerald700,
  emerald800: SHARED_COLORS.emerald800,
  green600: SHARED_COLORS.green600,
  red200: SHARED_COLORS.red200,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  red800: P['b91c1c'],
  red900: P['991b1b'],
  slate500: SHARED_COLORS.slate500,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
  white: SHARED_COLORS.white,
} as const;

/* ═════════ fst-palette.ts ═════════ */
/* Formula store (formula-store.ts) — المصدر الوحيد لألوان src/lib/formula-store.ts */

export const FST_COLORS = {
  blue600: SHARED_COLORS.blue600,
  orange600: SHARED_COLORS.orange600,
  yellow700: SHARED_COLORS.yellow700,
};

/* ═════════ ingredient-palette.ts ═════════ */
/**
 * IngredientTemplate — single JS-side source for the colour props passed to
 * ingredient boxes. hexToRgb() needs real hex values, so these stay literal
 * here; CSS-side equivalents live in src/design/palette.css (--ing-* family).
 */
export const ING_COLORS = {
  red600: SHARED_COLORS.red600,
  blue600: SHARED_COLORS.blue600,
  blue400: SHARED_COLORS.blue400,
  green600: P['059669'],
  green400: P['34d399'],
  amber600: SHARED_COLORS.amber600,
  amber400: SHARED_COLORS.amber400,
  violet600: SHARED_COLORS.violet600,
  violet400: SHARED_COLORS.violet400,
} as const;

/* ═════════ cost-entry-palette.ts ═════════ */
/**
 * لوحة ألوان «تكاليف التشغيل» — مصدر واحد للقيم الخام المستخدمة في
 * الحساب البرمجي للدرجات (mixHex). القيم نفسها تُعرَّف كـ CSS tokens
 * في src/design/palette.css للاستخدام في الأنماط.
 */

export const CE_COLORS = {
  black: SHARED_COLORS.black,
  white: SHARED_COLORS.white,

  cyan200: P['a5f3fc'],
  cyan400: SHARED_COLORS.cyan400,
  cyan500: SHARED_COLORS.cyan500,
  cyan700: SHARED_COLORS.cyan700,
  sky500: SHARED_COLORS.sky500,
  sky600: SHARED_COLORS.sky600,
  blue100: SHARED_COLORS.blue100,
  blue400: SHARED_COLORS.blue400,
  blue500: SHARED_COLORS.blue500,
  blue600: SHARED_COLORS.blue600,
  blue700: SHARED_COLORS.blue700,
  violet500: SHARED_COLORS.violet500,
  violet600: SHARED_COLORS.violet600,
  violet800: SHARED_COLORS.violet800,
  fuchsia500: SHARED_COLORS.fuchsia500,
  fuchsia600: SHARED_COLORS.fuchsia600,
  fuchsia700: SHARED_COLORS.fuchsia700,
  pink500: SHARED_COLORS.pink500,
  pink600: SHARED_COLORS.pink600,
  pink700: SHARED_COLORS.pink700,
  rose500: P['f43f5e'],
  rose600: SHARED_COLORS.rose600,
  red200: SHARED_COLORS.red200,
  red500: SHARED_COLORS.red500,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  red900: SHARED_COLORS.red900,
  red950: P['450a0a'],
  orange200: P['fed7aa'],
  orange400: SHARED_COLORS.orange400,
  orange500: SHARED_COLORS.orange500,
  orange600: SHARED_COLORS.orange600,
  orange700: SHARED_COLORS.orange700,
  amber200: SHARED_COLORS.amber200,
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  amber700: SHARED_COLORS.amber700,
  amber800: SHARED_COLORS.amber800,
  amber900: SHARED_COLORS.amber900,
  yellow400: SHARED_COLORS.yellow400,
  yellow500: SHARED_COLORS.yellow500,
  yellow600: SHARED_COLORS.yellow600,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  green800: SHARED_COLORS.green800,
  lime500: P['84cc16'],
  lime600: P['65a30d'],
  lime700: P['4d7c0f'],
  stone600: SHARED_COLORS.stone600,
  stone700: P['44403c'],
  zinc700: P['3f3f46'],
} as const;

type CePalette = {
  dot: string;
  c: string;
  deep: string;
  light: string;
  soft: string;
};

/** مزج لون مع أبيض/أسود لحساب درجات الفئة المخصصة. */
function ceMixHex(hex: string, target: string, amount: number): string {
  const from = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const to = [1, 3, 5].map((i) => parseInt(target.slice(i, i + 2), 16));
  const ch = from.map((f, i) => Math.round(f + (to[i] - f) * amount));
  return `#${ch.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function makeCePalette(base: string): CePalette {
  return {
    dot: base,
    c: base,
    deep: ceMixHex(base, CE_COLORS.black, 0.22),
    light: ceMixHex(base, CE_COLORS.white, 0.5),
    soft: ceMixHex(base, CE_COLORS.white, 0.78),
  };
}

export const CE_PALETTE_HEXES: string[] = [
  CE_COLORS.blue700, CE_COLORS.blue600, CE_COLORS.blue500,
  CE_COLORS.sky600, CE_COLORS.sky500, CE_COLORS.cyan500,
  CE_COLORS.violet800, CE_COLORS.violet600, CE_COLORS.violet500,
  CE_COLORS.fuchsia500, CE_COLORS.fuchsia600, CE_COLORS.fuchsia700,
  CE_COLORS.pink700, CE_COLORS.pink600, CE_COLORS.pink500,
  CE_COLORS.rose500, CE_COLORS.rose600,
  CE_COLORS.red600, CE_COLORS.red500, CE_COLORS.orange600,
  CE_COLORS.orange500, CE_COLORS.orange400,
  CE_COLORS.amber700, CE_COLORS.amber600, CE_COLORS.yellow600,
  CE_COLORS.yellow500, CE_COLORS.yellow400,
  CE_COLORS.green800, CE_COLORS.green700, CE_COLORS.green600,
  CE_COLORS.lime700, CE_COLORS.lime600, CE_COLORS.lime500,
  CE_COLORS.red900, CE_COLORS.amber800, CE_COLORS.amber900,
  CE_COLORS.stone600, CE_COLORS.stone700, CE_COLORS.zinc700,
];

/* ═════════ lw-palette.ts ═════════ */
/* Lab wizard (LabWizard.tsx) — المصدر الوحيد لألوان src/components/formula/LabWizard.tsx */

export const LW_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  cb7ebcc: P['b7ebcc'],
  emerald400: SHARED_COLORS.emerald400,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  red600: SHARED_COLORS.red600,
  red900: SHARED_COLORS.red900,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
};

/* ═════════ msc-palette.ts ═════════ */
/**
 * Raw hex values needed by MethodStepsCard for CSS color arithmetic
 * (e.g. `${accent}50`). The authoritative CSS tokens live in palette.css.
 */
export const MSC_COLORS = {
  violet600: SHARED_COLORS.violet600,
  violet400: SHARED_COLORS.violet400,
} as const;

/* ═════════ mp-palette.ts ═════════ */
/**
 * لوحة «منتقي الخامات» — مصدر واحد لقيم الألوان المستخدمة كقيم افتراضية
 * ولأزرار الإلغاء. القيم نفسها تُعرَّف كـ CSS tokens في palette.css.
 */

export const MP_COLORS = {
  violet50: SHARED_COLORS.violet50,
  violet300: SHARED_COLORS.violet300,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
  violet800: P['6d28d9'],
  violet900: SHARED_COLORS.violet900,
  red600: SHARED_COLORS.red600,
  red200: SHARED_COLORS.red200,
  emerald500: SHARED_COLORS.emerald500,
} as const;

export const DEFAULT_MP_ACCENT = {
  main: MP_COLORS.violet600,
  light: MP_COLORS.violet400,
  dark: MP_COLORS.violet800,
  border: MP_COLORS.violet300,
  soft: MP_COLORS.violet50,
  text: MP_COLORS.violet900,
} as const;

/* ═════════ pps-palette.ts ═════════ */
/* Product pricing section (ProductPricingSection.tsx) — المصدر الوحيد لألوان src/components/formula/ProductPricingSection.tsx */

export const PPS_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  amber700: SHARED_COLORS.amber700,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  blue700: SHARED_COLORS.blue700,
  cyan400: SHARED_COLORS.cyan400,
  cyan500: SHARED_COLORS.cyan500,
  cyan700: SHARED_COLORS.cyan700,
  fuchsia400: SHARED_COLORS.fuchsia400,
  fuchsia600: SHARED_COLORS.fuchsia600,
  fuchsia700: SHARED_COLORS.fuchsia700,
  green700: SHARED_COLORS.green700,
  orange400: SHARED_COLORS.orange400,
  orange600: SHARED_COLORS.orange600,
  orange700: SHARED_COLORS.orange700,
  purple600: SHARED_COLORS.purple600,
  red600: SHARED_COLORS.red600,
  violet200: P['ddd6fe'],
  violet300: SHARED_COLORS.violet300,
  violet400: SHARED_COLORS.violet400,
  violet500: SHARED_COLORS.violet500,
  violet600: SHARED_COLORS.violet600,
  violet700: SHARED_COLORS.violet700,
  violet800: SHARED_COLORS.violet800,
  violet900: SHARED_COLORS.violet900,
};

/* ═════════ ppsp-palette.ts ═════════ */
/* Product pricing presentation (ProductPricingSection.presentation.tsx) — المصدر الوحيد لألوان src/components/formula/ProductPricingSection.presentation.tsx */

export const PPSP_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  green400: SHARED_COLORS.green400,
  green700: SHARED_COLORS.green700,
  red400: SHARED_COLORS.red400,
  red700: SHARED_COLORS.red700,
};

/* ═════════ cmr-palette.ts ═════════ */
/* Category manager view (CategoryManagerView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CategoryManagerView.tsx */

export const CMR_COLORS = {
  amber600: SHARED_COLORS.amber600,
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
  violet700: SHARED_COLORS.violet700,
  white: P['fff'],
};
