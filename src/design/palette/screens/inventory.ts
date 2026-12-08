/**
 * عائلة ألوان «المخزون والمستودعات» — المخزون، إضافة مخزون، المستودعات، التغليف، الباركود، تصنيفات المخزون
 * ---------------------------------------------------------------------------
 * 6 لوحة كانت في 6 ملفًا منفصلًا، مجمَّعة هنا بدون
 * أي تغيير في الأسماء أو القيم. المصدر الوحيد للقيم الخام هو P المولَّد من
 * توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { P } from '../../system/palette';
import { CORE_COLORS_W } from '../../palette-core';

/* ═════════ iv-palette.ts ═════════ */
/* Inventory view (InventoryView.tsx) — المصدر الوحيد لألوان src/components/sections/views/InventoryView.tsx */

export const IV_COLORS = {
  amber500: CORE_COLORS_W.amber500,
  amber600: CORE_COLORS_W.amber600,
  green400: CORE_COLORS_W.green400,
  green600: CORE_COLORS_W.green600,
  green700: CORE_COLORS_W.green700,
  orange400: CORE_COLORS_W.orange400,
  orange600: CORE_COLORS_W.orange600,
  purple500: CORE_COLORS_W.purple500,
  purple600: CORE_COLORS_W.purple600,
  red100: CORE_COLORS_W.red100,
  red400: CORE_COLORS_W.red400,
  red600: CORE_COLORS_W.red600,
  red700: CORE_COLORS_W.red700,
};

/* ═════════ inva-palette.ts ═════════ */
/* Inventory add view (InventoryAddView.tsx) — المصدر الوحيد لألوان src/components/sections/views/InventoryAddView.tsx */

export const INVA_COLORS = {
  red100: CORE_COLORS_W.red100,
  red600: CORE_COLORS_W.red600,
};

/* ═════════ wh-palette.ts ═════════ */
/* Warehouses view (WarehousesView.tsx) — المصدر الوحيد لألوان src/components/sections/views/WarehousesView.tsx */

export const WH_COLORS = {
  cyan400: CORE_COLORS_W.cyan400,
  cyan600: CORE_COLORS_W.cyan600,
  indigo100: CORE_COLORS_W.indigo100,
  indigo400: CORE_COLORS_W.indigo400,
  indigo50: CORE_COLORS_W.indigo50,
  indigo600: CORE_COLORS_W.indigo600,
  orange400: CORE_COLORS_W.orange400,
  orange700: CORE_COLORS_W.orange700,
  red100: CORE_COLORS_W.red100,
  red600: CORE_COLORS_W.red600,
  teal400: CORE_COLORS_W.teal400,
  teal600: CORE_COLORS_W.teal600,
};

/* ═════════ pkg-palette.ts ═════════ */
/* Packaging view (PackagingView.tsx) — المصدر الوحيد لألوان src/components/sections/views/PackagingView.tsx */

export const PKG_COLORS = {
  amber600: CORE_COLORS_W.amber600,
  blue400: CORE_COLORS_W.blue400,
  blue600: CORE_COLORS_W.blue600,
  fuchsia50: CORE_COLORS_W.fuchsia50,
  fuchsia700: CORE_COLORS_W.fuchsia700,
  green400: CORE_COLORS_W.green400,
  green600: CORE_COLORS_W.green600,
  red100: CORE_COLORS_W.red100,
  red400: CORE_COLORS_W.red400,
  red600: CORE_COLORS_W.red600,
  slate200: CORE_COLORS_W.slate200,
  slate500: CORE_COLORS_W.slate500,
  slate600: CORE_COLORS_W.slate600,
  white: P['ffffff'],
};

/* ═════════ bcd-palette.ts ═════════ */
/* Barcode (barcode.ts) — المصدر الوحيد لألوان src/lib/barcode.ts */

export const BCD_COLORS = {
  black: P['000000'],
  white: P['ffffff'],
};

/* ═════════ cst-palette.ts ═════════ */
/* Category store (category-store.ts) — المصدر الوحيد لألوان src/lib/category-store.ts */

export const CST_COLORS = {
  amber400: CORE_COLORS_W.amber400,
  amber600: CORE_COLORS_W.amber600,
  blue400: CORE_COLORS_W.blue400,
  blue600: CORE_COLORS_W.blue600,
  cyan400: CORE_COLORS_W.cyan400,
  cyan600: CORE_COLORS_W.cyan600,
  fuchsia400: CORE_COLORS_W.fuchsia400,
  fuchsia600: CORE_COLORS_W.fuchsia600,
  green400: CORE_COLORS_W.green400,
  green600: CORE_COLORS_W.green600,
  indigo400: CORE_COLORS_W.indigo400,
  indigo600: CORE_COLORS_W.indigo600,
  orange400: CORE_COLORS_W.orange400,
  orange600: CORE_COLORS_W.orange600,
  pink300: CORE_COLORS_W.pink300,
  pink400: CORE_COLORS_W.pink400,
  pink500: CORE_COLORS_W.pink500,
  pink600: CORE_COLORS_W.pink600,
  red400: CORE_COLORS_W.red400,
  red600: CORE_COLORS_W.red600,
  rose400: CORE_COLORS_W.rose400,
  rose600: CORE_COLORS_W.rose600,
  sky400: CORE_COLORS_W.sky400,
  sky600: CORE_COLORS_W.sky600,
  slate400: CORE_COLORS_W.slate400,
  slate600: CORE_COLORS_W.slate600,
  teal400: CORE_COLORS_W.teal400,
  teal600: CORE_COLORS_W.teal600,
  violet400: CORE_COLORS_W.violet400,
  violet600: CORE_COLORS_W.violet600,
  yellow500: CORE_COLORS_W.yellow500,
  yellow700: CORE_COLORS_W.yellow700,
};
