/**
 * عائلة ألوان «التركيبات والمعامل» — معمل التركيبات، التركيبات، نموذج التركيبة، مخزن التركيبات، قوالب المكونات، تكلفة التشغيل، معالج المعمل، بطاقة الخطوات، منتقي المواد، تسعير المنتج، مدير التصنيفات
 * ---------------------------------------------------------------------------
 * 13 لوحة كانت في 13 ملفًا مستقلًا، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * المصدر الوحيد للقيم الخام: P المولَّد من توكنات --p-* في
 * src/design/styles/01-tokens.css — ممنوع كتابة hex هنا، ولا قاموس أسماء وسيط.
 */
import { P } from '../../system/palette';

/* ═════════ formula-lab-palette.ts ═════════ */
/**
 * FormulaLabView — single JS-side source for raw colour values used in
 * component props (accent objects, gradients, status glows). CSS-side
 * equivalents live in src/design/palette.css (--fl-* family).
 */
export const FORMULA_LAB_COLORS = {
  amber400: P['fbbf24'],
  amber50: P['fff7ed'],
  amber600: P['d97706'],
  amberBorder: P['ffd867'],
  amberGlow: P['rgba-217-119-6-0-45'],
  green600: P['16a34a'],
  greenGlow: P['rgba-22-163-74-0-45'],
  emerald400: P['34d399'],
  emerald600: P['059669'],
  emerald700: P['047857'],
  emerald800: P['065f46'],
  blue600: P['2563eb'],
  blueGlow: P['rgba-37-99-235-0-45'],
  blue400: P['60a5fa'],
  slate500: P['64748b'],
  slateGlow: P['rgba-100-116-139-0-45'],
  white: P['ffffff'],
  violet600: P['7c3aed'],
  violet400: P['a78bfa'],
  violet700: P['6d28d9'],
  violet200: P['c4b5fd'],
  violet50: P['f5f3ff'],
  violet900: P['4c1d95'],
  red600: P['dc2626'],
  red400: P['f87171'],
  red700: P['b91c1c'],
  red800: P['991b1b'],
} as const;

/* ═════════ flvp-palette.ts ═════════ */
/* Formula lab view parts (FormulaLabView.parts.tsx) — المصدر الوحيد لألوان src/components/sections/views/FormulaLabView.parts.tsx */

export const FLVP_COLORS = {
  amber400: P['fbbf24'],
  amber600: P['d97706'],
};

/* ═════════ formulas-palette.ts ═════════ */
/**
 * FormulasView — single JS-side source for colours passed to props/icons.
 * CSS-side equivalents live in src/design/palette.css (--fv-* family).
 */
export const FORMULAS_COLORS = {
  white: P['fff'],
  violet100: P['ede9fe'],
  violet500: P['8b5cf6'],
  violet600: P['7c3aed'],
  blue600: P['2563eb'],
  amber600: P['d97706'],
  slate500: P['64748b'],
} as const;

/* ═════════ ff-palette.ts ═════════ */
/**
 * Raw hex values used by FormulaFormView for JS-driven color props and canvas fills.
 * Authoritative CSS tokens live in palette.css.
 */
export const FF_COLORS = {
  amber400: P['fbbf24'],
  amber600: P['d97706'],
  blue400: P['60a5fa'],
  blue600: P['2563eb'],
  emerald400: P['34d399'],
  emerald600: P['059669'],
  emerald700: P['047857'],
  emerald800: P['065f46'],
  green600: P['16a34a'],
  red200: P['fee2e2'],
  red400: P['f87171'],
  red600: P['dc2626'],
  red800: P['b91c1c'],
  red900: P['991b1b'],
  slate500: P['64748b'],
  violet400: P['a78bfa'],
  violet600: P['7c3aed'],
  white: P['ffffff'],
} as const;

/* ═════════ fst-palette.ts ═════════ */
/* Formula store (formula-store.ts) — المصدر الوحيد لألوان src/lib/formula-store.ts */

export const FST_COLORS = {
  blue600: P['2563eb'],
  orange600: P['ea580c'],
  yellow700: P['a16207'],
};

/* ═════════ ingredient-palette.ts ═════════ */
/**
 * IngredientTemplate — single JS-side source for the colour props passed to
 * ingredient boxes. hexToRgb() needs real hex values, so these stay literal
 * here; CSS-side equivalents live in src/design/palette.css (--ing-* family).
 */
export const ING_COLORS = {
  red600: P['dc2626'],
  blue600: P['2563eb'],
  blue400: P['60a5fa'],
  green600: P['059669'],
  green400: P['34d399'],
  amber600: P['d97706'],
  amber400: P['fbbf24'],
  violet600: P['7c3aed'],
  violet400: P['a78bfa'],
} as const;

/* ═════════ cost-entry-palette.ts ═════════ */
/**
 * لوحة ألوان «تكاليف التشغيل» — مصدر واحد للقيم الخام المستخدمة في
 * الحساب البرمجي للدرجات (mixHex). القيم نفسها تُعرَّف كـ CSS tokens
 * في src/design/palette.css للاستخدام في الأنماط.
 */

export const CE_COLORS = {
  black: P['000000'],
  white: P['ffffff'],

  cyan200: P['a5f3fc'],
  cyan400: P['22d3ee'],
  cyan500: P['06b6d4'],
  cyan700: P['0e7490'],
  sky500: P['0ea5e9'],
  sky600: P['0284c7'],
  blue100: P['dbeafe'],
  blue400: P['60a5fa'],
  blue500: P['3b82f6'],
  blue600: P['2563eb'],
  blue700: P['1d4ed8'],
  violet500: P['8b5cf6'],
  violet600: P['7c3aed'],
  violet800: P['5b21b6'],
  fuchsia500: P['d946ef'],
  fuchsia600: P['c026d3'],
  fuchsia700: P['a21caf'],
  pink500: P['ec4899'],
  pink600: P['db2777'],
  pink700: P['be185d'],
  rose500: P['f43f5e'],
  rose600: P['e11d48'],
  red200: P['fee2e2'],
  red500: P['ef4444'],
  red600: P['dc2626'],
  red700: P['b91c1c'],
  red900: P['7f1d1d'],
  red950: P['450a0a'],
  orange200: P['fed7aa'],
  orange400: P['fb923c'],
  orange500: P['f97316'],
  orange600: P['ea580c'],
  orange700: P['c2410c'],
  amber200: P['fde68a'],
  amber400: P['fbbf24'],
  amber600: P['d97706'],
  amber700: P['b45309'],
  amber800: P['92400e'],
  amber900: P['78350f'],
  yellow400: P['facc15'],
  yellow500: P['eab308'],
  yellow600: P['ca8a04'],
  green600: P['16a34a'],
  green700: P['15803d'],
  green800: P['166534'],
  lime500: P['84cc16'],
  lime600: P['65a30d'],
  lime700: P['4d7c0f'],
  stone600: P['57534e'],
  stone700: P['44403c'],
  zinc700: P['3f3f46'],
} as const;

export type CePalette = {
  dot: string;
  c: string;
  deep: string;
  light: string;
  soft: string;
};

/** مزج لون مع أبيض/أسود لحساب درجات الفئة المخصصة. */
export function ceMixHex(hex: string, target: string, amount: number): string {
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
  amber400: P['fbbf24'],
  amber600: P['d97706'],
  cb7ebcc: P['b7ebcc'],
  emerald400: P['34d399'],
  green600: P['16a34a'],
  green700: P['15803d'],
  red600: P['dc2626'],
  red900: P['7f1d1d'],
  violet400: P['a78bfa'],
  violet600: P['7c3aed'],
};

/* ═════════ msc-palette.ts ═════════ */
/**
 * Raw hex values needed by MethodStepsCard for CSS color arithmetic
 * (e.g. `${accent}50`). The authoritative CSS tokens live in palette.css.
 */
export const MSC_COLORS = {
  violet600: P['7c3aed'],
  violet400: P['a78bfa'],
} as const;

/* ═════════ mp-palette.ts ═════════ */
/**
 * لوحة «منتقي الخامات» — مصدر واحد لقيم الألوان المستخدمة كقيم افتراضية
 * ولأزرار الإلغاء. القيم نفسها تُعرَّف كـ CSS tokens في palette.css.
 */

export const MP_COLORS = {
  violet50: P['f5f3ff'],
  violet300: P['c4b5fd'],
  violet400: P['a78bfa'],
  violet600: P['7c3aed'],
  violet800: P['6d28d9'],
  violet900: P['4c1d95'],
  red600: P['dc2626'],
  red200: P['fee2e2'],
  emerald500: P['10b981'],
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
  amber400: P['fbbf24'],
  amber600: P['d97706'],
  amber700: P['b45309'],
  blue400: P['60a5fa'],
  blue600: P['2563eb'],
  blue700: P['1d4ed8'],
  cyan400: P['22d3ee'],
  cyan500: P['06b6d4'],
  cyan700: P['0e7490'],
  fuchsia400: P['e879f9'],
  fuchsia600: P['c026d3'],
  fuchsia700: P['a21caf'],
  green700: P['15803d'],
  orange400: P['fb923c'],
  orange600: P['ea580c'],
  orange700: P['c2410c'],
  purple600: P['9333ea'],
  red600: P['dc2626'],
  violet200: P['ddd6fe'],
  violet300: P['c4b5fd'],
  violet400: P['a78bfa'],
  violet500: P['8b5cf6'],
  violet600: P['7c3aed'],
  violet700: P['6d28d9'],
  violet800: P['5b21b6'],
  violet900: P['4c1d95'],
};

/* ═════════ ppsp-palette.ts ═════════ */
/* Product pricing presentation (ProductPricingSection.presentation.tsx) — المصدر الوحيد لألوان src/components/formula/ProductPricingSection.presentation.tsx */

export const PPSP_COLORS = {
  amber400: P['fbbf24'],
  amber600: P['d97706'],
  green400: P['4ade80'],
  green700: P['15803d'],
  red400: P['f87171'],
  red700: P['b91c1c'],
};

/* ═════════ cmr-palette.ts ═════════ */
/* Category manager view (CategoryManagerView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CategoryManagerView.tsx */

export const CMR_COLORS = {
  amber600: P['d97706'],
  red100: P['fee2e2'],
  red600: P['dc2626'],
  violet400: P['a78bfa'],
  violet600: P['7c3aed'],
  violet700: P['6d28d9'],
  white: P['fff'],
};
