/**
 * عائلة ألوان «العملاء» — العملاء، نموذج العميل، تفاصيل العميل، سداد العميل، كشف الحساب
 * ---------------------------------------------------------------------------
 * 5 لوحة كانت في 5 ملفًا منفصلًا، مجمَّعة هنا بدون
 * أي تغيير في الأسماء أو القيم. المصدر الوحيد للقيم الخام هو P المولَّد من
 * توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { CORE_COLORS_W } from '../../palette-core';

/* ═════════ cus-palette.ts ═════════ */
/* Customers view (CustomersView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomersView.tsx */

export const CUS_COLORS = {
  green400: CORE_COLORS_W.green400,
  green600: CORE_COLORS_W.green600,
  orange400: CORE_COLORS_W.orange400,
  orange600: CORE_COLORS_W.orange600,
  red100: CORE_COLORS_W.red100,
  red400: CORE_COLORS_W.red400,
  red600: CORE_COLORS_W.red600,
  sky100: CORE_COLORS_W.sky100,
  sky300: CORE_COLORS_W.sky300,
  sky500: CORE_COLORS_W.sky500,
};

/* ═════════ cusf-palette.ts ═════════ */
/* Customer form (CustomerFormView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomerFormView.tsx */

export const CUSF_COLORS = {
  red100: CORE_COLORS_W.red100,
  red600: CORE_COLORS_W.red600,
};

/* ═════════ cdv-palette.ts ═════════ */
/* Customer detail view (CustomerDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomerDetailView.tsx */

export const CDV_COLORS = {
  blue400: CORE_COLORS_W.blue400,
  blue600: CORE_COLORS_W.blue600,
  green400: CORE_COLORS_W.green400,
  green600: CORE_COLORS_W.green600,
  red400: CORE_COLORS_W.red400,
  red600: CORE_COLORS_W.red600,
  violet400: CORE_COLORS_W.violet400,
  violet600: CORE_COLORS_W.violet600,
};

/* ═════════ cpv-palette.ts ═════════ */
/* Customer payment view (CustomerPaymentView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomerPaymentView.tsx */

export const CPV_COLORS = {
  amber400: CORE_COLORS_W.amber400,
  amber600: CORE_COLORS_W.amber600,
  green400: CORE_COLORS_W.green400,
  green600: CORE_COLORS_W.green600,
  red100: CORE_COLORS_W.red100,
  red400: CORE_COLORS_W.red400,
  red600: CORE_COLORS_W.red600,
};

/* ═════════ csv-palette.ts ═════════ */
/* Customer statement (CustomerStatementView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomerStatementView.tsx */

export const CSV_COLORS = {
  blue400: CORE_COLORS_W.blue400,
  blue600: CORE_COLORS_W.blue600,
  green400: CORE_COLORS_W.green400,
  green600: CORE_COLORS_W.green600,
  red400: CORE_COLORS_W.red400,
  red600: CORE_COLORS_W.red600,
};
