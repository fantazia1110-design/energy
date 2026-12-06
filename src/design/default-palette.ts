import { P } from './system/palette';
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
