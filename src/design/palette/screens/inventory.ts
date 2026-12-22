/**
 * عائلة ألوان «المخزون والمستودعات» — المخزون، إضافة مخزون، المستودعات، التغليف، الباركود، تصنيفات المخزون
 * ---------------------------------------------------------------------------
 * 6 لوحات كانت في 6 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * المصدر الوحيد للقيم الخام: P المولَّد من توكنات --p-* في
 * src/design/styles/01-tokens.css — ممنوع كتابة hex هنا، ولا قاموس أسماء وسيط.
 */
import { P } from '../../system/palette';

/* ═════════ iv-palette.ts ═════════ */
/* Inventory view (InventoryView.tsx) — المصدر الوحيد لألوان src/components/sections/views/InventoryView.tsx */

export const IV_COLORS = {
  amber500: P['f59e0b'],
  amber600: P['d97706'],
  green400: P['4ade80'],
  green600: P['16a34a'],
  green700: P['15803d'],
  orange400: P['fb923c'],
  orange600: P['ea580c'],
  purple500: P['a855f7'],
  purple600: P['9333ea'],
  red100: P['fee2e2'],
  red400: P['f87171'],
  red600: P['dc2626'],
  red700: P['b91c1c'],
};

/* ═════════ inva-palette.ts ═════════ */
/* Inventory add view (InventoryAddView.tsx) — المصدر الوحيد لألوان src/components/sections/views/InventoryAddView.tsx */

export const INVA_COLORS = {
  red100: P['fee2e2'],
  red600: P['dc2626'],
};

/* ═════════ wh-palette.ts ═════════ */
/* Warehouses view (WarehousesView.tsx) — المصدر الوحيد لألوان src/components/sections/views/WarehousesView.tsx */

export const WH_COLORS = {
  cyan400: P['22d3ee'],
  cyan600: P['0891b2'],
  indigo100: P['e0e7ff'],
  indigo400: P['818cf8'],
  indigo50: P['eef2ff'],
  indigo600: P['4f46e5'],
  orange400: P['fb923c'],
  orange700: P['c2410c'],
  red100: P['fee2e2'],
  red600: P['dc2626'],
  teal400: P['2dd4bf'],
  teal600: P['0d9488'],
};

/* ═════════ pkg-palette.ts ═════════ */
/* Packaging view (PackagingView.tsx) — المصدر الوحيد لألوان src/components/sections/views/PackagingView.tsx */

export const PKG_COLORS = {
  amber600: P['d97706'],
  blue400: P['60a5fa'],
  blue600: P['2563eb'],
  fuchsia50: P['fdf4ff'],
  fuchsia700: P['a21caf'],
  green400: P['4ade80'],
  green600: P['16a34a'],
  red100: P['fee2e2'],
  red400: P['f87171'],
  red600: P['dc2626'],
  slate200: P['e2e8f0'],
  slate500: P['64748b'],
  slate600: P['475569'],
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
  amber400: P['fbbf24'],
  amber600: P['d97706'],
  blue400: P['60a5fa'],
  blue600: P['2563eb'],
  cyan400: P['22d3ee'],
  cyan600: P['0891b2'],
  fuchsia400: P['e879f9'],
  fuchsia600: P['c026d3'],
  green400: P['4ade80'],
  green600: P['16a34a'],
  indigo400: P['818cf8'],
  indigo600: P['4f46e5'],
  orange400: P['fb923c'],
  orange600: P['ea580c'],
  pink300: P['f9a8d4'],
  pink400: P['f472b6'],
  pink500: P['ec4899'],
  pink600: P['db2777'],
  red400: P['f87171'],
  red600: P['dc2626'],
  rose400: P['fb7185'],
  rose600: P['e11d48'],
  sky400: P['38bdf8'],
  sky600: P['0284c7'],
  slate400: P['94a3b8'],
  slate600: P['475569'],
  teal400: P['2dd4bf'],
  teal600: P['0d9488'],
  violet400: P['a78bfa'],
  violet600: P['7c3aed'],
  yellow500: P['eab308'],
  yellow700: P['a16207'],
};
