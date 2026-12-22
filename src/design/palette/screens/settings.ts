/**
 * عائلة ألوان «الإعدادات» — الإعدادات، الأكاديمية، الكتب
 * ---------------------------------------------------------------------------
 * لوحة واحدة كانت في ملف مستقل، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { SHARED_COLORS } from '../shared';

/* ═════════ bkv-palette.ts ═════════ */
/* Books view (BooksView.tsx) — المصدر الوحيد لألوان src/components/settings/BooksView.tsx */

export const BKV_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
};
