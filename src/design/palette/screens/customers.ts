/**
 * عائلة ألوان «العملاء» — العملاء، نموذج العميل، تفاصيل العميل، سداد العميل، كشف الحساب
 * ---------------------------------------------------------------------------
 * 5 لوحات كانت في 5 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * المصدر الوحيد للقيم الخام: P المولَّد من توكنات --p-* في
 * src/design/styles/01-tokens.css — ممنوع كتابة hex هنا، ولا قاموس أسماء وسيط.
 */
import { P } from '../../system/palette';

/* ═════════ cus-palette.ts ═════════ */
/* Customers view (CustomersView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomersView.tsx */

export const CUS_COLORS = {
  green400: P['4ade80'],
  green600: P['16a34a'],
  orange400: P['fb923c'],
  orange600: P['ea580c'],
  red100: P['fee2e2'],
  red400: P['f87171'],
  red600: P['dc2626'],
  sky100: P['e0f2fe'],
  sky300: P['7dd3fc'],
  sky500: P['0ea5e9'],
};

/* ═════════ cusf-palette.ts ═════════ */
/* Customer form (CustomerFormView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomerFormView.tsx */

export const CUSF_COLORS = {
  red100: P['fee2e2'],
  red600: P['dc2626'],
};

/* ═════════ cdv-palette.ts ═════════ */
/* Customer detail view (CustomerDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomerDetailView.tsx */

export const CDV_COLORS = {
  blue400: P['60a5fa'],
  blue600: P['2563eb'],
  green400: P['4ade80'],
  green600: P['16a34a'],
  red400: P['f87171'],
  red600: P['dc2626'],
  violet400: P['a78bfa'],
  violet600: P['7c3aed'],
};

/* ═════════ cpv-palette.ts ═════════ */
/* Customer payment view (CustomerPaymentView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomerPaymentView.tsx */

export const CPV_COLORS = {
  amber400: P['fbbf24'],
  amber600: P['d97706'],
  green400: P['4ade80'],
  green600: P['16a34a'],
  red100: P['fee2e2'],
  red400: P['f87171'],
  red600: P['dc2626'],
};

/* ═════════ csv-palette.ts ═════════ */
/* Customer statement (CustomerStatementView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomerStatementView.tsx */

export const CSV_COLORS = {
  blue400: P['60a5fa'],
  blue600: P['2563eb'],
  green400: P['4ade80'],
  green600: P['16a34a'],
  red400: P['f87171'],
  red600: P['dc2626'],
};
