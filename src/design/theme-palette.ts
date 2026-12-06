import { P } from './system/palette';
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
