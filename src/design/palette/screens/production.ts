/**
 * عائلة ألوان «الإنتاج والمنتجات» — الإنتاج، المنتجات، تفاصيل/نموذج المنتج، تفاصيل/نموذج الإنتاج، لوحة باركود المنتج
 * ---------------------------------------------------------------------------
 * 7 لوحة كانت في 7 ملفًا منفصلًا، مجمَّعة هنا بدون
 * أي تغيير في الأسماء أو القيم. المصدر الوحيد للقيم الخام هو P المولَّد من
 * توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { P } from '../../system/palette';
import { CORE_COLORS, CORE_COLORS_W } from '../../palette-core';

/* ═════════ production-palette.ts ═════════ */
/**
 * ProductionView — single JS-side source for raw colour values.
 * StatCard runs hexToRgb(color) and lucide icons take a literal colour,
 * so these cannot be CSS var() strings. Mirrored CSS tokens live in
 * src/design/palette.css (--prv-* family).
 */
export const PRODUCTION_COLORS = {
  slate400: CORE_COLORS.slate400,
  slate500: CORE_COLORS.slate500,
  slate600: CORE_COLORS.slate600,
  slate700: CORE_COLORS.slate700,
  cyan300: P['22d3ee'],
  cyan600: CORE_COLORS.cyan600,
  cyan700: CORE_COLORS.cyan700,
  sky400: CORE_COLORS.sky400,
  sky600: CORE_COLORS.sky600,
  indigo500: CORE_COLORS.indigo500,
  indigo700: CORE_COLORS.indigo700,
  blue600: CORE_COLORS.blue600,
  blue700: CORE_COLORS.blue700,
  teal50: CORE_COLORS.teal50,
  teal400: CORE_COLORS.teal400,
  teal600: CORE_COLORS.teal600,
  teal700: CORE_COLORS.teal700,
  green400: CORE_COLORS.green400,
  green600: CORE_COLORS.green600,
  green700: CORE_COLORS.green700,
  violet400: CORE_COLORS.violet400,
  violet600: CORE_COLORS.violet600,
  violet700: CORE_COLORS.violet700,
  orange400: CORE_COLORS.orange400,
  orange600: CORE_COLORS.orange600,
  orange700: CORE_COLORS.orange700,
  amber400: CORE_COLORS.amber400,
  amber700: CORE_COLORS.amber700,
  red400: CORE_COLORS.red400,
  red600: CORE_COLORS.red600,
  red700: CORE_COLORS.red700,
  red900: P['991b1b'],
  red950: CORE_COLORS.red950,
  rose400: CORE_COLORS.rose400,
  rose700: CORE_COLORS.rose700,
} as const;

/* ═════════ products-palette.ts ═════════ */
/**
 * ProductsView — single JS-side source for raw colour values used in
 * category accents, StatCard props and lucide icons. CSS-side equivalents
 * live in src/design/palette.css (--pdt-* family).
 */
export const PRODUCTS_COLORS = {
  white: P['fff'],
  cyan400: CORE_COLORS.cyan400,
  cyan600: CORE_COLORS.cyan600,
  amber400: CORE_COLORS.amber400,
  amber600: CORE_COLORS.amber600,
  amber700: CORE_COLORS.amber700,
  amber800: CORE_COLORS.amber800,
  amber900: CORE_COLORS.amber900,
  slate400: CORE_COLORS.slate400,
  slate600: CORE_COLORS.slate600,
  pink300: CORE_COLORS.pink300,
  pink400: CORE_COLORS.pink400,
  pink600: P['ec4899'],
  pink700: P['db2777'],
  violet300: CORE_COLORS.violet300,
  violet600: CORE_COLORS.violet600,
  blue400: CORE_COLORS.blue400,
  blue600: CORE_COLORS.blue600,
  green400: CORE_COLORS.green400,
  green600: CORE_COLORS.green600,
  rose400: CORE_COLORS.rose400,
  rose600: CORE_COLORS.rose600,
  indigo400: CORE_COLORS.indigo400,
  indigo600: CORE_COLORS.indigo600,
} as const;

/* ═════════ pdv-palette.ts ═════════ */
/* Product detail view (ProductDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ProductDetailView.tsx */

export const PDV_COLORS = {
  amber400: CORE_COLORS_W.amber400,
  amber600: CORE_COLORS_W.amber600,
  blue400: CORE_COLORS_W.blue400,
  blue600: CORE_COLORS_W.blue600,
  cyan400: CORE_COLORS_W.cyan400,
  cyan600: CORE_COLORS_W.cyan600,
  green400: CORE_COLORS_W.green400,
  green600: CORE_COLORS_W.green600,
  indigo400: CORE_COLORS_W.indigo400,
  indigo600: CORE_COLORS_W.indigo600,
  pink300: CORE_COLORS_W.pink300,
  pink400: CORE_COLORS_W.pink400,
  pink500: CORE_COLORS_W.pink500,
  pink600: CORE_COLORS_W.pink600,
  rose400: CORE_COLORS_W.rose400,
  rose600: CORE_COLORS_W.rose600,
  sky400: CORE_COLORS_W.sky400,
  sky500: CORE_COLORS_W.sky500,
  slate400: CORE_COLORS_W.slate400,
  slate600: CORE_COLORS_W.slate600,
};

/* ═════════ prdf-palette.ts ═════════ */
/* Product form view (ProductFormView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ProductFormView.tsx */

export const PRDF_COLORS = {
  red100: CORE_COLORS_W.red100,
  red600: CORE_COLORS_W.red600,
};

/* ═════════ pdtl-palette.ts ═════════ */
/* Production detail view (ProductionDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ProductionDetailView.tsx */

export const PDTL_COLORS = {
  amber500: CORE_COLORS_W.amber500,
  amber600: CORE_COLORS_W.amber600,
  green600: CORE_COLORS_W.green600,
  green700: CORE_COLORS_W.green700,
  red600: CORE_COLORS_W.red600,
  red700: CORE_COLORS_W.red700,
};

/* ═════════ pfv-palette.ts ═════════ */
/* Production form view (ProductionFormView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ProductionFormView.tsx */

export const PFV_COLORS = {
  amber500: CORE_COLORS_W.amber500,
  amber600: CORE_COLORS_W.amber600,
  green600: CORE_COLORS_W.green600,
  green700: CORE_COLORS_W.green700,
  red100: CORE_COLORS_W.red100,
  red600: CORE_COLORS_W.red600,
  red700: CORE_COLORS_W.red700,
};

/* ═════════ pbp-palette.ts ═════════ */
/* Product barcodes panel (ProductBarcodesPanel.tsx) — المصدر الوحيد لألوان src/components/products/ProductBarcodesPanel.tsx */

export const PBP_COLORS = {
  black: P['000000'],
  red100: CORE_COLORS_W.red100,
  red600: CORE_COLORS_W.red600,
  white: P['ffffff'],
};
