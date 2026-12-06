/**
 * Raw hex values needed by MethodStepsCard for CSS color arithmetic
 * (e.g. `${accent}50`). The authoritative CSS tokens live in palette.css.
 */
import { CORE_COLORS } from './palette-core';
export const MSC_COLORS = {
  violet600: CORE_COLORS.violet600,
  violet400: CORE_COLORS.violet400,
} as const;
