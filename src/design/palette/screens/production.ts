/**
 * عائلة ألوان «الإنتاج والمنتجات» — الإنتاج، المنتجات، تفاصيل/نموذج المنتج، تفاصيل/نموذج الإنتاج، لوحة باركود المنتج
 * ---------------------------------------------------------------------------
 * 7 لوحات كانت في 7 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * المصدر الوحيد للقيم الخام: P المولَّد من توكنات --p-* في
 * src/design/styles/01-tokens.css — ممنوع كتابة hex هنا، ولا قاموس أسماء وسيط.
 */
import { P } from '../../system/palette';

/* ═════════ production-palette.ts ═════════ */
/**
 * ProductionView — single JS-side source for raw colour values.
 * StatCard runs hexToRgb(color) and lucide icons take a literal colour,
 * so these cannot be CSS var() strings. Mirrored CSS tokens live in
 * src/design/palette.css (--prv-* family).
 */
export const PRODUCTION_COLORS = {
  slate400: P['94a3b8'],
  slate500: P['64748b'],
  slate600: P['475569'],
  slate700: P['334155'],
  cyan300: P['22d3ee'],
  cyan600: P['0891b2'],
  cyan700: P['0e7490'],
  sky400: P['38bdf8'],
  sky600: P['0284c7'],
  indigo500: P['6366f1'],
  indigo700: P['4338ca'],
  blue600: P['2563eb'],
  blue700: P['1d4ed8'],
  teal50: P['f0fdfa'],
  teal400: P['2dd4bf'],
  teal600: P['0d9488'],
  teal700: P['0f766e'],
  green400: P['4ade80'],
  green600: P['16a34a'],
  green700: P['15803d'],
  violet400: P['a78bfa'],
  violet600: P['7c3aed'],
  violet700: P['6d28d9'],
  orange400: P['fb923c'],
  orange600: P['ea580c'],
  orange700: P['c2410c'],
  amber400: P['fbbf24'],
  amber700: P['b45309'],
  red400: P['f87171'],
  red600: P['dc2626'],
  red700: P['b91c1c'],
  red900: P['991b1b'],
  red950: P['7f1d1d'],
  rose400: P['fb7185'],
  rose700: P['be123c'],
} as const;

/* ═════════ products-palette.ts ═════════ */
/**
 * ProductsView — single JS-side source for raw colour values used in
 * category accents, StatCard props and lucide icons. CSS-side equivalents
 * live in src/design/palette.css (--pdt-* family).
 */
export const PRODUCTS_COLORS = {
  white: P['fff'],
  cyan400: P['22d3ee'],
  cyan600: P['0891b2'],
  amber400: P['fbbf24'],
  amber600: P['d97706'],
  amber700: P['b45309'],
  amber800: P['92400e'],
  amber900: P['78350f'],
  slate400: P['94a3b8'],
  slate600: P['475569'],
  pink300: P['f9a8d4'],
  pink400: P['f472b6'],
  pink600: P['ec4899'],
  pink700: P['db2777'],
  violet300: P['c4b5fd'],
  violet600: P['7c3aed'],
  blue400: P['60a5fa'],
  blue600: P['2563eb'],
  green400: P['4ade80'],
  green600: P['16a34a'],
  rose400: P['fb7185'],
  rose600: P['e11d48'],
  indigo400: P['818cf8'],
  indigo600: P['4f46e5'],
} as const;

/* ═════════ pdv-palette.ts ═════════ */
/* Product detail view (ProductDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ProductDetailView.tsx */

export const PDV_COLORS = {
  amber400: P['fbbf24'],
  amber600: P['d97706'],
  blue400: P['60a5fa'],
  blue600: P['2563eb'],
  cyan400: P['22d3ee'],
  cyan600: P['0891b2'],
  green400: P['4ade80'],
  green600: P['16a34a'],
  indigo400: P['818cf8'],
  indigo600: P['4f46e5'],
  pink300: P['f9a8d4'],
  pink400: P['f472b6'],
  pink500: P['ec4899'],
  pink600: P['db2777'],
  rose400: P['fb7185'],
  rose600: P['e11d48'],
  sky400: P['38bdf8'],
  sky500: P['0ea5e9'],
  slate400: P['94a3b8'],
  slate600: P['475569'],
};

/* ═════════ prdf-palette.ts ═════════ */
/* Product form view (ProductFormView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ProductFormView.tsx */

export const PRDF_COLORS = {
  red100: P['fee2e2'],
  red600: P['dc2626'],
};

/* ═════════ pdtl-palette.ts ═════════ */
/* Production detail view (ProductionDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ProductionDetailView.tsx */

export const PDTL_COLORS = {
  amber500: P['f59e0b'],
  amber600: P['d97706'],
  green600: P['16a34a'],
  green700: P['15803d'],
  red600: P['dc2626'],
  red700: P['b91c1c'],
};

/* ═════════ pfv-palette.ts ═════════ */
/* Production form view (ProductionFormView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ProductionFormView.tsx */

export const PFV_COLORS = {
  amber500: P['f59e0b'],
  amber600: P['d97706'],
  green600: P['16a34a'],
  green700: P['15803d'],
  red100: P['fee2e2'],
  red600: P['dc2626'],
  red700: P['b91c1c'],
};

/* ═════════ pbp-palette.ts ═════════ */
/* Product barcodes panel (ProductBarcodesPanel.tsx) — المصدر الوحيد لألوان src/components/products/ProductBarcodesPanel.tsx */

export const PBP_COLORS = {
  black: P['000000'],
  red100: P['fee2e2'],
  red600: P['dc2626'],
  white: P['ffffff'],
};
