import { P } from './system/palette';
/**
 * Raw color values used by design-tokens.ts for built-in themes and fallbacks.
 * Authoritative CSS tokens live in palette.css; these are needed by JS theme objects.
 */
import { CORE_COLORS } from './palette-core';
export const DT_COLORS = {
  amber50: CORE_COLORS.amber50,
  amber600: CORE_COLORS.amber600,
  amber700: CORE_COLORS.amber700,
  amber800: CORE_COLORS.amber800,
  amber800_25: P['rgb-146-64-14-0-25'],
  amber900: CORE_COLORS.amber900,
  black: P['000000'],
  black08: P['rgb-0-0-0-0-08'],
  black10: P['rgb-0-0-0-0-1'],
  blue500: CORE_COLORS.blue500,
  blue600: CORE_COLORS.blue600,
  blue800: CORE_COLORS.blue800,
  slate400: CORE_COLORS.slate400,
  slate50: CORE_COLORS.slate50,
  slate700: CORE_COLORS.slate700,
  slate800: CORE_COLORS.slate800,
  slate900_50: P['rgba-2-6-23-0-5'],
  stone600: CORE_COLORS.stone600,
  teal500: CORE_COLORS.teal500,
  violet400: CORE_COLORS.violet400,
  violet50: P['faf5ff'],
  violet600: CORE_COLORS.violet600,
  violet600_20: P['rgb-124-58-237-0-2'],
  violet700: CORE_COLORS.violet700,
  white: P['ffffff'],
  white80: P['rgba-255-255-255-0-8'],
} as const;
