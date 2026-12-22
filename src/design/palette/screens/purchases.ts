/**
 * عائلة ألوان «المشتريات والموردون» — المشتريات، الموردون، نموذج المورد، تفاصيل المورد
 * ---------------------------------------------------------------------------
 * 4 لوحات كانت في 4 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * المصدر الوحيد للقيم الخام: P المولَّد من توكنات --p-* في
 * src/design/styles/01-tokens.css — ممنوع كتابة hex هنا، ولا قاموس أسماء وسيط.
 */
import { P } from '../../system/palette';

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
  sky400: P['38bdf8'],
  sky600: P['0369a1'],
  green400: P['4ade80'],
  green600: P['16a34a'],
  red100: P['fee2e2'],
  red400: P['f87171'],
  red600: P['dc2626'],
  violet400: P['a78bfa'],
  violet600: P['7c3aed'],
  warmGray400: P['a89c8a'],
  warmGray600: P['7c6f5d'],
} as const;

/* ═════════ supv-palette.ts ═════════ */
/* Suppliers view (SuppliersView.tsx) — المصدر الوحيد لألوان src/components/sections/views/SuppliersView.tsx */

export const SUPV_COLORS = {
  cfaf8f4: P['faf8f4'],
  red100: P['fee2e2'],
  red600: P['dc2626'],
  white: P['ffffff'],
};

/* ═════════ supf-palette.ts ═════════ */
/* Suppliers form (SuppliersForm.tsx) — المصدر الوحيد لألوان src/components/sections/views/SuppliersForm.tsx */

export const SUPF_COLORS = {
  red100: P['fee2e2'],
  red600: P['dc2626'],
};

/* ═════════ sd-palette.ts ═════════ */
/**
 * لوحة «تفاصيل المورد» — مصدر واحد للقيم الخام التي تحتاجها دوال
 * hexToRgb / color-mix في المكوّن. القيم نفسها تُعرَّف كـ CSS tokens
 * في src/design/palette.css للاستخدام في الأنماط.
 */

export const SD_COLORS = {
  white: P['ffffff'],
  red400: P['f87171'],
  red500: P['ef4444'],
  red600: P['dc2626'],
  green400: P['4ade80'],
  green600: P['16a34a'],
  blue400: P['60a5fa'],
  blue600: P['2563eb'],
  yellow400: P['facc15'],
  yellow600: P['ca8a04'],
  amber400: P['fbbf24'],
  amber600: P['d97706'],
  violet600: P['7c3aed'],
  purple500: P['a855f7'],
} as const;
