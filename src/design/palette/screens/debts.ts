/**
 * عائلة ألوان «الديون» — الديون، تحصيل الديون، تفاصيل التحصيل
 * ---------------------------------------------------------------------------
 * 3 لوحات كانت في 3 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * المصدر الوحيد للقيم الخام: P المولَّد من توكنات --p-* في
 * src/design/styles/01-tokens.css — ممنوع كتابة hex هنا، ولا قاموس أسماء وسيط.
 */
import { P } from '../../system/palette';

/* ═════════ dbv-palette.ts ═════════ */
/* Debts view (DebtsView.tsx) — المصدر الوحيد لألوان src/components/sections/views/DebtsView.tsx */

export const DBV_COLORS = {
  amber500: P['f59e0b'],
  amber600: P['d97706'],
  blue400: P['60a5fa'],
  blue600: P['2563eb'],
  green600: P['16a34a'],
  green700: P['15803d'],
  orange400: P['fb923c'],
  orange600: P['ea580c'],
  pink100: P['fce7f3'],
  red400: P['f87171'],
  red600: P['dc2626'],
  red700: P['b91c1c'],
  rose300: P['fda4af'],
  rose600: P['e11d48'],
  sky600: P['0284c7'],
  sky700: P['0369a1'],
};

/* ═════════ dbc-palette.ts ═════════ */
/* Debts collect view (DebtsCollectView.tsx) — المصدر الوحيد لألوان src/components/sections/views/DebtsCollectView.tsx */

export const DBC_COLORS = {
  amber400: P['fbbf24'],
  amber500: P['f59e0b'],
  amber600: P['d97706'],
  green400: P['4ade80'],
  green600: P['16a34a'],
  green700: P['15803d'],
  pink100: P['fce7f3'],
  red400: P['f87171'],
  red600: P['dc2626'],
  red700: P['b91c1c'],
  rose600: P['e11d48'],
  sky600: P['0284c7'],
  sky700: P['0369a1'],
  slate500: P['64748b'],
  slate600: P['475569'],
  violet400: P['a78bfa'],
  violet600: P['7c3aed'],
};

/* ═════════ dcv-palette.ts ═════════ */
/* Debts collect detail (DebtsCollectDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/DebtsCollectDetailView.tsx */

export const DCV_COLORS = {
  amber500: P['f59e0b'],
  amber600: P['d97706'],
  green600: P['16a34a'],
  green700: P['15803d'],
  red500: P['ef4444'],
  red600: P['dc2626'],
  red700: P['b91c1c'],
  rose600: P['e11d48'],
  sky600: P['0284c7'],
  sky700: P['0369a1'],
  slate500: P['64748b'],
  slate600: P['475569'],
};
