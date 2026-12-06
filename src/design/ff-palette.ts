import { P } from './system/palette';
/**
 * Raw hex values used by FormulaFormView for JS-driven color props and canvas fills.
 * Authoritative CSS tokens live in palette.css.
 */
import { CORE_COLORS } from './palette-core';
export const FF_COLORS = {
  amber400: CORE_COLORS.amber400,
  amber600: CORE_COLORS.amber600,
  blue400: CORE_COLORS.blue400,
  blue600: CORE_COLORS.blue600,
  emerald400: CORE_COLORS.emerald400,
  emerald600: CORE_COLORS.emerald600,
  emerald700: CORE_COLORS.emerald700,
  emerald800: CORE_COLORS.emerald800,
  green600: CORE_COLORS.green600,
  red200: CORE_COLORS.red200,
  red400: CORE_COLORS.red400,
  red600: CORE_COLORS.red600,
  red800: P['b91c1c'],
  red900: P['991b1b'],
  slate500: CORE_COLORS.slate500,
  violet400: CORE_COLORS.violet400,
  violet600: CORE_COLORS.violet600,
  white: P['ffffff'],
} as const;
