/**
 * عائلة ألوان «العملاء» — العملاء، نموذج العميل، تفاصيل العميل، سداد العميل، كشف الحساب
 * ---------------------------------------------------------------------------
 * 5 لوحات كانت في 5 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { P } from '../../system/palette';
import { SHARED_COLORS } from '../shared';

/* ═════════ cus-palette.ts ═════════ */
/* Customers view (CustomersView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomersView.tsx */

export const CUS_COLORS = {
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  orange400: SHARED_COLORS.orange400,
  orange600: SHARED_COLORS.orange600,
  red100: SHARED_COLORS.red100,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  sky100: P['e0f2fe'],
  sky300: P['7dd3fc'],
  sky500: SHARED_COLORS.sky500,
};

/* ═════════ cusf-palette.ts ═════════ */
/* Customer form (CustomerFormView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomerFormView.tsx */

export const CUSF_COLORS = {
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
};

/* ═════════ cdv-palette.ts ═════════ */
/* Customer detail view (CustomerDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomerDetailView.tsx */

export const CDV_COLORS = {
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
};

/* ═════════ cpv-palette.ts ═════════ */
/* Customer payment view (CustomerPaymentView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomerPaymentView.tsx */

export const CPV_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  red100: SHARED_COLORS.red100,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
};

/* ═════════ csv-palette.ts ═════════ */
/* Customer statement (CustomerStatementView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomerStatementView.tsx */

export const CSV_COLORS = {
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
};
