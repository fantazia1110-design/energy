/**
 * عائلة ألوان «المشتريات والموردون» — المشتريات، الموردون، نموذج المورد، تفاصيل المورد
 * ---------------------------------------------------------------------------
 * 4 لوحات كانت في 4 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { P } from '../../system/palette';
import { SHARED_COLORS } from '../shared';

/* ═════════ purchases-palette.ts ═════════ */
/**
 * PurchasesView — single JS-side source for raw colour values.
 * StatCard runs hexToRgb(color) and lucide icons take a literal colour,
 * so these cannot be CSS var() strings. Mirrored CSS tokens live in
 * src/design/palette.css (--puv-* family).
 */
export const PURCHASES_COLORS = {
  sky50: P['f0f9ff'],
  sky200: P['bae6fd'],
  sky400: SHARED_COLORS.sky400,
  sky600: P['0369a1'],
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  red100: SHARED_COLORS.red100,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
  warmGray400: P['a89c8a'],
  warmGray600: P['7c6f5d'],
} as const;

/* ═════════ supv-palette.ts ═════════ */
/* Suppliers view (SuppliersView.tsx) — المصدر الوحيد لألوان src/components/sections/views/SuppliersView.tsx */

export const SUPV_COLORS = {
  cfaf8f4: P['faf8f4'],
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
  white: SHARED_COLORS.white,
};

/* ═════════ supf-palette.ts ═════════ */
/* Suppliers form (SuppliersForm.tsx) — المصدر الوحيد لألوان src/components/sections/views/SuppliersForm.tsx */

export const SUPF_COLORS = {
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
};

/* ═════════ sd-palette.ts ═════════ */
/**
 * لوحة «تفاصيل المورد» — مصدر واحد للقيم الخام التي تحتاجها دوال
 * hexToRgb / color-mix في المكوّن. القيم نفسها تُعرَّف كـ CSS tokens
 * في src/design/palette.css للاستخدام في الأنماط.
 */

export const SD_COLORS = {
  white: SHARED_COLORS.white,
  red400: SHARED_COLORS.red400,
  red500: SHARED_COLORS.red500,
  red600: SHARED_COLORS.red600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  yellow400: SHARED_COLORS.yellow400,
  yellow600: SHARED_COLORS.yellow600,
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  violet600: SHARED_COLORS.violet600,
  purple500: SHARED_COLORS.purple500,
} as const;
