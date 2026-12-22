/**
 * عائلة ألوان «الإنتاج والمنتجات» — الإنتاج، المنتجات، تفاصيل/نموذج المنتج، تفاصيل/نموذج الإنتاج، لوحة باركود المنتج
 * ---------------------------------------------------------------------------
 * 7 لوحات كانت في 7 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { P } from '../../system/palette';
import { SHARED_COLORS } from '../shared';

/* ═════════ production-palette.ts ═════════ */
/**
 * ProductionView — single JS-side source for raw colour values.
 * StatCard runs hexToRgb(color) and lucide icons take a literal colour,
 * so these cannot be CSS var() strings. Mirrored CSS tokens live in
 * src/design/palette.css (--prv-* family).
 */
export const PRODUCTION_COLORS = {
  slate400: SHARED_COLORS.slate400,
  slate500: SHARED_COLORS.slate500,
  slate600: SHARED_COLORS.slate600,
  slate700: SHARED_COLORS.slate700,
  cyan300: P['22d3ee'],
  cyan600: SHARED_COLORS.cyan600,
  cyan700: SHARED_COLORS.cyan700,
  sky400: SHARED_COLORS.sky400,
  sky600: SHARED_COLORS.sky600,
  indigo500: SHARED_COLORS.indigo500,
  indigo700: SHARED_COLORS.indigo700,
  blue600: SHARED_COLORS.blue600,
  blue700: SHARED_COLORS.blue700,
  teal50: P['f0fdfa'],
  teal400: SHARED_COLORS.teal400,
  teal600: SHARED_COLORS.teal600,
  teal700: P['0f766e'],
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
  violet700: SHARED_COLORS.violet700,
  orange400: SHARED_COLORS.orange400,
  orange600: SHARED_COLORS.orange600,
  orange700: SHARED_COLORS.orange700,
  amber400: SHARED_COLORS.amber400,
  amber700: SHARED_COLORS.amber700,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  red900: P['991b1b'],
  red950: P['7f1d1d'],
  rose400: SHARED_COLORS.rose400,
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
  cyan400: SHARED_COLORS.cyan400,
  cyan600: SHARED_COLORS.cyan600,
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  amber700: SHARED_COLORS.amber700,
  amber800: SHARED_COLORS.amber800,
  amber900: SHARED_COLORS.amber900,
  slate400: SHARED_COLORS.slate400,
  slate600: SHARED_COLORS.slate600,
  pink300: SHARED_COLORS.pink300,
  pink400: SHARED_COLORS.pink400,
  pink600: P['ec4899'],
  pink700: P['db2777'],
  violet300: SHARED_COLORS.violet300,
  violet600: SHARED_COLORS.violet600,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  rose400: SHARED_COLORS.rose400,
  rose600: SHARED_COLORS.rose600,
  indigo400: SHARED_COLORS.indigo400,
  indigo600: SHARED_COLORS.indigo600,
} as const;

/* ═════════ pdv-palette.ts ═════════ */
/* Product detail view (ProductDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ProductDetailView.tsx */

export const PDV_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  cyan400: SHARED_COLORS.cyan400,
  cyan600: SHARED_COLORS.cyan600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  indigo400: SHARED_COLORS.indigo400,
  indigo600: SHARED_COLORS.indigo600,
  pink300: SHARED_COLORS.pink300,
  pink400: SHARED_COLORS.pink400,
  pink500: SHARED_COLORS.pink500,
  pink600: SHARED_COLORS.pink600,
  rose400: SHARED_COLORS.rose400,
  rose600: SHARED_COLORS.rose600,
  sky400: SHARED_COLORS.sky400,
  sky500: SHARED_COLORS.sky500,
  slate400: SHARED_COLORS.slate400,
  slate600: SHARED_COLORS.slate600,
};

/* ═════════ prdf-palette.ts ═════════ */
/* Product form view (ProductFormView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ProductFormView.tsx */

export const PRDF_COLORS = {
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
};

/* ═════════ pdtl-palette.ts ═════════ */
/* Production detail view (ProductionDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ProductionDetailView.tsx */

export const PDTL_COLORS = {
  amber500: SHARED_COLORS.amber500,
  amber600: SHARED_COLORS.amber600,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
};

/* ═════════ pfv-palette.ts ═════════ */
/* Production form view (ProductionFormView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ProductionFormView.tsx */

export const PFV_COLORS = {
  amber500: SHARED_COLORS.amber500,
  amber600: SHARED_COLORS.amber600,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
};

/* ═════════ pbp-palette.ts ═════════ */
/* Product barcodes panel (ProductBarcodesPanel.tsx) — المصدر الوحيد لألوان src/components/products/ProductBarcodesPanel.tsx */

export const PBP_COLORS = {
  black: SHARED_COLORS.black,
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
  white: SHARED_COLORS.white,
};
