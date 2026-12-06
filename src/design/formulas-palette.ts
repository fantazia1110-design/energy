import { P } from './system/palette';
/**
 * FormulasView — single JS-side source for colours passed to props/icons.
 * CSS-side equivalents live in src/design/palette.css (--fv-* family).
 */
import { CORE_COLORS } from './palette-core';
export const FORMULAS_COLORS = {
  white: P['fff'],
  violet100: CORE_COLORS.violet100,
  violet500: CORE_COLORS.violet500,
  violet600: CORE_COLORS.violet600,
  blue600: CORE_COLORS.blue600,
  amber600: CORE_COLORS.amber600,
  slate500: CORE_COLORS.slate500,
} as const;
