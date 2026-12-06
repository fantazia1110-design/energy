/**
 * لوحة إحصائيات الأقسام — مصدر واحد لقيم الألوان الخام المستخدمة في
 * تعريفات كروت الإحصائيات. أي لون جديد يُضاف هنا أولًا ثم يُستدعى
 * بالاسم من `src/config/section-stats.tsx`.
 */
import { CORE_COLORS } from './palette-core';

export const STAT_COLORS = {
  cyan600: CORE_COLORS.cyan600,
  teal600: CORE_COLORS.teal600,
  sky500: CORE_COLORS.sky500,
  green700: CORE_COLORS.green700,
  green600: CORE_COLORS.green600,
  cyan400: CORE_COLORS.cyan400,
  blue600: CORE_COLORS.blue600,
  teal400: CORE_COLORS.teal400,
  blue500: CORE_COLORS.blue500,
  green400: CORE_COLORS.green400,
  blue400: CORE_COLORS.blue400,
  slate500: CORE_COLORS.slate500,
  violet600: CORE_COLORS.violet600,
  sky300: CORE_COLORS.sky300,
  violet500: CORE_COLORS.violet500,
  purple600: CORE_COLORS.purple600,
  slate400: CORE_COLORS.slate400,
  violet400: CORE_COLORS.violet400,
  purple500: CORE_COLORS.purple500,
  red700: CORE_COLORS.red700,
  orange700: CORE_COLORS.orange700,
  amber600: CORE_COLORS.amber600,
  red600: CORE_COLORS.red600,
  rose600: CORE_COLORS.rose600,
  orange600: CORE_COLORS.orange600,
  amber500: CORE_COLORS.amber500,
  red400: CORE_COLORS.red400,
  orange400: CORE_COLORS.orange400,
  amber400: CORE_COLORS.amber400,
  rose300: CORE_COLORS.rose300,
  orange300: CORE_COLORS.orange300,
} as const;
