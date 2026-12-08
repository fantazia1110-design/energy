/**
 * عائلة ألوان «المشتريات والموردون» — المشتريات، الموردون، نموذج المورد، تفاصيل المورد
 * ---------------------------------------------------------------------------
 * 4 لوحة كانت في 4 ملفًا منفصلًا، مجمَّعة هنا بدون
 * أي تغيير في الأسماء أو القيم. المصدر الوحيد للقيم الخام هو P المولَّد من
 * توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { P } from '../../system/palette';
import { CORE_COLORS, CORE_COLORS_W } from '../../palette-core';

/* ═════════ purchases-palette.ts ═════════ */
/**
 * PurchasesView — single JS-side source for raw colour values.
 * StatCard runs hexToRgb(color) and lucide icons take a literal colour,
 * so these cannot be CSS var() strings. Mirrored CSS tokens live in
 * src/design/palette.css (--puv-* family).
 */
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

/* ═════════ supv-palette.ts ═════════ */
/* Suppliers view (SuppliersView.tsx) — المصدر الوحيد لألوان src/components/sections/views/SuppliersView.tsx */

export const SUPV_COLORS = {
  cfaf8f4: P['faf8f4'],
  red100: CORE_COLORS_W.red100,
  red600: CORE_COLORS_W.red600,
  white: P['ffffff'],
};

/* ═════════ supf-palette.ts ═════════ */
/* Suppliers form (SuppliersForm.tsx) — المصدر الوحيد لألوان src/components/sections/views/SuppliersForm.tsx */

export const SUPF_COLORS = {
  red100: CORE_COLORS_W.red100,
  red600: CORE_COLORS_W.red600,
};

/* ═════════ sd-palette.ts ═════════ */
/**
 * لوحة «تفاصيل المورد» — مصدر واحد للقيم الخام التي تحتاجها دوال
 * hexToRgb / color-mix في المكوّن. القيم نفسها تُعرَّف كـ CSS tokens
 * في src/design/palette.css للاستخدام في الأنماط.
 */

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
