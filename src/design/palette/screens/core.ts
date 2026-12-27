/**
 * عائلة ألوان «النواة والهيكل» — الهيكل، الأشرطة، الثيمات، التوكنات، لوحة الصفحة الجذرية، عناصر التحكم البصرية، لوحات مشتركة للجداول التجريبية و«الطوابق»
 * ---------------------------------------------------------------------------
 * 10 لوحات كانت في 10 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { MODULE_PALETTE, SHARED_COLORS, P } from '../shared';

export { SECTION_PALETTE } from '../shared';
export type { ModuleOverride } from '../shared';

/* ═════════ default-palette.ts ═════════ */
/**
 * Raw default palette for the design system (single source per Centralization).
 * Consumed by src/lib/design-tokens.ts; values were moved here from the
 * legacy module so every raw color lives in src/design.
 */

export interface DesignColors {
  primary: string; primaryLight: string; primaryDark: string;
  secondary: string; secondaryLight: string; accent: string;
  background: string; surface: string; surfaceHover: string;
  border: string; textPrimary: string; textSecondary: string; textMuted: string;
  btnPrimary: string; btnSave: string; btnSuccess: string; btnWarning: string; btnDanger: string; btnInfo: string; btnNeutral: string;
  success: string; successBg: string; warning: string; warningBg: string; error: string; errorBg: string; info: string; infoBg: string;
  badgeNeutral: string; badgeBlue: string; badgeIndigo: string; badgeGreen: string; badgeAmber: string; badgeOrange: string; badgeRed: string;
  tableHead: string; tableHeadBg: string;
  inputBg: string; selectBg: string; navBg: string; navActive: string; headerBg: string;
  modalBg: string; modalOverlay: string; tableRowHover: string; cardBorder: string;
}

export const DEFAULT_COLORS: DesignColors = {
  primary: P['6d28d9'], primaryLight: P['8b5cf6'], primaryDark: P['5b21b6'],
  secondary: P['10b981'], secondaryLight: P['34d399'], accent: P['8b5cf6'],
  background: P['f0f4f8'], surface: P['ffffff'], surfaceHover: P['f8fafc'],
  /* textMuted يُكتب على <html> عبر applyThemeTokens فيتغلب على :root،
     لذلك لازم يطابق --ds-theme-text-muted المركزي (يعدّي AA على الأسطح الفاتحة). */
  border: P['e2e8f0'], textPrimary: P['0f172a'], textSecondary: P['475569'], textMuted: P['5f6f84'],
  btnPrimary: P['2563eb'], btnSave: P['2563eb'], btnSuccess: P['16a34a'], btnWarning: P['d97706'], btnDanger: P['dc2626'], btnInfo: P['0891b2'], btnNeutral: P['475569'],
  success: P['22c55e'], successBg: P['dcfce7'], warning: P['f59e0b'], warningBg: P['fef3c7'],
  error: P['ef4444'], errorBg: P['fee2e2'], info: P['7c3aed'], infoBg: P['ede9fe'],
  badgeNeutral: P['64748b'], badgeBlue: P['2563eb'], badgeIndigo: P['6366f1'], badgeGreen: P['16a34a'], badgeAmber: P['f59e0b'], badgeOrange: P['ea580c'], badgeRed: P['dc2626'],
  tableHead: P['1e293b'], tableHeadBg: P['f1f5f9'],
  inputBg: P['ffffff'], selectBg: P['ffffff'], navBg: P['ffffff'], navActive: P['6d28d9'], headerBg: P['ffffff'],
  modalBg: P['ffffff'], modalOverlay: P['rgba-2-6-23-0-5'], tableRowHover: P['f8fafc'], cardBorder: P['rgba-255-255-255-0-8'],
};

/** ألوان الوحدات الافتراضية — بالمرجع من المصدر المركزي الوحيد
    (MODULE_PALETTE في ../shared.ts)، لا نسخة ثانية هنا. */
export const DEFAULT_MODULES = MODULE_PALETTE;

/* ═════════ token-palette.ts ═════════ */
/**
 * Raw color values used by design-tokens.ts for built-in themes and fallbacks.
 * Authoritative CSS tokens live in palette.css; these are needed by JS theme objects.
 */
export const DT_COLORS = {
  amber50: SHARED_COLORS.amber50,
  amber600: SHARED_COLORS.amber600,
  amber700: SHARED_COLORS.amber700,
  amber800: SHARED_COLORS.amber800,
  amber800_25: P['rgb-146-64-14-0-25'],
  amber900: SHARED_COLORS.amber900,
  black: SHARED_COLORS.black,
  black08: P['rgb-0-0-0-0-08'],
  black10: P['rgb-0-0-0-0-1'],
  blue500: SHARED_COLORS.blue500,
  blue600: SHARED_COLORS.blue600,
  blue800: SHARED_COLORS.blue800,
  slate400: SHARED_COLORS.slate400,
  slate50: P['f8fafc'],
  slate700: SHARED_COLORS.slate700,
  slate800: P['1e293b'],
  slate900_50: P['rgba-2-6-23-0-5'],
  stone600: SHARED_COLORS.stone600,
  teal500: P['14b8a6'],
  violet400: SHARED_COLORS.violet400,
  violet50: P['faf5ff'],
  violet600: SHARED_COLORS.violet600,
  violet600_20: P['rgb-124-58-237-0-2'],
  violet700: SHARED_COLORS.violet700,
  white: SHARED_COLORS.white,
  white80: P['rgba-255-255-255-0-8'],
} as const;

/* ═════════ theme-palette.ts ═════════ */
/**
 * Single source for the 20 built-in visual themes.
 * Re-exported by src/lib/visual-control.ts and consumed by
 * src/lib/design-tokens.ts — no caller declares these values again.
 */
export interface ThemePalette {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  background: string;
  surface: string;
  accent: string;
  textPrimary: string;
  radius: string;
}

export const THEME_PALETTES: ThemePalette[] = [
  { id: 'bravo-default', name: 'افتراضي BRAVO', primary: P['6d28d9'], secondary: P['10b981'], background: P['f0f4f8'], surface: P['ffffff'], accent: P['8b5cf6'], textPrimary: P['0f172a'], radius: 'var(--p-rem-1-5)' },
  { id: 'calm-pro', name: 'احترافي هادئ', primary: P['2563eb'], secondary: P['0ea5e9'], background: P['f8fafc'], surface: P['ffffff'], accent: P['3b82f6'], textPrimary: P['0f172a'], radius: 'var(--p-rem-1)' },
  { id: 'modern', name: 'عصري', primary: P['7c3aed'], secondary: P['14b8a6'], background: P['faf5ff'], surface: P['ffffff'], accent: P['a78bfa'], textPrimary: P['1e1b4b'], radius: 'var(--p-rem-1-75)' },
  { id: 'luxury', name: 'فاخر', primary: P['92400e'], secondary: P['d97706'], background: P['fffbeb'], surface: P['ffffff'], accent: P['b45309'], textPrimary: P['451a03'], radius: 'var(--p-rem-0-75)' },
  { id: 'contrast', name: 'عالي التباين', primary: P['000000'], secondary: P['1e293b'], background: P['ffffff'], surface: P['ffffff'], accent: P['334155'], textPrimary: P['000000'], radius: 'var(--p-rem-0-5)' },
  { id: 'royal-blue', name: 'أزرق ملكي', primary: P['1e40af'], secondary: P['3b82f6'], background: P['eff6ff'], surface: P['ffffff'], accent: P['2563eb'], textPrimary: P['0c1a3d'], radius: 'var(--p-rem-1)' },
  { id: 'emerald', name: 'زمردي', primary: P['047857'], secondary: P['10b981'], background: P['ecfdf5'], surface: P['ffffff'], accent: P['059669'], textPrimary: P['022c22'], radius: 'var(--p-rem-1)' },
  { id: 'midnight', name: 'منتصف الليل', primary: P['1e293b'], secondary: P['0ea5e9'], background: P['0f172a'], surface: P['1e293b'], accent: P['38bdf8'], textPrimary: P['f8fafc'], radius: 'var(--p-rem-0-75)' },
  { id: 'pure-white', name: 'أبيض نقي', primary: P['0f172a'], secondary: P['64748b'], background: P['ffffff'], surface: P['ffffff'], accent: P['475569'], textPrimary: P['0f172a'], radius: 'var(--p-rem-0-5)' },
  { id: 'graphite', name: 'جرافيت', primary: P['374151'], secondary: P['6b7280'], background: P['f9fafb'], surface: P['ffffff'], accent: P['4b5563'], textPrimary: P['111827'], radius: 'var(--p-rem-0-5)' },
  { id: 'ocean', name: 'محيطي', primary: P['0369a1'], secondary: P['0891b2'], background: P['f0f9ff'], surface: P['ffffff'], accent: P['0284c7'], textPrimary: P['082f49'], radius: 'var(--p-rem-1-25)' },
  { id: 'sapphire', name: 'ياقوتي', primary: P['1d4ed8'], secondary: P['6366f1'], background: P['eef2ff'], surface: P['ffffff'], accent: P['4338ca'], textPrimary: P['172554'], radius: 'var(--p-rem-1)' },
  { id: 'forest', name: 'غاباتي', primary: P['166534'], secondary: P['15803d'], background: P['f0fdf4'], surface: P['ffffff'], accent: P['16a34a'], textPrimary: P['052e16'], radius: 'var(--p-rem-1)' },
  { id: 'burgundy', name: 'عنابي', primary: P['881337'], secondary: P['be123c'], background: P['fff1f2'], surface: P['ffffff'], accent: P['9f1239'], textPrimary: P['4c0519'], radius: 'var(--p-rem-1)' },
  { id: 'copper', name: 'نحاسي', primary: P['9a3412'], secondary: P['c2410c'], background: P['fff7ed'], surface: P['ffffff'], accent: P['ea580c'], textPrimary: P['431407'], radius: 'var(--p-rem-0-75)' },
  { id: 'silver', name: 'فضي', primary: P['475569'], secondary: P['94a3b8'], background: P['f8fafc'], surface: P['ffffff'], accent: P['64748b'], textPrimary: P['1e293b'], radius: 'var(--p-rem-0-5)' },
  { id: 'violet', name: 'بنفسجي', primary: P['6d28d9'], secondary: P['7c3aed'], background: P['f5f3ff'], surface: P['ffffff'], accent: P['8b5cf6'], textPrimary: P['2e1065'], radius: 'var(--p-rem-1-5)' },
  { id: 'teal', name: 'فيروزي', primary: P['0f766e'], secondary: P['0d9488'], background: P['f0fdfa'], surface: P['ffffff'], accent: P['14b8a6'], textPrimary: P['042f2e'], radius: 'var(--p-rem-1)' },
  { id: 'rose', name: 'وردي', primary: P['be123c'], secondary: P['e11d48'], background: P['fff1f2'], surface: P['ffffff'], accent: P['f43f5e'], textPrimary: P['4c0519'], radius: 'var(--p-rem-1-25)' },
  { id: 'sand', name: 'رملي', primary: P['a16207'], secondary: P['ca8a04'], background: P['fefce8'], surface: P['ffffff'], accent: P['d97706'], textPrimary: P['422006'], radius: 'var(--p-rem-1)' },
];

/* ═════════ sections-palette.ts ═════════ */
/**
 * هوية الأقسام وألوان الوحدات معرَّفة مرة واحدة في ../shared.ts
 * (SECTION_PALETTE / MODULE_PALETTE) ومُعاد تصديرها من أعلى هذا الملف
 * حتى لا تتغير أي استيرادات قائمة.
 */

/* ═════════ shell-palette.ts ═════════ */
/* Shell — الألوان الخام المطلوبة لحساب التباين في JS. المصدر CSS في palette.css */

export const SHELL_COLORS = {
  white: SHARED_COLORS.white,
  slate900: SHARED_COLORS.slate900,
};

/* ═════════ sbr-palette.ts ═════════ */
/* Sidebar (Sidebar.tsx) — المصدر الوحيد لألوان src/components/shell/Sidebar.tsx */

export const SBR_COLORS = {
  violet500: SHARED_COLORS.violet500,
  violet600: SHARED_COLORS.violet600,
};

/* ═════════ deck-palette.ts ═════════ */
/* Pricing deck (pricing-deck.ts) — ألوان التصدير تُحقن حرفيًا للـ rasterization */

export const DECK_COLORS = {
  ce9fbee: P['e9fbee'],
  cf6fef9: P['f6fef9'],
  cfdeaea: P['fdeaea'],
  cfff5f5: P['fff5f5'],
  green200: SHARED_COLORS.green200,
  green300: SHARED_COLORS.green300,
  green400: SHARED_COLORS.green400,
  green50: P['f0fdf4'],
  green500: SHARED_COLORS.green500,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  green800: SHARED_COLORS.green800,
  green900: SHARED_COLORS.green900,
  red200: P['fecaca'],
  red300: SHARED_COLORS.red300,
  red400: SHARED_COLORS.red400,
  red50: P['fef2f2'],
  red500: SHARED_COLORS.red500,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  red800: SHARED_COLORS.red800,
  red900: SHARED_COLORS.red900,
  white: SHARED_COLORS.white,
  white2: P['fff'],
};

/* ═════════ demot-palette.ts ═════════ */
/* Demo tables (demoTables.ts) — المصدر الوحيد لألوان src/config/demoTables.ts */

export const DEMOT_COLORS = {
  amber600: SHARED_COLORS.amber600,
  blue700: SHARED_COLORS.blue700,
  c7c6f5d: P['7c6f5d'],
  cyan600: SHARED_COLORS.cyan600,
  emerald600: SHARED_COLORS.emerald600,
  fuchsia600: SHARED_COLORS.fuchsia600,
  green600: SHARED_COLORS.green600,
  orange600: SHARED_COLORS.orange600,
  orange700: SHARED_COLORS.orange700,
  red600: SHARED_COLORS.red600,
  rose600: SHARED_COLORS.rose600,
  sky500: SHARED_COLORS.sky500,
  teal600: SHARED_COLORS.teal600,
  violet500: SHARED_COLORS.violet500,
  violet600: SHARED_COLORS.violet600,
};

/* ═════════ visual-control-palette.ts ═════════ */
/**
 * Raw color values used by the visual-control engine.
 * Authoritative CSS tokens live in palette.css.
 */
export const VC_COLORS = {
  hex_ffffff: P['ffffff'],
  hex_1e40af: P['1e40af'],
  rgb_0_0_0_0_25: P['rgb-0-0-0-0-25'],
  hex_1d4ed8: P['1d4ed8'],
  hex_1e3a8a: P['1e3a8a'],
  hex_eff6ff: P['eff6ff'],
  hex_dbeafe: P['dbeafe'],
  hex_bfdbfe: P['bfdbfe'],
  hex_93c5fd: P['93c5fd'],
  hex_38bdf8: P['38bdf8'],
  rgb_37_99_235_0_5: P['rgb-37-99-235-0-5'],
  rgb_255_255_255_0_55: P['rgb-255-255-255-0-55'],
  rgb_255_255_255_0_8: P['rgb-255-255-255-0-8'],
  rgb_0_0_0_0_18: P['rgb-0-0-0-0-18'],
  rgb_255_255_255_0_75: P['rgb-255-255-255-0-75'],
  rgb_255_255_255_0_85: P['rgb-255-255-255-0-85'],
  hex_e8eef5: P['e8eef5'],
  hex_334155: P['334155'],
  rgb_163_177_198_0_5: P['rgb-163-177-198-0-5'],
  rgb_255_255_255_0_9: P['rgb-255-255-255-0-9'],
  rgb_163_177_198_0_6: P['rgb-163-177-198-0-6'],
  hex_5b21b6: P['5b21b6'],
  rgb_124_58_237_0_45: P['rgb-124-58-237-0-45'],
  rgb_124_58_237_0_55: P['rgb-124-58-237-0-55'],
  hex_475569: P['475569'],
  hex_f1f5f9: P['f1f5f9'],
  hex_e2e8f0: P['e2e8f0'],
  hex_22d3ee: P['22d3ee'],
  rgb_34_211_238_0_55: P['rgb-34-211-238-0-55'],
  rgb_34_211_238_0_25: P['rgb-34-211-238-0-25'],
  rgb_34_211_238_0_8: P['rgb-34-211-238-0-8'],
  rgb_34_211_238_0_4: P['rgb-34-211-238-0-4'],
  hex_059669: P['059669'],
  hex_047857: P['047857'],
  rgb_5_150_105_0_4: P['rgb-5-150-105-0-4'],
  hex_065f46: P['065f46'],
  hex_1e293b: P['1e293b'],
  hex_f5f3ff: P['f5f3ff'],
  hex_ddd6fe: P['ddd6fe'],
  hex_ede9fe: P['ede9fe'],
  hex_f59e0b: P['f59e0b'],
  hex_b45309: P['b45309'],
  hex_92400e: P['92400e'],
  rgb_0_0_0_0_35: P['rgb-0-0-0-0-35'],
  hex_d97706: P['d97706'],
  hex_f8fafc: P['f8fafc'],
  hex_cbd5e1: P['cbd5e1'],
  hex_94a3b8: P['94a3b8'],
  hex_64748b: P['64748b'],
  hex_dc2626: P['dc2626'],
  hex_991b1b: P['991b1b'],
  rgb_220_38_38_0_55: P['rgb-220-38-38-0-55'],
  hex_b91c1c: P['b91c1c'],
  hex_111827: P['111827'],
  hex_fbbf24: P['fbbf24'],
  rgb_217_119_6_0_6: P['rgb-217-119-6-0-6'],
  hex_fde68a: P['fde68a'],
  hex_0ea5e9: P['0ea5e9'],
  hex_0284c7: P['0284c7'],
  hex_0369a1: P['0369a1'],
  hex_a7f3d0: P['a7f3d0'],
  rgb_16_185_129_0_45: P['rgb-16-185-129-0-45'],
  rgb_16_185_129_0_5: P['rgb-16-185-129-0-5'],
  rgb_16_185_129_0_4: P['rgb-16-185-129-0-4'],
  hex_ec4899: P['ec4899'],
  hex_8b5cf6: P['8b5cf6'],
  rgb_236_72_153_0_55: P['rgb-236-72-153-0-55'],
  rgb_255_255_255_0_4: P['rgb-255-255-255-0-4'],
} as const;

/* ═════════ pg-palette.ts ═════════ */
/* Home page (page.tsx) — المصدر الوحيد لألوان src/app/page.tsx */

export const PG_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  blue500: SHARED_COLORS.blue500,
  blue600: SHARED_COLORS.blue600,
  violet500: SHARED_COLORS.violet500,
  violet600: SHARED_COLORS.violet600,
};


/* ═════════ customers.ts (مدمج في core.ts) ═════════ */
/**
 * عائلة ألوان «العملاء» — العملاء، نموذج العميل، تفاصيل العميل، سداد العميل، كشف الحساب
 * ---------------------------------------------------------------------------
 * 5 لوحات كانت في 5 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */

/* ═════════ cus-palette.ts ═════════ */
/* Customers view (CustomersView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomersView.tsx */

export const CUS_COLORS = {
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  orange400: SHARED_COLORS.orange400,
  orange600: SHARED_COLORS.orange600,
  red100: SHARED_COLORS.red100,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  sky100: P['e0f2fe'],
  sky300: P['7dd3fc'],
  sky500: SHARED_COLORS.sky500,
};

/* ═════════ cusf-palette.ts ═════════ */
/* Customer form (CustomerFormView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomerFormView.tsx */

export const CUSF_COLORS = {
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
};

/* ═════════ cdv-palette.ts ═════════ */
/* Customer detail view (CustomerDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomerDetailView.tsx */

export const CDV_COLORS = {
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
};

/* ═════════ cpv-palette.ts ═════════ */
/* Customer payment view (CustomerPaymentView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomerPaymentView.tsx */

export const CPV_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  red100: SHARED_COLORS.red100,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
};

/* ═════════ csv-palette.ts ═════════ */
/* Customer statement (CustomerStatementView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CustomerStatementView.tsx */

export const CSV_COLORS = {
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
};


/* ═════════ debts.ts (مدمج في core.ts) ═════════ */
/**
 * عائلة ألوان «الديون» — الديون، تحصيل الديون، تفاصيل التحصيل
 * ---------------------------------------------------------------------------
 * 3 لوحات كانت في 3 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */

/* ═════════ dbv-palette.ts ═════════ */
/* Debts view (DebtsView.tsx) — المصدر الوحيد لألوان src/components/sections/views/DebtsView.tsx */

export const DBV_COLORS = {
  amber500: SHARED_COLORS.amber500,
  amber600: SHARED_COLORS.amber600,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  orange400: SHARED_COLORS.orange400,
  orange600: SHARED_COLORS.orange600,
  pink100: SHARED_COLORS.pink100,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  rose300: P['fda4af'],
  rose600: SHARED_COLORS.rose600,
  sky600: SHARED_COLORS.sky600,
  sky700: SHARED_COLORS.sky700,
};

/* ═════════ dbc-palette.ts ═════════ */
/* Debts collect view (DebtsCollectView.tsx) — المصدر الوحيد لألوان src/components/sections/views/DebtsCollectView.tsx */

export const DBC_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber500: SHARED_COLORS.amber500,
  amber600: SHARED_COLORS.amber600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  pink100: SHARED_COLORS.pink100,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  rose600: SHARED_COLORS.rose600,
  sky600: SHARED_COLORS.sky600,
  sky700: SHARED_COLORS.sky700,
  slate500: SHARED_COLORS.slate500,
  slate600: SHARED_COLORS.slate600,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
};

/* ═════════ dcv-palette.ts ═════════ */
/* Debts collect detail (DebtsCollectDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/DebtsCollectDetailView.tsx */

export const DCV_COLORS = {
  amber500: SHARED_COLORS.amber500,
  amber600: SHARED_COLORS.amber600,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  red500: SHARED_COLORS.red500,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  rose600: SHARED_COLORS.rose600,
  sky600: SHARED_COLORS.sky600,
  sky700: SHARED_COLORS.sky700,
  slate500: SHARED_COLORS.slate500,
  slate600: SHARED_COLORS.slate600,
};


/* ═════════ expenses.ts (مدمج في core.ts) ═════════ */
/**
 * عائلة ألوان «المصروفات» — المصروفات ونموذج المصروف
 * ---------------------------------------------------------------------------
 * لوحتان كانتا في ملفين مستقلين، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */

/* ═════════ expv-palette.ts ═════════ */
/* Expenses view (ExpensesView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ExpensesView.tsx */

export const EXPV_COLORS = {
  black: SHARED_COLORS.black,
  sky600: SHARED_COLORS.sky600,
  sky700: SHARED_COLORS.sky700,
};

/* ═════════ exf-palette.ts ═════════ */
/* Expense form (ExpenseForm.tsx) — المصدر الوحيد لألوان src/components/sections/views/ExpenseForm.tsx */

export const EXF_COLORS = {
  amber200: SHARED_COLORS.amber200,
  amber400: SHARED_COLORS.amber400,
  amber50: SHARED_COLORS.amber50,
  blue500: SHARED_COLORS.blue500,
  green600: SHARED_COLORS.green600,
  orange500: SHARED_COLORS.orange500,
  pink500: SHARED_COLORS.pink500,
  slate500: SHARED_COLORS.slate500,
  violet500: SHARED_COLORS.violet500,
  yellow500: SHARED_COLORS.yellow500,
  yellow600: SHARED_COLORS.yellow600,
};


/* ═════════ formulas.ts (مدمج في core.ts) ═════════ */
/**
 * عائلة ألوان «التركيبات والمعامل» — معمل التركيبات، التركيبات، نموذج التركيبة، مخزن التركيبات، قوالب المكونات، تكلفة التشغيل، معالج المعمل، بطاقة الخطوات، منتقي المواد، تسعير المنتج، مدير التصنيفات
 * ---------------------------------------------------------------------------
 * 13 لوحة كانت في 13 ملفًا مستقلًا، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */

/* ═════════ formula-lab-palette.ts ═════════ */
/**
 * FormulaLabView — single JS-side source for raw colour values used in
 * component props (accent objects, gradients, status glows). CSS-side
 * equivalents live in src/design/palette.css (--fl-* family).
 */
export const FORMULA_LAB_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber50: P['fff7ed'],
  amber600: SHARED_COLORS.amber600,
  amberBorder: P['ffd867'],
  amberGlow: P['rgba-217-119-6-0-45'],
  green600: SHARED_COLORS.green600,
  greenGlow: P['rgba-22-163-74-0-45'],
  emerald400: SHARED_COLORS.emerald400,
  emerald600: SHARED_COLORS.emerald600,
  emerald700: SHARED_COLORS.emerald700,
  emerald800: SHARED_COLORS.emerald800,
  blue600: SHARED_COLORS.blue600,
  blueGlow: P['rgba-37-99-235-0-45'],
  blue400: SHARED_COLORS.blue400,
  slate500: SHARED_COLORS.slate500,
  slateGlow: P['rgba-100-116-139-0-45'],
  white: SHARED_COLORS.white,
  violet600: SHARED_COLORS.violet600,
  violet400: SHARED_COLORS.violet400,
  violet700: SHARED_COLORS.violet700,
  violet200: P['c4b5fd'],
  violet50: SHARED_COLORS.violet50,
  violet900: SHARED_COLORS.violet900,
  red600: SHARED_COLORS.red600,
  red400: SHARED_COLORS.red400,
  red700: SHARED_COLORS.red700,
  red800: SHARED_COLORS.red800,
} as const;

/* ═════════ flvp-palette.ts ═════════ */
/* Formula lab view parts (FormulaLabView.parts.tsx) — المصدر الوحيد لألوان src/components/sections/views/FormulaLabView.parts.tsx */

export const FLVP_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
};

/* ═════════ formulas-palette.ts ═════════ */
/**
 * FormulasView — single JS-side source for colours passed to props/icons.
 * CSS-side equivalents live in src/design/palette.css (--fv-* family).
 */
export const FORMULAS_COLORS = {
  white: P['fff'],
  violet100: SHARED_COLORS.violet100,
  violet500: SHARED_COLORS.violet500,
  violet600: SHARED_COLORS.violet600,
  blue600: SHARED_COLORS.blue600,
  amber600: SHARED_COLORS.amber600,
  slate500: SHARED_COLORS.slate500,
} as const;

/* ═════════ ff-palette.ts ═════════ */
/**
 * Raw hex values used by FormulaFormView for JS-driven color props and canvas fills.
 * Authoritative CSS tokens live in palette.css.
 */
export const FF_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  emerald400: SHARED_COLORS.emerald400,
  emerald600: SHARED_COLORS.emerald600,
  emerald700: SHARED_COLORS.emerald700,
  emerald800: SHARED_COLORS.emerald800,
  green600: SHARED_COLORS.green600,
  red200: SHARED_COLORS.red200,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  red800: P['b91c1c'],
  red900: P['991b1b'],
  slate500: SHARED_COLORS.slate500,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
  white: SHARED_COLORS.white,
} as const;

/* ═════════ fst-palette.ts ═════════ */
/* Formula store (formula-store.ts) — المصدر الوحيد لألوان src/lib/formula-store.ts */

export const FST_COLORS = {
  blue600: SHARED_COLORS.blue600,
  orange600: SHARED_COLORS.orange600,
  yellow700: SHARED_COLORS.yellow700,
};

/* ═════════ ingredient-palette.ts ═════════ */
/**
 * IngredientTemplate — single JS-side source for the colour props passed to
 * ingredient boxes. hexToRgb() needs real hex values, so these stay literal
 * here; CSS-side equivalents live in src/design/palette.css (--ing-* family).
 */
export const ING_COLORS = {
  red600: SHARED_COLORS.red600,
  blue600: SHARED_COLORS.blue600,
  blue400: SHARED_COLORS.blue400,
  green600: P['059669'],
  green400: P['34d399'],
  amber600: SHARED_COLORS.amber600,
  amber400: SHARED_COLORS.amber400,
  violet600: SHARED_COLORS.violet600,
  violet400: SHARED_COLORS.violet400,
} as const;

/* ═════════ cost-entry-palette.ts ═════════ */
/**
 * لوحة ألوان «تكاليف التشغيل» — مصدر واحد للقيم الخام المستخدمة في
 * الحساب البرمجي للدرجات (mixHex). القيم نفسها تُعرَّف كـ CSS tokens
 * في src/design/palette.css للاستخدام في الأنماط.
 */

export const CE_COLORS = {
  black: SHARED_COLORS.black,
  white: SHARED_COLORS.white,

  cyan200: P['a5f3fc'],
  cyan400: SHARED_COLORS.cyan400,
  cyan500: SHARED_COLORS.cyan500,
  cyan700: SHARED_COLORS.cyan700,
  sky500: SHARED_COLORS.sky500,
  sky600: SHARED_COLORS.sky600,
  blue100: SHARED_COLORS.blue100,
  blue400: SHARED_COLORS.blue400,
  blue500: SHARED_COLORS.blue500,
  blue600: SHARED_COLORS.blue600,
  blue700: SHARED_COLORS.blue700,
  violet500: SHARED_COLORS.violet500,
  violet600: SHARED_COLORS.violet600,
  violet800: SHARED_COLORS.violet800,
  fuchsia500: SHARED_COLORS.fuchsia500,
  fuchsia600: SHARED_COLORS.fuchsia600,
  fuchsia700: SHARED_COLORS.fuchsia700,
  pink500: SHARED_COLORS.pink500,
  pink600: SHARED_COLORS.pink600,
  pink700: SHARED_COLORS.pink700,
  rose500: P['f43f5e'],
  rose600: SHARED_COLORS.rose600,
  red200: SHARED_COLORS.red200,
  red500: SHARED_COLORS.red500,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  red900: SHARED_COLORS.red900,
  red950: P['450a0a'],
  orange200: P['fed7aa'],
  orange400: SHARED_COLORS.orange400,
  orange500: SHARED_COLORS.orange500,
  orange600: SHARED_COLORS.orange600,
  orange700: SHARED_COLORS.orange700,
  amber200: SHARED_COLORS.amber200,
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  amber700: SHARED_COLORS.amber700,
  amber800: SHARED_COLORS.amber800,
  amber900: SHARED_COLORS.amber900,
  yellow400: SHARED_COLORS.yellow400,
  yellow500: SHARED_COLORS.yellow500,
  yellow600: SHARED_COLORS.yellow600,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  green800: SHARED_COLORS.green800,
  lime500: P['84cc16'],
  lime600: P['65a30d'],
  lime700: P['4d7c0f'],
  stone600: SHARED_COLORS.stone600,
  stone700: P['44403c'],
  zinc700: P['3f3f46'],
} as const;

type CePalette = {
  dot: string;
  c: string;
  deep: string;
  light: string;
  soft: string;
};

/** مزج لون مع أبيض/أسود لحساب درجات الفئة المخصصة. */
function ceMixHex(hex: string, target: string, amount: number): string {
  const from = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const to = [1, 3, 5].map((i) => parseInt(target.slice(i, i + 2), 16));
  const ch = from.map((f, i) => Math.round(f + (to[i] - f) * amount));
  return `#${ch.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function makeCePalette(base: string): CePalette {
  return {
    dot: base,
    c: base,
    deep: ceMixHex(base, CE_COLORS.black, 0.22),
    light: ceMixHex(base, CE_COLORS.white, 0.5),
    soft: ceMixHex(base, CE_COLORS.white, 0.78),
  };
}

export const CE_PALETTE_HEXES: string[] = [
  CE_COLORS.blue700, CE_COLORS.blue600, CE_COLORS.blue500,
  CE_COLORS.sky600, CE_COLORS.sky500, CE_COLORS.cyan500,
  CE_COLORS.violet800, CE_COLORS.violet600, CE_COLORS.violet500,
  CE_COLORS.fuchsia500, CE_COLORS.fuchsia600, CE_COLORS.fuchsia700,
  CE_COLORS.pink700, CE_COLORS.pink600, CE_COLORS.pink500,
  CE_COLORS.rose500, CE_COLORS.rose600,
  CE_COLORS.red600, CE_COLORS.red500, CE_COLORS.orange600,
  CE_COLORS.orange500, CE_COLORS.orange400,
  CE_COLORS.amber700, CE_COLORS.amber600, CE_COLORS.yellow600,
  CE_COLORS.yellow500, CE_COLORS.yellow400,
  CE_COLORS.green800, CE_COLORS.green700, CE_COLORS.green600,
  CE_COLORS.lime700, CE_COLORS.lime600, CE_COLORS.lime500,
  CE_COLORS.red900, CE_COLORS.amber800, CE_COLORS.amber900,
  CE_COLORS.stone600, CE_COLORS.stone700, CE_COLORS.zinc700,
];

/* ═════════ lw-palette.ts ═════════ */
/* Lab wizard (LabWizard.tsx) — المصدر الوحيد لألوان src/components/formula/LabWizard.tsx */

export const LW_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  cb7ebcc: P['b7ebcc'],
  emerald400: SHARED_COLORS.emerald400,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  red600: SHARED_COLORS.red600,
  red900: SHARED_COLORS.red900,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
};

/* ═════════ msc-palette.ts ═════════ */
/**
 * Raw hex values needed by MethodStepsCard for CSS color arithmetic
 * (e.g. `${accent}50`). The authoritative CSS tokens live in palette.css.
 */
export const MSC_COLORS = {
  violet600: SHARED_COLORS.violet600,
  violet400: SHARED_COLORS.violet400,
} as const;

/* ═════════ mp-palette.ts ═════════ */
/**
 * لوحة «منتقي الخامات» — مصدر واحد لقيم الألوان المستخدمة كقيم افتراضية
 * ولأزرار الإلغاء. القيم نفسها تُعرَّف كـ CSS tokens في palette.css.
 */

export const MP_COLORS = {
  violet50: SHARED_COLORS.violet50,
  violet300: SHARED_COLORS.violet300,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
  violet800: P['6d28d9'],
  violet900: SHARED_COLORS.violet900,
  red600: SHARED_COLORS.red600,
  red200: SHARED_COLORS.red200,
  emerald500: SHARED_COLORS.emerald500,
} as const;

export const DEFAULT_MP_ACCENT = {
  main: MP_COLORS.violet600,
  light: MP_COLORS.violet400,
  dark: MP_COLORS.violet800,
  border: MP_COLORS.violet300,
  soft: MP_COLORS.violet50,
  text: MP_COLORS.violet900,
} as const;

/* ═════════ pps-palette.ts ═════════ */
/* Product pricing section (ProductPricingSection.tsx) — المصدر الوحيد لألوان src/components/formula/ProductPricingSection.tsx */

export const PPS_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  amber700: SHARED_COLORS.amber700,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  blue700: SHARED_COLORS.blue700,
  cyan400: SHARED_COLORS.cyan400,
  cyan500: SHARED_COLORS.cyan500,
  cyan700: SHARED_COLORS.cyan700,
  fuchsia400: SHARED_COLORS.fuchsia400,
  fuchsia600: SHARED_COLORS.fuchsia600,
  fuchsia700: SHARED_COLORS.fuchsia700,
  green700: SHARED_COLORS.green700,
  orange400: SHARED_COLORS.orange400,
  orange600: SHARED_COLORS.orange600,
  orange700: SHARED_COLORS.orange700,
  purple600: SHARED_COLORS.purple600,
  red600: SHARED_COLORS.red600,
  violet200: P['ddd6fe'],
  violet300: SHARED_COLORS.violet300,
  violet400: SHARED_COLORS.violet400,
  violet500: SHARED_COLORS.violet500,
  violet600: SHARED_COLORS.violet600,
  violet700: SHARED_COLORS.violet700,
  violet800: SHARED_COLORS.violet800,
  violet900: SHARED_COLORS.violet900,
};

/* ═════════ ppsp-palette.ts ═════════ */
/* Product pricing presentation (ProductPricingSection.presentation.tsx) — المصدر الوحيد لألوان src/components/formula/ProductPricingSection.presentation.tsx */

export const PPSP_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  green400: SHARED_COLORS.green400,
  green700: SHARED_COLORS.green700,
  red400: SHARED_COLORS.red400,
  red700: SHARED_COLORS.red700,
};

/* ═════════ cmr-palette.ts ═════════ */
/* Category manager view (CategoryManagerView.tsx) — المصدر الوحيد لألوان src/components/sections/views/CategoryManagerView.tsx */

export const CMR_COLORS = {
  amber600: SHARED_COLORS.amber600,
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
  violet700: SHARED_COLORS.violet700,
  white: P['fff'],
};


/* ═════════ inventory.ts (مدمج في core.ts) ═════════ */
/**
 * عائلة ألوان «المخزون والمستودعات» — المخزون، إضافة مخزون، المستودعات، التغليف، الباركود، تصنيفات المخزون
 * ---------------------------------------------------------------------------
 * 6 لوحات كانت في 6 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */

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


/* ═════════ pos.ts (مدمج في core.ts) ═════════ */
/**
 * عائلة ألوان «نقطة البيع» — شاشة الكاشير وأجزاؤها
 * ---------------------------------------------------------------------------
 * لوحة واحدة كانت في ملف مستقل، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */

/* ═════════ posp-palette.ts ═════════ */
/* POS view parts (PosView.parts.ts) — المصدر الوحيد لألوان src/components/sections/views/PosView.parts.ts */

export const POSP_COLORS = {
  black: SHARED_COLORS.black,
  white: SHARED_COLORS.white,
};


/* ═════════ production.ts (مدمج في core.ts) ═════════ */
/**
 * عائلة ألوان «الإنتاج والمنتجات» — الإنتاج، المنتجات، تفاصيل/نموذج المنتج، تفاصيل/نموذج الإنتاج، لوحة باركود المنتج
 * ---------------------------------------------------------------------------
 * 7 لوحات كانت في 7 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */

/* ═════════ production-palette.ts ═════════ */
/**
 * ProductionView — single JS-side source for raw colour values.
 * StatCard runs hexToRgb(color) and lucide icons take a literal colour,
 * so these cannot be CSS var() strings. Mirrored CSS tokens live in
 * src/design/palette.css (--prv-* family).
 */
export const PRODUCTION_COLORS = {
  slate400: SHARED_COLORS.slate400,
  slate500: SHARED_COLORS.slate500,
  slate600: SHARED_COLORS.slate600,
  slate700: SHARED_COLORS.slate700,
  cyan300: P['22d3ee'],
  cyan600: SHARED_COLORS.cyan600,
  cyan700: SHARED_COLORS.cyan700,
  sky400: SHARED_COLORS.sky400,
  sky600: SHARED_COLORS.sky600,
  indigo500: SHARED_COLORS.indigo500,
  indigo700: SHARED_COLORS.indigo700,
  blue600: SHARED_COLORS.blue600,
  blue700: SHARED_COLORS.blue700,
  teal50: P['f0fdfa'],
  teal400: SHARED_COLORS.teal400,
  teal600: SHARED_COLORS.teal600,
  teal700: P['0f766e'],
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
  violet700: SHARED_COLORS.violet700,
  orange400: SHARED_COLORS.orange400,
  orange600: SHARED_COLORS.orange600,
  orange700: SHARED_COLORS.orange700,
  amber400: SHARED_COLORS.amber400,
  amber700: SHARED_COLORS.amber700,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  red900: P['991b1b'],
  red950: P['7f1d1d'],
  rose400: SHARED_COLORS.rose400,
  rose700: P['be123c'],
} as const;

/* ═════════ products-palette.ts ═════════ */
/**
 * ProductsView — single JS-side source for raw colour values used in
 * category accents, StatCard props and lucide icons. CSS-side equivalents
 * live in src/design/palette.css (--pdt-* family).
 */
export const PRODUCTS_COLORS = {
  white: P['fff'],
  cyan400: SHARED_COLORS.cyan400,
  cyan600: SHARED_COLORS.cyan600,
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  amber700: SHARED_COLORS.amber700,
  amber800: SHARED_COLORS.amber800,
  amber900: SHARED_COLORS.amber900,
  slate400: SHARED_COLORS.slate400,
  slate600: SHARED_COLORS.slate600,
  pink300: SHARED_COLORS.pink300,
  pink400: SHARED_COLORS.pink400,
  pink600: P['ec4899'],
  pink700: P['db2777'],
  violet300: SHARED_COLORS.violet300,
  violet600: SHARED_COLORS.violet600,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  rose400: SHARED_COLORS.rose400,
  rose600: SHARED_COLORS.rose600,
  indigo400: SHARED_COLORS.indigo400,
  indigo600: SHARED_COLORS.indigo600,
} as const;

/* ═════════ pdv-palette.ts ═════════ */
/* Product detail view (ProductDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ProductDetailView.tsx */

export const PDV_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  cyan400: SHARED_COLORS.cyan400,
  cyan600: SHARED_COLORS.cyan600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  indigo400: SHARED_COLORS.indigo400,
  indigo600: SHARED_COLORS.indigo600,
  pink300: SHARED_COLORS.pink300,
  pink400: SHARED_COLORS.pink400,
  pink500: SHARED_COLORS.pink500,
  pink600: SHARED_COLORS.pink600,
  rose400: SHARED_COLORS.rose400,
  rose600: SHARED_COLORS.rose600,
  sky400: SHARED_COLORS.sky400,
  sky500: SHARED_COLORS.sky500,
  slate400: SHARED_COLORS.slate400,
  slate600: SHARED_COLORS.slate600,
};

/* ═════════ prdf-palette.ts ═════════ */
/* Product form view (ProductFormView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ProductFormView.tsx */

export const PRDF_COLORS = {
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
};

/* ═════════ pdtl-palette.ts ═════════ */
/* Production detail view (ProductionDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ProductionDetailView.tsx */

export const PDTL_COLORS = {
  amber500: SHARED_COLORS.amber500,
  amber600: SHARED_COLORS.amber600,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
};

/* ═════════ pfv-palette.ts ═════════ */
/* Production form view (ProductionFormView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ProductionFormView.tsx */

export const PFV_COLORS = {
  amber500: SHARED_COLORS.amber500,
  amber600: SHARED_COLORS.amber600,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
};

/* ═════════ pbp-palette.ts ═════════ */
/* Product barcodes panel (ProductBarcodesPanel.tsx) — المصدر الوحيد لألوان src/components/products/ProductBarcodesPanel.tsx */

export const PBP_COLORS = {
  black: SHARED_COLORS.black,
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
  white: SHARED_COLORS.white,
};


/* ═════════ purchases.ts (مدمج في core.ts) ═════════ */
/**
 * عائلة ألوان «المشتريات والموردون» — المشتريات، الموردون، نموذج المورد، تفاصيل المورد
 * ---------------------------------------------------------------------------
 * 4 لوحات كانت في 4 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */

/* ═════════ purchases-palette.ts ═════════ */
/**
 * PurchasesView — single JS-side source for raw colour values.
 * StatCard runs hexToRgb(color) and lucide icons take a literal colour,
 * so these cannot be CSS var() strings. Mirrored CSS tokens live in
 * src/design/palette.css (--puv-* family).
 */
export const PURCHASES_COLORS = {
  sky50: P['f0f9ff'],
  sky200: P['bae6fd'],
  sky400: SHARED_COLORS.sky400,
  sky600: P['0369a1'],
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  red100: SHARED_COLORS.red100,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
  warmGray400: P['a89c8a'],
  warmGray600: P['7c6f5d'],
} as const;

/* ═════════ supv-palette.ts ═════════ */
/* Suppliers view (SuppliersView.tsx) — المصدر الوحيد لألوان src/components/sections/views/SuppliersView.tsx */

export const SUPV_COLORS = {
  cfaf8f4: P['faf8f4'],
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
  white: SHARED_COLORS.white,
};

/* ═════════ supf-palette.ts ═════════ */
/* Suppliers form (SuppliersForm.tsx) — المصدر الوحيد لألوان src/components/sections/views/SuppliersForm.tsx */

export const SUPF_COLORS = {
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
};

/* ═════════ sd-palette.ts ═════════ */
/**
 * لوحة «تفاصيل المورد» — مصدر واحد للقيم الخام التي تحتاجها دوال
 * hexToRgb / color-mix في المكوّن. القيم نفسها تُعرَّف كـ CSS tokens
 * في src/design/palette.css للاستخدام في الأنماط.
 */

export const SD_COLORS = {
  white: SHARED_COLORS.white,
  red400: SHARED_COLORS.red400,
  red500: SHARED_COLORS.red500,
  red600: SHARED_COLORS.red600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  yellow400: SHARED_COLORS.yellow400,
  yellow600: SHARED_COLORS.yellow600,
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  violet600: SHARED_COLORS.violet600,
  purple500: SHARED_COLORS.purple500,
} as const;


/* ═════════ quality.ts (مدمج في core.ts) ═════════ */
/**
 * عائلة ألوان «الجودة» — مراقبة الجودة ومخزنها
 * ---------------------------------------------------------------------------
 * لوحتان كانتا في ملفين مستقلين، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */

/* ═════════ qm-palette.ts ═════════ */
/* Quality meta (quality-meta.tsx) — المصدر الوحيد لألوان src/design/quality/quality-meta.tsx */

export const QM_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber500: SHARED_COLORS.amber500,
  amber600: SHARED_COLORS.amber600,
  blue300: SHARED_COLORS.blue300,
  blue400: SHARED_COLORS.blue400,
  blue500: SHARED_COLORS.blue500,
  blue600: SHARED_COLORS.blue600,
  blue700: SHARED_COLORS.blue700,
  cd98200: P['d98200'],
  cffd24a: P['ffd24a'],
  cfff7d1: P['fff7d1'],
  cyan300: SHARED_COLORS.cyan300,
  cyan400: SHARED_COLORS.cyan400,
  cyan500: SHARED_COLORS.cyan500,
  cyan600: SHARED_COLORS.cyan600,
  cyan700: SHARED_COLORS.cyan700,
  emerald300: P['6ee7b7'],
  emerald400: SHARED_COLORS.emerald400,
  emerald500: SHARED_COLORS.emerald500,
  emerald600: SHARED_COLORS.emerald600,
  emerald700: SHARED_COLORS.emerald700,
  indigo300: SHARED_COLORS.indigo300,
  indigo400: SHARED_COLORS.indigo400,
  indigo500: SHARED_COLORS.indigo500,
  indigo600: SHARED_COLORS.indigo600,
  indigo700: SHARED_COLORS.indigo700,
  orange400: SHARED_COLORS.orange400,
  orange600: SHARED_COLORS.orange600,
  pink300: SHARED_COLORS.pink300,
  pink400: SHARED_COLORS.pink400,
  pink500: SHARED_COLORS.pink500,
  pink600: SHARED_COLORS.pink600,
  pink700: SHARED_COLORS.pink700,
  red200: P['fecaca'],
  red400: SHARED_COLORS.red400,
  red500: SHARED_COLORS.red500,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  slate300: SHARED_COLORS.slate300,
  slate400: SHARED_COLORS.slate400,
  slate500: SHARED_COLORS.slate500,
  slate600: SHARED_COLORS.slate600,
  slate700: SHARED_COLORS.slate700,
  violet400: SHARED_COLORS.violet400,
  violet500: SHARED_COLORS.violet500,
  violet600: SHARED_COLORS.violet600,
  violet700: SHARED_COLORS.violet700,
  violet800: SHARED_COLORS.violet800,
  yellow300: SHARED_COLORS.yellow300,
  yellow500: SHARED_COLORS.yellow500,
  yellow600: SHARED_COLORS.yellow600,
  yellow700: SHARED_COLORS.yellow700,
  yellow800: P['854d0e'],
};

/* ═════════ qs-palette.ts ═════════ */
/* Quality store (quality-store.ts) — المصدر الوحيد لألوان src/lib/quality-store.ts */

export const QS_COLORS = {
  amber200: SHARED_COLORS.amber200,
  amber500: SHARED_COLORS.amber500,
  blue300: SHARED_COLORS.blue300,
  blue600: SHARED_COLORS.blue600,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
};


/* ═════════ raw-materials.ts (مدمج في core.ts) ═════════ */
/**
 * عائلة ألوان «المواد الخام» — المواد الخام، أسعارها، قوائمها، نموذجها
 * ---------------------------------------------------------------------------
 * 4 لوحات كانت في 4 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */

/* ═════════ rmp-palette.ts ═════════ */
/* Raw material prices view (RawMaterialPricesView.tsx) — المصدر الوحيد لألوان src/components/sections/views/RawMaterialPricesView.tsx */

export const RMP_COLORS = {
  black: SHARED_COLORS.black,
  blue500: SHARED_COLORS.blue500,
  blue600: SHARED_COLORS.blue600,
  blue700: SHARED_COLORS.blue700,
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
};

/* ═════════ rmpl-palette.ts ═════════ */
/* Raw material prices list (RawMaterialPricesListView.tsx) — المصدر الوحيد لألوان src/components/sections/views/RawMaterialPricesListView.tsx */

export const RMPL_COLORS = {
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  cyan400: SHARED_COLORS.cyan400,
  cyan600: SHARED_COLORS.cyan600,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
};

/* ═════════ rmf-palette.ts ═════════ */
/**
 * لوحة ألوان «نموذج المادة الخام» — مصدر واحد للقيم الخام المستخدمة في
 * الحساب البرمجي للدرجات (lightenColor) وقوائم عائلات الألوان.
 * القيم نفسها تُعرَّف كـ CSS tokens في src/design/palette.css للاستخدام في الأنماط.
 */

export const RMF_COLORS = {
  black: SHARED_COLORS.black,
  blue50: P['eff6ff'],
  blue100: SHARED_COLORS.blue100,
  blue300: SHARED_COLORS.blue300,
  blue400: SHARED_COLORS.blue400,
  blue500: SHARED_COLORS.blue500,
  blue600: SHARED_COLORS.blue600,
  blue700: SHARED_COLORS.blue700,
  blue900: P['1e3a8a'],
  indigo100: SHARED_COLORS.indigo100,
  indigo300: SHARED_COLORS.indigo300,
  indigo400: SHARED_COLORS.indigo400,
  indigo500: SHARED_COLORS.indigo500,
  indigo600: SHARED_COLORS.indigo600,
  indigo700: SHARED_COLORS.indigo700,
  indigo900: P['312e81'],
  violet100: SHARED_COLORS.violet100,
  violet300: SHARED_COLORS.violet300,
  violet400: SHARED_COLORS.violet400,
  violet500: SHARED_COLORS.violet500,
  violet600: SHARED_COLORS.violet600,
  violet700: SHARED_COLORS.violet700,
  violet900: SHARED_COLORS.violet900,
  cyan100: P['cffafe'],
  cyan300: SHARED_COLORS.cyan300,
  cyan400: SHARED_COLORS.cyan400,
  cyan500: SHARED_COLORS.cyan500,
  cyan600: SHARED_COLORS.cyan600,
  cyan700: SHARED_COLORS.cyan700,
  cyan800: P['155e75'],
  green100: P['dcfce7'],
  green300: SHARED_COLORS.green300,
  green400: SHARED_COLORS.green400,
  green500: SHARED_COLORS.green500,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  green900: SHARED_COLORS.green900,
  yellow100: P['fef9c3'],
  yellow300: SHARED_COLORS.yellow300,
  yellow400: SHARED_COLORS.yellow400,
  yellow500: SHARED_COLORS.yellow500,
  yellow600: SHARED_COLORS.yellow600,
  yellow700: SHARED_COLORS.yellow700,
  yellow900: P['713f12'],
  orange100: SHARED_COLORS.orange100,
  orange300: SHARED_COLORS.orange300,
  orange400: SHARED_COLORS.orange400,
  orange500: SHARED_COLORS.orange500,
  orange600: SHARED_COLORS.orange600,
  orange700: SHARED_COLORS.orange700,
  orange900: P['7c2d12'],
  red200: SHARED_COLORS.red200,
  red300: SHARED_COLORS.red300,
  red400: SHARED_COLORS.red400,
  red500: SHARED_COLORS.red500,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  red900: SHARED_COLORS.red900,
  pink100: SHARED_COLORS.pink100,
  pink300: SHARED_COLORS.pink300,
  pink400: SHARED_COLORS.pink400,
  pink500: SHARED_COLORS.pink500,
  pink600: SHARED_COLORS.pink600,
  pink700: SHARED_COLORS.pink700,
  pink900: P['831843'],
  fuchsia100: P['fae8ff'],
  fuchsia300: P['f0abfc'],
  fuchsia400: SHARED_COLORS.fuchsia400,
  fuchsia500: SHARED_COLORS.fuchsia500,
  fuchsia600: SHARED_COLORS.fuchsia600,
  fuchsia700: SHARED_COLORS.fuchsia700,
  fuchsia900: P['701a75'],
  amber600: SHARED_COLORS.amber600,
  slate100: P['f1f5f9'],
  slate300: SHARED_COLORS.slate300,
  slate400: SHARED_COLORS.slate400,
  slate500: SHARED_COLORS.slate500,
  slate600: SHARED_COLORS.slate600,
  slate700: SHARED_COLORS.slate700,
  slate900: SHARED_COLORS.slate900,
} as const;

export const RMF_CATEGORY_COLORS = [
  RMF_COLORS.blue600, RMF_COLORS.red600, RMF_COLORS.green600, RMF_COLORS.amber600,
  RMF_COLORS.violet600, RMF_COLORS.cyan600, RMF_COLORS.fuchsia600, RMF_COLORS.orange600,
];

export const RMF_CAT_COLOR_FAMILIES: { name: string; shades: string[] }[] = [
  { name: 'أزرق', shades: [RMF_COLORS.blue100, RMF_COLORS.blue300, RMF_COLORS.blue400, RMF_COLORS.blue500, RMF_COLORS.blue600, RMF_COLORS.blue700, RMF_COLORS.blue900] },
  { name: 'بنفسجي', shades: [RMF_COLORS.violet100, RMF_COLORS.violet300, RMF_COLORS.violet400, RMF_COLORS.violet500, RMF_COLORS.violet600, RMF_COLORS.violet700, RMF_COLORS.violet900] },
  { name: 'نيلي', shades: [RMF_COLORS.indigo100, RMF_COLORS.indigo300, RMF_COLORS.indigo400, RMF_COLORS.indigo500, RMF_COLORS.indigo600, RMF_COLORS.indigo700, RMF_COLORS.indigo900] },
  { name: 'سماوي', shades: [RMF_COLORS.cyan100, RMF_COLORS.cyan300, RMF_COLORS.cyan400, RMF_COLORS.cyan500, RMF_COLORS.cyan600, RMF_COLORS.cyan700, RMF_COLORS.cyan800] },
  { name: 'أخضر', shades: [RMF_COLORS.green100, RMF_COLORS.green300, RMF_COLORS.green400, RMF_COLORS.green500, RMF_COLORS.green600, RMF_COLORS.green700, RMF_COLORS.green900] },
  { name: 'ليموني', shades: [RMF_COLORS.yellow100, RMF_COLORS.yellow300, RMF_COLORS.yellow400, RMF_COLORS.yellow500, RMF_COLORS.yellow600, RMF_COLORS.yellow700, RMF_COLORS.yellow900] },
  { name: 'برتقالي', shades: [RMF_COLORS.orange100, RMF_COLORS.orange300, RMF_COLORS.orange400, RMF_COLORS.orange500, RMF_COLORS.orange600, RMF_COLORS.orange700, RMF_COLORS.orange900] },
  { name: 'أحمر', shades: [RMF_COLORS.red200, RMF_COLORS.red300, RMF_COLORS.red400, RMF_COLORS.red500, RMF_COLORS.red600, RMF_COLORS.red700, RMF_COLORS.red900] },
  { name: 'وردي', shades: [RMF_COLORS.pink100, RMF_COLORS.pink300, RMF_COLORS.pink400, RMF_COLORS.pink500, RMF_COLORS.pink600, RMF_COLORS.pink700, RMF_COLORS.pink900] },
  { name: 'بمبي', shades: [RMF_COLORS.fuchsia100, RMF_COLORS.fuchsia300, RMF_COLORS.fuchsia400, RMF_COLORS.fuchsia500, RMF_COLORS.fuchsia600, RMF_COLORS.fuchsia700, RMF_COLORS.fuchsia900] },
  { name: 'رمادي', shades: [RMF_COLORS.slate100, RMF_COLORS.slate300, RMF_COLORS.slate400, RMF_COLORS.slate500, RMF_COLORS.slate600, RMF_COLORS.slate700, RMF_COLORS.slate900] },
];

/** هوية نموذج وحدات القياس — أزرق مطابق لشاشة الإعدادات */
export const RMF_UNIT_SC = {
  main: RMF_COLORS.blue500,
  deep: RMF_COLORS.blue700,
  bright: RMF_COLORS.blue400,
  light: RMF_COLORS.blue50,
  softer: RMF_COLORS.blue100,
  soft: RMF_COLORS.blue300,
  subtle: RMF_COLORS.blue500,
} as const;

export const RMF_UNIT_CATEGORY_COLORS = {
  weight: { color: RMF_COLORS.blue600, bg: RMF_COLORS.blue50, border: RMF_COLORS.blue300 },
  volume: { color: RMF_COLORS.blue700, bg: RMF_COLORS.blue100, border: RMF_COLORS.blue300 },
  count: { color: RMF_COLORS.blue500, bg: RMF_COLORS.blue50, border: RMF_COLORS.blue300 },
} as const;

/* ═════════ rmv-palette.ts ═════════ */
/* Raw materials view (RawMaterialsView/view.tsx) — المصدر الوحيد لألوان src/components/sections/views/RawMaterialsView/view.tsx */

export const RMV_COLORS = {
  black: SHARED_COLORS.black,
  blue400: SHARED_COLORS.blue400,
  blue500: SHARED_COLORS.blue500,
  blue600: SHARED_COLORS.blue600,
  blue700: SHARED_COLORS.blue700,
  red100: SHARED_COLORS.red100,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  slate400: SHARED_COLORS.slate400,
  slate600: SHARED_COLORS.slate600,
  teal400: SHARED_COLORS.teal400,
  teal600: SHARED_COLORS.teal600,
  violet400: SHARED_COLORS.violet400,
  violet800: SHARED_COLORS.violet800,
};


/* ═════════ reports.ts (مدمج في core.ts) ═════════ */
/**
 * عائلة ألوان «التقارير» — التقارير وتفاصيل التقرير
 * ---------------------------------------------------------------------------
 * لوحتان كانتا في ملفين مستقلين، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */

/* ═════════ rpv-palette.ts ═════════ */
/* Reports view (ReportsView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ReportsView.tsx */

export const RPV_COLORS = {
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  red400: SHARED_COLORS.red400,
  red500: SHARED_COLORS.red500,
  red600: SHARED_COLORS.red600,
};

/* ═════════ rdv-palette.ts ═════════ */
/* Report detail view (ReportDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/ReportDetailView.tsx */

export const RDV_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber600: SHARED_COLORS.amber600,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  cyan400: SHARED_COLORS.cyan400,
  cyan600: SHARED_COLORS.cyan600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
};


/* ═════════ sales.ts (مدمج في core.ts) ═════════ */
/**
 * عائلة ألوان «المبيعات والفواتير» — المبيعات، الفواتير، تفاصيل الفاتورة، نموذج الفاتورة
 * ---------------------------------------------------------------------------
 * 4 لوحات كانت في 4 ملفات مستقلة، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */

/* ═════════ sls-palette.ts ═════════ */
/* Sales view (SalesView.tsx) — المصدر الوحيد لألوان src/components/sections/views/SalesView.tsx */

export const SLS_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber500: SHARED_COLORS.amber500,
  amber600: SHARED_COLORS.amber600,
  amber700: SHARED_COLORS.amber700,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  blue800: SHARED_COLORS.blue800,
  green200: SHARED_COLORS.green200,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  slate500: SHARED_COLORS.slate500,
  slate600: SHARED_COLORS.slate600,
  violet400: SHARED_COLORS.violet400,
  violet600: SHARED_COLORS.violet600,
};

/* ═════════ inv-palette.ts ═════════ */
/* Invoices view (InvoicesView.tsx) — المصدر الوحيد لألوان src/components/sections/views/InvoicesView.tsx */

export const INV_COLORS = {
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  blue700: SHARED_COLORS.blue700,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  green700: SHARED_COLORS.green700,
  orange100: SHARED_COLORS.orange100,
  orange300: SHARED_COLORS.orange300,
  orange600: SHARED_COLORS.orange600,
  orange700: SHARED_COLORS.orange700,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
  red700: SHARED_COLORS.red700,
  slate500: SHARED_COLORS.slate500,
  slate600: SHARED_COLORS.slate600,
};

/* ═════════ idv-palette.ts ═════════ */
/* Invoice detail view (InvoiceDetailView.tsx) — المصدر الوحيد لألوان src/components/sections/views/InvoiceDetailView.tsx */

export const IDV_COLORS = {
  amber400: SHARED_COLORS.amber400,
  amber700: SHARED_COLORS.amber700,
  blue400: SHARED_COLORS.blue400,
  blue600: SHARED_COLORS.blue600,
  green400: SHARED_COLORS.green400,
  green600: SHARED_COLORS.green600,
  red400: SHARED_COLORS.red400,
  red600: SHARED_COLORS.red600,
};

/* ═════════ infv-palette.ts ═════════ */
/* Invoice form view (InvoiceFormView.tsx) — المصدر الوحيد لألوان src/components/sections/views/InvoiceFormView.tsx */

export const INFV_COLORS = {
  red100: SHARED_COLORS.red100,
  red600: SHARED_COLORS.red600,
};


/* ═════════ settings.ts (مدمج في core.ts) ═════════ */
/**
 * عائلة ألوان «الإعدادات» — الإعدادات، الأكاديمية، الكتب
 * ---------------------------------------------------------------------------
 * لوحة واحدة كانت في ملف مستقل، مجمَّعة هنا بدون أي تغيير في المفاتيح أو القيم.
 * الألوان المشتركة معرَّفة مرة واحدة في src/design/palette/shared.ts
 * (SHARED_COLORS) وهذه الخرائط تشير إليها؛ القيم الخام من P المولَّد
 * من توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */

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
