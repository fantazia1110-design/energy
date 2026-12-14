/**
 * عائلة ألوان «نقطة البيع» — شاشة الكاشير وأجزاؤها
 * ---------------------------------------------------------------------------
 * لوحة واحدة كانت في ملف مستقل، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * المصدر الوحيد للقيم الخام: P المولَّد من توكنات --p-* في
 * src/design/styles/01-tokens.css — ممنوع كتابة hex هنا، ولا قاموس أسماء وسيط.
 */
import { P } from '../../system/palette';

/* ═════════ posp-palette.ts ═════════ */
/* POS view parts (PosView.parts.ts) — المصدر الوحيد لألوان src/components/sections/views/PosView.parts.ts */

export const POSP_COLORS = {
  black: P['000000'],
  white: P['ffffff'],
};
