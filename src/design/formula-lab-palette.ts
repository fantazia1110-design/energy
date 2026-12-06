import { P } from './system/palette';
/**
 * FormulaLabView — single JS-side source for raw colour values used in
 * component props (accent objects, gradients, status glows). CSS-side
 * equivalents live in src/design/palette.css (--fl-* family).
 */
import { CORE_COLORS } from './palette-core';
export const FORMULA_LAB_COLORS = {
  amber400: CORE_COLORS.amber400,
  amber50: P['fff7ed'],
  amber600: CORE_COLORS.amber600,
  amberBorder: P['ffd867'],
  amberGlow: P['rgba-217-119-6-0-45'],
  green600: CORE_COLORS.green600,
  greenGlow: P['rgba-22-163-74-0-45'],
  emerald400: CORE_COLORS.emerald400,
  emerald600: CORE_COLORS.emerald600,
  emerald700: CORE_COLORS.emerald700,
  emerald800: CORE_COLORS.emerald800,
  blue600: CORE_COLORS.blue600,
  blueGlow: P['rgba-37-99-235-0-45'],
  blue400: CORE_COLORS.blue400,
  slate500: CORE_COLORS.slate500,
  slateGlow: P['rgba-100-116-139-0-45'],
  white: P['ffffff'],
  violet600: CORE_COLORS.violet600,
  violet400: CORE_COLORS.violet400,
  violet700: CORE_COLORS.violet700,
  violet200: P['c4b5fd'],
  violet50: CORE_COLORS.violet50,
  violet900: CORE_COLORS.violet900,
  red600: CORE_COLORS.red600,
  red400: CORE_COLORS.red400,
  red700: CORE_COLORS.red700,
  red800: CORE_COLORS.red800,
} as const;
