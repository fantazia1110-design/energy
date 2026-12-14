/**
 * عائلة ألوان «المبيعات والفواتير» — المبيعات، الفواتير، تفاصيل الفاتورة، نموذج الفاتورة
 * ---------------------------------------------------------------------------
 * 4 لوحات كانت في 4 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * المصدر الوحيد للقيم الخام: P المولَّد من توكنات --p-* في
 * src/design/styles/01-tokens.css — ممنوع كتابة hex هنا، ولا قاموس أسماء وسيط.
 */
import { P } from '../../system/palette';

/* ═════════ sls-palette.ts ═════════ */
/* Sales view (SalesView.tsx) — المصدر الوحيد لألوان src/components/sections/views/SalesView.tsx */

export const SLS_COLORS = {
  amber400: P['fbbf24'],
  amber500: P['f59e0b'],
  amber600: P['d97706'],
  amber700: P['b45309'],
  blue400: P['60a5fa'],
  blue600: P['2563eb'],
  blue800: P['1e40af'],
  green200: P['bbf7d0'],
  green400: P['4ade80'],
  green600: P['16a34a'],
  green700: P['15803d'],
  red600: P['dc2626'],
  red700: P['b91c1c'],
  slate500: P['64748b'],
  slate600: P['475569'],
  violet400: P['a78bfa'],
  violet600: P['7c3aed'],
};

/* ═════════ inv-palette.ts ═════════ */
/* Invoices view (InvoicesView.tsx) — المصدر الوحيد لألوان src/components/sections/views/InvoicesView.tsx */

export const INV_COLORS = {
  blue400: P['60a5fa'],
  blue600: P['2563eb'],
  blue700: P['1d4ed8'],
  green400: P['4ade80'],
  green600: P['16a34a'],
  green700: P['15803d'],
  orange100: P['ffedd5'],
  orange300: P['fdba74'],
  orange600: P['ea580c'],
  orange700: P['c2410c'],
  red400: P['f87171'],
  red600: P['dc2626'],
  red700: P['b91c1c'],
  slate500: P['64748b'],
  slate600: P['475569'],
};

/* ═════════ idv-palette.ts ═════════ */
/* Invoice detail view (InvoiceDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/InvoiceDetailView.tsx */

export const IDV_COLORS = {
  amber400: P['fbbf24'],
  amber700: P['b45309'],
  blue400: P['60a5fa'],
  blue600: P['2563eb'],
  green400: P['4ade80'],
  green600: P['16a34a'],
  red400: P['f87171'],
  red600: P['dc2626'],
};

/* ═════════ infv-palette.ts ═════════ */
/* Invoice form view (InvoiceFormView.tsx) — المصدر الوحيد لألوان src/components/sections/views/InvoiceFormView.tsx */

export const INFV_COLORS = {
  red100: P['fee2e2'],
  red600: P['dc2626'],
};
