/**
 * عائلة ألوان «الإعدادات» — الإعدادات، الأكاديمية، الكتب
 * ---------------------------------------------------------------------------
 * لوحة واحدة كانت في ملف مستقل، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * المصدر الوحيد للقيم الخام: P المولَّد من توكنات --p-* في
 * src/design/styles/01-tokens.css — ممنوع كتابة hex هنا، ولا قاموس أسماء وسيط.
 */
import { P } from '../../system/palette';

/* ═════════ bkv-palette.ts ═════════ */
/* Books view (BooksView.tsx) — المصدر الوحيد لألوان src/components/settings/BooksView.tsx */

export const BKV_COLORS = {
  amber400: P['fbbf24'],
  amber600: P['d97706'],
  green400: P['4ade80'],
  green600: P['16a34a'],
  violet400: P['a78bfa'],
  violet600: P['7c3aed'],
  red100: P['fee2e2'],
  red600: P['dc2626'],
};
