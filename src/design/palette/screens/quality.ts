/**
 * عائلة ألوان «الجودة» — مراقبة الجودة ومخزنها
 * ---------------------------------------------------------------------------
 * لوحتان كانتا في ملفين مستقلين، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * المصدر الوحيد للقيم الخام: P المولَّد من توكنات --p-* في
 * src/design/styles/01-tokens.css — ممنوع كتابة hex هنا، ولا قاموس أسماء وسيط.
 */
import { P } from '../../system/palette';

/* ═════════ qm-palette.ts ═════════ */
/* Quality meta (quality-meta.tsx) — المصدر الوحيد لألوان src/design/quality/quality-meta.tsx */

export const QM_COLORS = {
  amber400: P['fbbf24'],
  amber500: P['f59e0b'],
  amber600: P['d97706'],
  blue300: P['93c5fd'],
  blue400: P['60a5fa'],
  blue500: P['3b82f6'],
  blue600: P['2563eb'],
  blue700: P['1d4ed8'],
  cd98200: P['d98200'],
  cffd24a: P['ffd24a'],
  cfff7d1: P['fff7d1'],
  cyan300: P['67e8f9'],
  cyan400: P['22d3ee'],
  cyan500: P['06b6d4'],
  cyan600: P['0891b2'],
  cyan700: P['0e7490'],
  emerald300: P['6ee7b7'],
  emerald400: P['34d399'],
  emerald500: P['10b981'],
  emerald600: P['059669'],
  emerald700: P['047857'],
  indigo300: P['a5b4fc'],
  indigo400: P['818cf8'],
  indigo500: P['6366f1'],
  indigo600: P['4f46e5'],
  indigo700: P['4338ca'],
  orange400: P['fb923c'],
  orange600: P['ea580c'],
  pink300: P['f9a8d4'],
  pink400: P['f472b6'],
  pink500: P['ec4899'],
  pink600: P['db2777'],
  pink700: P['be185d'],
  red200: P['fecaca'],
  red400: P['f87171'],
  red500: P['ef4444'],
  red600: P['dc2626'],
  red700: P['b91c1c'],
  slate300: P['cbd5e1'],
  slate400: P['94a3b8'],
  slate500: P['64748b'],
  slate600: P['475569'],
  slate700: P['334155'],
  violet400: P['a78bfa'],
  violet500: P['8b5cf6'],
  violet600: P['7c3aed'],
  violet700: P['6d28d9'],
  violet800: P['5b21b6'],
  yellow300: P['fde047'],
  yellow500: P['eab308'],
  yellow600: P['ca8a04'],
  yellow700: P['a16207'],
  yellow800: P['854d0e'],
};

/* ═════════ qs-palette.ts ═════════ */
/* Quality store (quality-store.ts) — المصدر الوحيد لألوان src/lib/quality-store.ts */

export const QS_COLORS = {
  amber200: P['fde68a'],
  amber500: P['f59e0b'],
  blue300: P['93c5fd'],
  blue600: P['2563eb'],
  violet400: P['a78bfa'],
  violet600: P['7c3aed'],
};
