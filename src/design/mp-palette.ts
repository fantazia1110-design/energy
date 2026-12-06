import { P } from './system/palette';
/**
 * لوحة «منتقي الخامات» — مصدر واحد لقيم الألوان المستخدمة كقيم افتراضية
 * ولأزرار الإلغاء. القيم نفسها تُعرَّف كـ CSS tokens في palette.css.
 */
import { CORE_COLORS } from './palette-core';

export const MP_COLORS = {
  violet50: CORE_COLORS.violet50,
  violet300: CORE_COLORS.violet300,
  violet400: CORE_COLORS.violet400,
  violet600: CORE_COLORS.violet600,
  violet800: P['6d28d9'],
  violet900: CORE_COLORS.violet900,
  red600: CORE_COLORS.red600,
  red200: CORE_COLORS.red200,
  emerald500: CORE_COLORS.emerald500,
} as const;

export const DEFAULT_MP_ACCENT = {
  main: MP_COLORS.violet600,
  light: MP_COLORS.violet400,
  dark: MP_COLORS.violet800,
  border: MP_COLORS.violet300,
  soft: MP_COLORS.violet50,
  text: MP_COLORS.violet900,
} as const;
