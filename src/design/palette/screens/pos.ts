/**
 * عائلة ألوان «نقطة البيع» — شاشة الكاشير وأجزاؤها
 * ---------------------------------------------------------------------------
 * 1 لوحة كانت في 1 ملفًا منفصلًا، مجمَّعة هنا بدون
 * أي تغيير في الأسماء أو القيم. المصدر الوحيد للقيم الخام هو P المولَّد من
 * توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { P } from '../../system/palette';

/* ═════════ posp-palette.ts ═════════ */
/* POS view parts (PosView.parts.ts) — المصدر الوحيد لألوان src/components/sections/views/PosView.parts.ts */

export const POSP_COLORS = {
  black: P['000000'],
  white: P['ffffff'],
};
