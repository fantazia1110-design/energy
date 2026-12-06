import { P } from './system/palette';
/**
 * ProductionView — single JS-side source for raw colour values.
 * StatCard runs hexToRgb(color) and lucide icons take a literal colour,
 * so these cannot be CSS var() strings. Mirrored CSS tokens live in
 * src/design/palette.css (--prv-* family).
 */
import { CORE_COLORS } from './palette-core';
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
