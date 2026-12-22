/**
 * عائلة ألوان «المخزون والمستودعات» — المخزون، إضافة مخزون، المستودعات، التغليف، الباركود، تصنيفات المخزون
 * ---------------------------------------------------------------------------
 * 6 لوحات كانت في 6 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { P } from '../../system/palette';
import { SHARED_COLORS } from '../shared';

/* ═════════ iv-palette.ts ═════════ */
/* Inventory view (InventoryView.tsx) — المصدر الوحيد لألوان src/components/sections/views/InventoryView.tsx */

export const IV_COLORS = {
  amber500: SHARED_COLORS.amber500,
  amber600: SHARED_COLORS.amber600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  orange400: SHARED_COLORS.orange400,
  orange600: SHARED_COLORS.orange600,
  purple500: SHARED_COLORS.purple500,
  purple600: SHARED_COLORS.purple600,
  red100: SHARED_COLORS.red100,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
};

/* ═════════ inva-palette.ts ═════════ */
/* Inventory add view (InventoryAddView.tsx) — المصدر الوحيد لألوان src/components/sections/views/InventoryAddView.tsx */

export const INVA_COLORS = {
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
};

/* ═════════ wh-palette.ts ═════════ */
/* Warehouses view (WarehousesView.tsx) — المصدر الوحيد لألوان src/components/sections/views/WarehousesView.tsx */

export const WH_COLORS = {
  cyan400: SHARED_COLORS.cyan400,
  cyan600: SHARED_COLORS.cyan600,
  indigo100: SHARED_COLORS.indigo100,
  indigo400: SHARED_COLORS.indigo400,
  indigo50: P['eef2ff'],
  indigo600: SHARED_COLORS.indigo600,
  orange400: SHARED_COLORS.orange400,
  orange700: SHARED_COLORS.orange700,
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
  teal400: SHARED_COLORS.teal400,
  teal600: SHARED_COLORS.teal600,
};

/* ═════════ pkg-palette.ts ═════════ */
/* Packaging view (PackagingView.tsx) — المصدر الوحيد لألوان src/components/sections/views/PackagingView.tsx */

export const PKG_COLORS = {
  amber600: SHARED_COLORS.amber600,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  fuchsia50: P['fdf4ff'],
  fuchsia700: SHARED_COLORS.fuchsia700,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  red100: SHARED_COLORS.red100,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  slate200: P['e2e8f0'],
  slate500: SHARED_COLORS.slate500,
  slate600: SHARED_COLORS.slate600,
  white: SHARED_COLORS.white,
};

/* ═════════ bcd-palette.ts ═════════ */
/* Barcode (barcode.ts) — المصدر الوحيد لألوان src/lib/barcode.ts */

export const BCD_COLORS = {
  black: SHARED_COLORS.black,
  white: SHARED_COLORS.white,
};

/* ═════════ cst-palette.ts ═════════ */
/* Category store (category-store.ts) — المصدر الوحيد لألوان src/lib/category-store.ts */

export const CST_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  cyan400: SHARED_COLORS.cyan400,
  cyan600: SHARED_COLORS.cyan600,
  fuchsia400: SHARED_COLORS.fuchsia400,
  fuchsia600: SHARED_COLORS.fuchsia600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  indigo400: SHARED_COLORS.indigo400,
  indigo600: SHARED_COLORS.indigo600,
  orange400: SHARED_COLORS.orange400,
  orange600: SHARED_COLORS.orange600,
  pink300: SHARED_COLORS.pink300,
  pink400: SHARED_COLORS.pink400,
  pink500: SHARED_COLORS.pink500,
  pink600: SHARED_COLORS.pink600,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  rose400: SHARED_COLORS.rose400,
  rose600: SHARED_COLORS.rose600,
  sky400: SHARED_COLORS.sky400,
  sky600: SHARED_COLORS.sky600,
  slate400: SHARED_COLORS.slate400,
  slate600: SHARED_COLORS.slate600,
  teal400: SHARED_COLORS.teal400,
  teal600: SHARED_COLORS.teal600,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
  yellow500: SHARED_COLORS.yellow500,
  yellow700: SHARED_COLORS.yellow700,
};
