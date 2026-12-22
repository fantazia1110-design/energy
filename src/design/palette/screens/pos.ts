/**
 * عائلة ألوان «نقطة البيع» — شاشة الكاشير وأجزاؤها
 * ---------------------------------------------------------------------------
 * لوحة واحدة كانت في ملف مستقل، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { SHARED_COLORS } from '../shared';

/* ═════════ posp-palette.ts ═════════ */
/* POS view parts (PosView.parts.ts) — المصدر الوحيد لألوان src/components/sections/views/PosView.parts.ts */

export const POSP_COLORS = {
  black: SHARED_COLORS.black,
  white: SHARED_COLORS.white,
};
