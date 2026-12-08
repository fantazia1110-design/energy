/**
 * عائلة ألوان «المبيعات والفواتير» — المبيعات، الفواتير، تفاصيل الفاتورة، نموذج الفاتورة
 * ---------------------------------------------------------------------------
 * 4 لوحة كانت في 4 ملفًا منفصلًا، مجمَّعة هنا بدون
 * أي تغيير في الأسماء أو القيم. المصدر الوحيد للقيم الخام هو P المولَّد من
 * توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { CORE_COLORS_W } from '../../palette-core';

/* ═════════ sls-palette.ts ═════════ */
/* Sales view (SalesView.tsx) — المصدر الوحيد لألوان src/components/sections/views/SalesView.tsx */

export const SLS_COLORS = {
  amber400: CORE_COLORS_W.amber400,
  amber500: CORE_COLORS_W.amber500,
  amber600: CORE_COLORS_W.amber600,
  amber700: CORE_COLORS_W.amber700,
  blue400: CORE_COLORS_W.blue400,
  blue600: CORE_COLORS_W.blue600,
  blue800: CORE_COLORS_W.blue800,
  green200: CORE_COLORS_W.green200,
  green400: CORE_COLORS_W.green400,
  green600: CORE_COLORS_W.green600,
  green700: CORE_COLORS_W.green700,
  red600: CORE_COLORS_W.red600,
  red700: CORE_COLORS_W.red700,
  slate500: CORE_COLORS_W.slate500,
  slate600: CORE_COLORS_W.slate600,
  violet400: CORE_COLORS_W.violet400,
  violet600: CORE_COLORS_W.violet600,
};

/* ═════════ inv-palette.ts ═════════ */
/* Invoices view (InvoicesView.tsx) — المصدر الوحيد لألوان src/components/sections/views/InvoicesView.tsx */

export const INV_COLORS = {
  blue400: CORE_COLORS_W.blue400,
  blue600: CORE_COLORS_W.blue600,
  blue700: CORE_COLORS_W.blue700,
  green400: CORE_COLORS_W.green400,
  green600: CORE_COLORS_W.green600,
  green700: CORE_COLORS_W.green700,
  orange100: CORE_COLORS_W.orange100,
  orange300: CORE_COLORS_W.orange300,
  orange600: CORE_COLORS_W.orange600,
  orange700: CORE_COLORS_W.orange700,
  red400: CORE_COLORS_W.red400,
  red600: CORE_COLORS_W.red600,
  red700: CORE_COLORS_W.red700,
  slate500: CORE_COLORS_W.slate500,
  slate600: CORE_COLORS_W.slate600,
};

/* ═════════ idv-palette.ts ═════════ */
/* Invoice detail view (InvoiceDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/InvoiceDetailView.tsx */

export const IDV_COLORS = {
  amber400: CORE_COLORS_W.amber400,
  amber700: CORE_COLORS_W.amber700,
  blue400: CORE_COLORS_W.blue400,
  blue600: CORE_COLORS_W.blue600,
  green400: CORE_COLORS_W.green400,
  green600: CORE_COLORS_W.green600,
  red400: CORE_COLORS_W.red400,
  red600: CORE_COLORS_W.red600,
};

/* ═════════ infv-palette.ts ═════════ */
/* Invoice form view (InvoiceFormView.tsx) — المصدر الوحيد لألوان src/components/sections/views/InvoiceFormView.tsx */

export const INFV_COLORS = {
  red100: CORE_COLORS_W.red100,
  red600: CORE_COLORS_W.red600,
};
