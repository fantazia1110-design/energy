/**
 * عائلة ألوان «الإعدادات» — الإعدادات، الأكاديمية، الكتب
 * ---------------------------------------------------------------------------
 * 1 لوحة كانت في 1 ملفًا منفصلًا، مجمَّعة هنا بدون
 * أي تغيير في الأسماء أو القيم. المصدر الوحيد للقيم الخام هو P المولَّد من
 * توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { CORE_COLORS_W } from '../../palette-core';

/* ═════════ bkv-palette.ts ═════════ */
/* Books view (BooksView.tsx) — المصدر الوحيد لألوان src/components/settings/BooksView.tsx */

export const BKV_COLORS = {
  amber400: CORE_COLORS_W.amber400,
  amber600: CORE_COLORS_W.amber600,
  green400: CORE_COLORS_W.green400,
  green600: CORE_COLORS_W.green600,
  violet400: CORE_COLORS_W.violet400,
  violet600: CORE_COLORS_W.violet600,
  red100: CORE_COLORS_W.red100,
  red600: CORE_COLORS_W.red600,
};
