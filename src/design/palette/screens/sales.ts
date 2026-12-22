/**
 * عائلة ألوان «المبيعات والفواتير» — المبيعات، الفواتير، تفاصيل الفاتورة، نموذج الفاتورة
 * ---------------------------------------------------------------------------
 * 4 لوحات كانت في 4 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { SHARED_COLORS } from '../shared';

/* ═════════ sls-palette.ts ═════════ */
/* Sales view (SalesView.tsx) — المصدر الوحيد لألوان src/components/sections/views/SalesView.tsx */

export const SLS_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber500: SHARED_COLORS.amber500,
  amber600: SHARED_COLORS.amber600,
  amber700: SHARED_COLORS.amber700,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  blue800: SHARED_COLORS.blue800,
  green200: SHARED_COLORS.green200,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  slate500: SHARED_COLORS.slate500,
  slate600: SHARED_COLORS.slate600,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
};

/* ═════════ inv-palette.ts ═════════ */
/* Invoices view (InvoicesView.tsx) — المصدر الوحيد لألوان src/components/sections/views/InvoicesView.tsx */

export const INV_COLORS = {
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  blue700: SHARED_COLORS.blue700,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  orange100: SHARED_COLORS.orange100,
  orange300: SHARED_COLORS.orange300,
  orange600: SHARED_COLORS.orange600,
  orange700: SHARED_COLORS.orange700,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  slate500: SHARED_COLORS.slate500,
  slate600: SHARED_COLORS.slate600,
};

/* ═════════ idv-palette.ts ═════════ */
/* Invoice detail view (InvoiceDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/InvoiceDetailView.tsx */

export const IDV_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber700: SHARED_COLORS.amber700,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
};

/* ═════════ infv-palette.ts ═════════ */
/* Invoice form view (InvoiceFormView.tsx) — المصدر الوحيد لألوان src/components/sections/views/InvoiceFormView.tsx */

export const INFV_COLORS = {
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
};
