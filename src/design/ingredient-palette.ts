import { P } from './system/palette';
/**
 * IngredientTemplate — single JS-side source for the colour props passed to
 * ingredient boxes. hexToRgb() needs real hex values, so these stay literal
 * here; CSS-side equivalents live in src/design/palette.css (--ing-* family).
 */
import { CORE_COLORS } from './palette-core';
export const ING_COLORS = {
  red600: CORE_COLORS.red600,
  blue600: CORE_COLORS.blue600,
  blue400: CORE_COLORS.blue400,
  green600: P['059669'],
  green400: P['34d399'],
  amber600: CORE_COLORS.amber600,
  amber400: CORE_COLORS.amber400,
  violet600: CORE_COLORS.violet600,
  violet400: CORE_COLORS.violet400,
} as const;
