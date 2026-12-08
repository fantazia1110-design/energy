/**
 * عائلة ألوان «النواة والهيكل» — الهيكل، الأشرطة، الثيمات، التوكنات، لوحة الصفحة الجذرية، عناصر التحكم البصرية، لوحات مشتركة للجداول التجريبية و«الطوابق»
 * ---------------------------------------------------------------------------
 * 10 لوحة كانت في 10 ملفًا منفصلًا، مجمَّعة هنا بدون
 * أي تغيير في الأسماء أو القيم. المصدر الوحيد للقيم الخام هو P المولَّد من
 * توكنات --p-* في src/design/styles/01-tokens.css — ممنوع كتابة hex هنا.
 */
import { P } from '../../system/palette';
import { CORE_COLORS, CORE_COLORS_W } from '../../palette-core';

/* ═════════ default-palette.ts ═════════ */
/**
 * Raw default palette for the design system (single source per Centralization).
 * Consumed by src/lib/design-tokens.ts; values were moved here from the
 * legacy module so every raw color lives in src/design.
 */

export interface ModuleOverride { main: string; light: string; soft: string; }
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

export const DEFAULT_MODULES: Record<string, ModuleOverride> = {
  'raw-materials': { main: P['3b82f6'], light: P['3b82f614'], soft: P['3b82f633'] },
  customers: { main: P['0ea5e9'], light: P['f0f9ff'], soft: P['bae6fd'] },
  suppliers: { main: P['7c6f5d'], light: P['faf8f4'], soft: P['e3ddd0'] },
  purchases: { main: P['0369a1'], light: P['f0f9ff'], soft: P['bae6fd'] },
  settings: { main: P['475569'], light: P['f1f5f9'], soft: P['cbd5e1'] },
  formulas: { main: P['7c3aed'], light: P['f5f3ff'], soft: P['ddd6fe'] },
  books: { main: P['8b5cf6'], light: P['faf5ff'], soft: P['e9d5ff'] },
  'formula-lab': { main: P['d97706'], light: P['fffbeb'], soft: P['fde68a'] },
  expenses: { main: P['ea580c'], light: P['fff7ed'], soft: P['fed7aa'] },
  products: { main: P['0891b2'], light: P['ecfeff'], soft: P['a5f3fc'] },
  packaging: { main: P['a21caf'], light: P['fdf4ff'], soft: P['f5d0fe'] },
  pos: { main: P['059669'], light: P['ecfdf5'], soft: P['a7f3d0'] },
  production: { main: P['0d9488'], light: P['f0fdfa'], soft: P['99f6e4'] },
  inventory: { main: P['dc2626'], light: P['fef2f2'], soft: P['fecaca'] },
  warehouses: { main: P['4f46e5'], light: P['eef2ff'], soft: P['c7d2fe'] },
  sales: { main: P['16a34a'], light: P['f0fdf4'], soft: P['bbf7d0'] },
  invoices: { main: P['c2410c'], light: P['fff7ed'], soft: P['fdba74'] },
  debts: { main: P['e11d48'], light: P['fff1f2'], soft: P['fecdd3'] },
  reports: { main: P['059669'], light: P['ecfdf5'], soft: P['a7f3d0'] },
  academy: { main: P['c026d3'], light: P['fdf4ff'], soft: P['f0abfc'] },
  dashboard: { main: P['6d28d9'], light: P['f5f3ff'], soft: P['ddd6fe'] },
};

/* ═════════ token-palette.ts ═════════ */
/**
 * Raw color values used by design-tokens.ts for built-in themes and fallbacks.
 * Authoritative CSS tokens live in palette.css; these are needed by JS theme objects.
 */
export const DT_COLORS = {
  amber50: CORE_COLORS.amber50,
  amber600: CORE_COLORS.amber600,
  amber700: CORE_COLORS.amber700,
  amber800: CORE_COLORS.amber800,
  amber800_25: P['rgb-146-64-14-0-25'],
  amber900: CORE_COLORS.amber900,
  black: P['000000'],
  black08: P['rgb-0-0-0-0-08'],
  black10: P['rgb-0-0-0-0-1'],
  blue500: CORE_COLORS.blue500,
  blue600: CORE_COLORS.blue600,
  blue800: CORE_COLORS.blue800,
  slate400: CORE_COLORS.slate400,
  slate50: CORE_COLORS.slate50,
  slate700: CORE_COLORS.slate700,
  slate800: CORE_COLORS.slate800,
  slate900_50: P['rgba-2-6-23-0-5'],
  stone600: CORE_COLORS.stone600,
  teal500: CORE_COLORS.teal500,
  violet400: CORE_COLORS.violet400,
  violet50: P['faf5ff'],
  violet600: CORE_COLORS.violet600,
  violet600_20: P['rgb-124-58-237-0-2'],
  violet700: CORE_COLORS.violet700,
  white: P['ffffff'],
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
 * Single JS-side source for section identities and module accents.
 * Consumed by src/config/sections.ts only; no view declares these raw values.
 */
export const SECTION_PALETTE = {
  /* لون واحد لكل قسم + درجة فاتحة واحدة. أي درجة تانية (غامق/مضيء/بديل)
     بتتحسب وقت الحاجة بـ color-mix من نفس اللون — مفيش قيم يدوية مكررة. */
  sections: {
    detergents: { color: P['2563eb'], colorLight: P['3b82f6'] },
    cosmetics: { color: P['7c3aed'], colorLight: P['8b5cf6'] },
    perfumes: { color: P['d97706'], colorLight: P['fbbf24'] },
  },
  fallback: { color: P['2563eb'], colorLight: P['3b82f6'] },
  modules: {
    'raw-materials': { main: P['3b82f6'], light: P['3b82f614'], soft: P['3b82f633'] },
    customers: { main: P['0ea5e9'], light: P['f0f9ff'], soft: P['bae6fd'] },
    suppliers: { main: P['7c6f5d'], light: P['faf8f4'], soft: P['e3ddd0'] },
    purchases: { main: P['0369a1'], light: P['f0f9ff'], soft: P['bae6fd'] },
    settings: { main: P['475569'], light: P['f1f5f9'], soft: P['cbd5e1'] },
    formulas: { main: P['7c3aed'], light: P['f5f3ff'], soft: P['ddd6fe'] },
    books: { main: P['8b5cf6'], light: P['faf5ff'], soft: P['e9d5ff'] },
    'formula-lab': { main: P['d97706'], light: P['fffbeb'], soft: P['fde68a'] },
    expenses: { main: P['ea580c'], light: P['fff7ed'], soft: P['fed7aa'] },
    products: { main: P['0891b2'], light: P['ecfeff'], soft: P['a5f3fc'] },
    packaging: { main: P['a21caf'], light: P['fdf4ff'], soft: P['f5d0fe'] },
    pos: { main: P['059669'], light: P['ecfdf5'], soft: P['a7f3d0'] },
    production: { main: P['0d9488'], light: P['f0fdfa'], soft: P['99f6e4'] },
    inventory: { main: P['dc2626'], light: P['fef2f2'], soft: P['fecaca'] },
    warehouses: { main: P['4f46e5'], light: P['eef2ff'], soft: P['c7d2fe'] },
    sales: { main: P['16a34a'], light: P['f0fdf4'], soft: P['bbf7d0'] },
    invoices: { main: P['c2410c'], light: P['fff7ed'], soft: P['fdba74'] },
    debts: { main: P['e11d48'], light: P['fff1f2'], soft: P['fecdd3'] },
    reports: { main: P['059669'], light: P['ecfdf5'], soft: P['a7f3d0'] },
    academy: { main: P['c026d3'], light: P['fdf4ff'], soft: P['f0abfc'] },
    dashboard: { main: P['6d28d9'], light: P['f5f3ff'], soft: P['ddd6fe'] },
  },
} as const;

/* ═════════ shell-palette.ts ═════════ */
/* Shell — الألوان الخام المطلوبة لحساب التباين في JS. المصدر CSS في palette.css */

export const SHELL_COLORS = {
  white: P['ffffff'],
  slate900: CORE_COLORS_W.slate900,
};

/* ═════════ sbr-palette.ts ═════════ */
/* Sidebar (Sidebar.tsx) — المصدر الوحيد لألوان src/components/shell/Sidebar.tsx */

export const SBR_COLORS = {
  violet500: CORE_COLORS_W.violet500,
  violet600: CORE_COLORS_W.violet600,
};

/* ═════════ deck-palette.ts ═════════ */
/* Pricing deck (pricing-deck.ts) — ألوان التصدير تُحقن حرفيًا للـ rasterization */

export const DECK_COLORS = {
  ce9fbee: P['e9fbee'],
  cf6fef9: P['f6fef9'],
  cfdeaea: P['fdeaea'],
  cfff5f5: P['fff5f5'],
  green200: CORE_COLORS_W.green200,
  green300: CORE_COLORS_W.green300,
  green400: CORE_COLORS_W.green400,
  green50: CORE_COLORS_W.green50,
  green500: CORE_COLORS_W.green500,
  green600: CORE_COLORS_W.green600,
  green700: CORE_COLORS_W.green700,
  green800: CORE_COLORS_W.green800,
  green900: CORE_COLORS_W.green900,
  red200: P['fecaca'],
  red300: CORE_COLORS_W.red300,
  red400: CORE_COLORS_W.red400,
  red50: CORE_COLORS_W.red50,
  red500: CORE_COLORS_W.red500,
  red600: CORE_COLORS_W.red600,
  red700: CORE_COLORS_W.red700,
  red800: CORE_COLORS_W.red800,
  red900: CORE_COLORS_W.red900,
  white: P['ffffff'],
  white2: P['fff'],
};

/* ═════════ demot-palette.ts ═════════ */
/* Demo tables (demoTables.ts) — المصدر الوحيد لألوان src/config/demoTables.ts */

export const DEMOT_COLORS = {
  amber600: CORE_COLORS_W.amber600,
  blue700: CORE_COLORS_W.blue700,
  c7c6f5d: P['7c6f5d'],
  cyan600: CORE_COLORS_W.cyan600,
  emerald600: CORE_COLORS_W.emerald600,
  fuchsia600: CORE_COLORS_W.fuchsia600,
  green600: CORE_COLORS_W.green600,
  orange600: CORE_COLORS_W.orange600,
  orange700: CORE_COLORS_W.orange700,
  red600: CORE_COLORS_W.red600,
  rose600: CORE_COLORS_W.rose600,
  sky500: CORE_COLORS_W.sky500,
  teal600: CORE_COLORS_W.teal600,
  violet500: CORE_COLORS_W.violet500,
  violet600: CORE_COLORS_W.violet600,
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
  amber400: CORE_COLORS_W.amber400,
  amber600: CORE_COLORS_W.amber600,
  blue500: CORE_COLORS_W.blue500,
  blue600: CORE_COLORS_W.blue600,
  violet500: CORE_COLORS_W.violet500,
  violet600: CORE_COLORS_W.violet600,
};
