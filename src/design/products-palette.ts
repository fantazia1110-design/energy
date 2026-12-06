import { P } from './system/palette';
/**
 * ProductsView — single JS-side source for raw colour values used in
 * category accents, StatCard props and lucide icons. CSS-side equivalents
 * live in src/design/palette.css (--pdt-* family).
 */
import { CORE_COLORS } from './palette-core';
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
