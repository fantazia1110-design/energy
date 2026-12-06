import { P } from './system/palette';
/**
 * لوحة «تفاصيل المورد» — مصدر واحد للقيم الخام التي تحتاجها دوال
 * hexToRgb / color-mix في المكوّن. القيم نفسها تُعرَّف كـ CSS tokens
 * في src/design/palette.css للاستخدام في الأنماط.
 */
import { CORE_COLORS } from './palette-core';

export const SD_COLORS = {
  white: P['ffffff'],
  red400: CORE_COLORS.red400,
  red500: CORE_COLORS.red500,
  red600: CORE_COLORS.red600,
  green400: CORE_COLORS.green400,
  green600: CORE_COLORS.green600,
  blue400: CORE_COLORS.blue400,
  blue600: CORE_COLORS.blue600,
  yellow400: CORE_COLORS.yellow400,
  yellow600: CORE_COLORS.yellow600,
  amber400: CORE_COLORS.amber400,
  amber600: CORE_COLORS.amber600,
  violet600: CORE_COLORS.violet600,
  purple500: CORE_COLORS.purple500,
} as const;
