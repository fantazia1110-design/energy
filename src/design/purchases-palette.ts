import { P } from './system/palette';
/**
 * PurchasesView — single JS-side source for raw colour values.
 * StatCard runs hexToRgb(color) and lucide icons take a literal colour,
 * so these cannot be CSS var() strings. Mirrored CSS tokens live in
 * src/design/palette.css (--puv-* family).
 */
import { CORE_COLORS } from './palette-core';
export const PURCHASES_COLORS = {
  sky50: CORE_COLORS.sky50,
  sky200: CORE_COLORS.sky200,
  sky400: CORE_COLORS.sky400,
  sky600: P['0369a1'],
  green400: CORE_COLORS.green400,
  green600: CORE_COLORS.green600,
  red100: CORE_COLORS.red100,
  red400: CORE_COLORS.red400,
  red600: CORE_COLORS.red600,
  violet400: CORE_COLORS.violet400,
  violet600: CORE_COLORS.violet600,
  warmGray400: P['a89c8a'],
  warmGray600: P['7c6f5d'],
} as const;
