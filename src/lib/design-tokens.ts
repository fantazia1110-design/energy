'use client';
import { P } from '../design/system/palette';

import { putSetting } from './client-csrf';
import { THEME_PALETTES } from '@/design/palette/screens/core';
import { DEFAULT_COLORS, DEFAULT_MODULES, type DesignColors, type ModuleOverride } from '@/design/palette/screens/core';
import { DT_COLORS } from '@/design/palette/screens/core';

export { DEFAULT_COLORS, DEFAULT_MODULES, type DesignColors, type ModuleOverride };

/**
 * Design Tokens — مركزي تحكم الألوان والتصميم.
 * طبقة إضافية فقط: القيم الافتراضية مطابقة تمامًا لـ :root في globals.css
 * و SECTION_PALETTE في src/design/sections-palette.ts، فلا يتغير المظهر الافتراضي.
 */

export interface DesignEffects {
  radius: string; shadow: string; transitionFast: string; transitionNormal: string; transitionSlow: string; transitionBounce: string;
  motionEnabled: boolean; animateHover: boolean; hoverLiftPx: string; hoverScale: string; popupRadiusScale: string; overlayCustom: boolean; tableRowScale: string; tableHeadWeight: string; tableBorder: 'default'|'unified'|'none'; tableBorderColor: string; glowScale: string; navRadius: string; navHoverColor: string; navHoverCustom: boolean; badgeSizeScale: string; radiusScale: string; badgeRadius: string; navActiveCustom: boolean; cardShadow: string; btnShadow: string;
  /** نظام مرجع لمس Reducemotion: 'system' يتبع النظام (افتراضي) — 'on' يجبر التقليل — 'off' يعطّل التقليل وينهى بالحركة */
  reduceMotion: 'system' | 'on' | 'off';
}
export interface ThemeTokens { id: string; name: string; colors: DesignColors; modules: Record<string, ModuleOverride>; effects: DesignEffects; }

export const DEFAULT_EFFECTS: DesignEffects = {
  radius: 'var(--p-rem-1-5)', shadow: `0 var(--p-px-8) var(--p-px-16) -4px ${DT_COLORS.black10}`,
  transitionFast: '0.18s cubic-bezier(0.4, 0, 0.2, 1)',
  transitionNormal: '0.28s cubic-bezier(0.4, 0, 0.2, 1)',
  transitionSlow: '0.4s cubic-bezier(0.4, 0, 0.2, 1)',
  transitionBounce: '0.5s cubic-bezier(0.34, 1.56, 0.64, 1)',
  motionEnabled: true, animateHover: true, hoverLiftPx: '4', hoverScale: '1', popupRadiusScale: '1', overlayCustom: false, tableRowScale: '1', tableHeadWeight: '900', tableBorder: 'default', tableBorderColor: P['d6deea'], glowScale: '1', navRadius: '', navHoverColor: '', navHoverCustom: false, badgeSizeScale: '1', radiusScale: '1', badgeRadius: '', navActiveCustom: false, reduceMotion: 'off',
  cardShadow: `0 var(--p-px-8) var(--p-px-16) -4px ${DT_COLORS.black10}`, btnShadow: `0 var(--p-px-4) var(--p-px-12) -2px ${DT_COLORS.black10}`,
};

export const DEFAULT_THEME: ThemeTokens = { id: 'bravo-default', name: 'تصميم BRAVO الافتراضي', colors: DEFAULT_COLORS, modules: DEFAULT_MODULES, effects: DEFAULT_EFFECTS };

/* 20 ثيمًا مميزًا بصريًا (ألوان حقيقية مختلفة — ليست نسخًا مكررة).
   المصدر: THEME_PALETTES في src/design/theme-palette.ts (الموحّدة). */
const _paletteExtras: Record<string, {
  primary: string; secondary: string; background: string; surface: string;
  accent: string; textPrimary: string; radius: string;
}> = Object.fromEntries(
  THEME_PALETTES
    .filter((p) => !new Set(['bravo-default', 'calm-pro', 'modern', 'luxury', 'contrast']).has(p.id))
    .map((p) => [p.id, {
      primary: p.primary, secondary: p.secondary, background: p.background,
      surface: p.surface, accent: p.accent, textPrimary: p.textPrimary, radius: p.radius,
    }]),
);
const _extraThemes: Array<[string, string]> = [
  ['royal-blue', 'أزرق ملكي'], ['emerald', 'زمردي'], ['midnight', 'منتصف الليل'], ['pure-white', 'أبيض نقي'],
  ['graphite', 'جرافيت'], ['ocean', 'محيطي'], ['sapphire', 'ياقوتي'], ['forest', 'غاباتي'],
  ['burgundy', 'عنابي'], ['copper', 'نحاسي'], ['silver', 'فضي'], ['violet', 'بنفسجي'],
  ['teal', 'فيروزي'], ['rose', 'وردي'], ['sand', 'رملي'],
];
export function themeFromPalette(id: string, name: string): ThemeTokens {
  const p = _paletteExtras[id];
  if (!p) return { ...DEFAULT_THEME, id, name };
  return {
    id, name,
    colors: {
      ...DEFAULT_COLORS,
      primary: p.primary, secondary: p.secondary, background: p.background, surface: p.surface,
      accent: p.accent, textPrimary: p.textPrimary, btnPrimary: p.primary,
      inputBg: p.surface, selectBg: p.surface, navBg: p.surface,
      navActive: p.primary, headerBg: p.surface, modalBg: p.surface,
      tableRowHover: p.background, surfaceHover: p.background,
    },
    modules: DEFAULT_MODULES,
    effects: { ...DEFAULT_EFFECTS, radius: p.radius },
  };
}
export const BUILTIN_THEMES: ThemeTokens[] = [
  DEFAULT_THEME,
  { id: 'calm-pro', name: 'احترافي هادئ', colors: { ...DEFAULT_COLORS, primary: DT_COLORS.blue600, primaryLight: DT_COLORS.blue500, primaryDark: DT_COLORS.blue800, accent: DT_COLORS.blue500, background: DT_COLORS.slate50, surface: DT_COLORS.white, btnPrimary: DT_COLORS.blue600 }, modules: DEFAULT_MODULES, effects: { ...DEFAULT_EFFECTS, radius: 'var(--p-rem-1)', hoverLiftPx: '3', shadow: `0 var(--p-px-4) var(--p-px-8) -2px ${DT_COLORS.black08}`, cardShadow: `0 var(--p-px-4) var(--p-px-8) -2px ${DT_COLORS.black08}` } },
  { id: 'modern', name: 'عصري', colors: { ...DEFAULT_COLORS, primary: DT_COLORS.violet600, primaryLight: DT_COLORS.violet400, accent: DT_COLORS.violet400, background: DT_COLORS.violet50, surface: DT_COLORS.white, secondary: DT_COLORS.teal500 }, modules: DEFAULT_MODULES, effects: { ...DEFAULT_EFFECTS, radius: 'var(--p-rem-1-75)', hoverLiftPx: '5', shadow: `0 var(--p-px-16) var(--p-px-32) -8px ${DT_COLORS.violet600_20}` } },
  { id: 'luxury', name: 'فاخر', colors: { ...DEFAULT_COLORS, primary: DT_COLORS.amber800, primaryLight: DT_COLORS.amber700, primaryDark: DT_COLORS.amber900, accent: DT_COLORS.amber600, background: DT_COLORS.amber50, badgeNeutral: DT_COLORS.stone600 }, modules: DEFAULT_MODULES, effects: { ...DEFAULT_EFFECTS, radius: 'var(--p-rem-0-75)', hoverLiftPx: '3', cardShadow: `0 var(--p-px-16) var(--p-px-32) -12px ${DT_COLORS.amber800_25}` } },
  { id: 'contrast', name: 'عالي التباين', colors: { ...DEFAULT_COLORS, primary: DT_COLORS.black, background: DT_COLORS.white, surface: DT_COLORS.white, textPrimary: DT_COLORS.black, textSecondary: DT_COLORS.slate800, textMuted: DT_COLORS.slate700, border: DT_COLORS.slate400, badgeNeutral: DT_COLORS.slate700 }, modules: DEFAULT_MODULES, effects: { ...DEFAULT_EFFECTS, animateHover: false, motionEnabled: true } },
  ..._extraThemes.map(([id, name]) => themeFromPalette(id, name)),
];

/** أرشيف آمن للثيمات القديمة خارج العشرين: تُحفظ في localStorage ولا تُعرض كنشطة */
export const THEME_ARCHIVE_KEY = 'bravo-design-theme-archive-v1';
export function archiveForeignThemes(themes: ThemeTokens[]): ThemeTokens[] {
  try {
    const activeIds = new Set(BUILTIN_THEMES.map((t) => t.id));
    const foreign = themes.filter((t) => !activeIds.has(t.id));
    if (foreign.length) {
      const raw = window.localStorage.getItem(THEME_ARCHIVE_KEY);
      const prev = raw ? (JSON.parse(raw) as ThemeTokens[]) : [];
      window.localStorage.setItem(THEME_ARCHIVE_KEY, JSON.stringify([...prev, ...foreign]));
    }
  } catch { /* ignore */ }
  return themes;
}
export const STORAGE_KEY = 'bravo-design-theme-v1';

export function applyThemeTokens(theme: ThemeTokens): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const c = theme.colors;
  const set = (k: string, v: string) => root.style.setProperty(k, v);
  set('--primary', c.primary); set('--primary-light', c.primaryLight); set('--primary-dark', c.primaryDark);
  set('--secondary', c.secondary); set('--secondary-light', c.secondaryLight); set('--accent', c.accent);
  set('--background', c.background); set('--surface', c.surface); set('--surface-hover', c.surfaceHover);
  set('--border', c.border); set('--text-primary', c.textPrimary); set('--text-secondary', c.textSecondary); set('--text-muted', c.textMuted);
  set('--btn-primary', c.btnPrimary); set('--btn-save-fallback', c.btnSave); set('--btn-success', c.btnSuccess);
  set('--btn-warning', c.btnWarning); set('--btn-danger', c.btnDanger); set('--btn-info', c.btnInfo); set('--btn-neutral', c.btnNeutral);
  set('--success', c.success); set('--success-bg', c.successBg);
  set('--warning', c.warning); set('--warning-bg', c.warningBg);
  set('--error', c.error); set('--error-bg', c.errorBg);
  set('--info', c.info); set('--info-bg', c.infoBg);
  set('--badge-neutral-bg', c.badgeNeutral); set('--badge-blue-bg', c.badgeBlue); set('--badge-indigo-bg', c.badgeIndigo);
  set('--badge-green-bg', c.badgeGreen); set('--badge-amber-bg', c.badgeAmber); set('--badge-orange-bg', c.badgeOrange); set('--badge-red-bg', c.badgeRed);
  set('--table-head', c.tableHead);
  /* Phase-2 extra hooks consumed by design-overrides.css */
  set('--ds-input-bg', c.inputBg ?? DT_COLORS.white); set('--ds-select-bg', c.selectBg ?? DT_COLORS.white);
  set('--ds-nav-bg', c.navBg ?? DT_COLORS.white); set('--ds-nav-active', c.navActive ?? DT_COLORS.violet700);
  set('--ds-header-bg', c.headerBg ?? DT_COLORS.white);
  set('--ds-modal-bg', c.modalBg ?? DT_COLORS.white); set('--ds-modal-overlay', c.modalOverlay ?? DT_COLORS.slate900_50);
  set('--ds-table-row-hover', c.tableRowHover ?? DT_COLORS.slate50); set('--ds-card-border', c.cardBorder ?? DT_COLORS.white80);
  const e = theme.effects;
  set('--ds-radius', e.radius); set('--ds-shadow', e.shadow ?? ''); set('--ds-card-shadow', e.cardShadow ?? '');
  const motionDuration = (value: string) => value.trim().split(/\s+/)[0] || value;
  const slow = e.transitionSlow ?? DEFAULT_EFFECTS.transitionSlow;
  const bounce = e.transitionBounce ?? DEFAULT_EFFECTS.transitionBounce;
  set('--ds-transition-fast', e.transitionFast); set('--ds-transition-normal', e.transitionNormal);
  set('--ds-transition-slow', slow);
  set('--ds-transition-bounce', bounce);
  /* مدة فقط — للقواعد التي تستخدم transition-duration بدل shorthand. */
  set('--ds-duration-fast', motionDuration(e.transitionFast));
  set('--ds-duration-normal', motionDuration(e.transitionNormal));
  set('--ds-duration-slow', motionDuration(slow));
  set('--ds-duration-bounce', motionDuration(bounce));
  set('--ds-hover-lift', `translateY(-${e.hoverLiftPx}px)`); set('--ds-hover-lift-scale', e.hoverScale ?? '1'); set('--ds-popup-radius-scale', e.popupRadiusScale ?? '1'); root.dataset.dsOverlay = e.overlayCustom ? 'custom' : '';
  set('--sizing-table-cell-py', `calc(var(--p-rem-0-7) * ${e.tableRowScale ?? '1'})`);
  set('--ds-glow-scale', e.glowScale ?? '1');
  set('--ds-badge-size-scale', e.badgeSizeScale ?? '1');
  set('--ds-radius-scale', (e as DesignEffects).radiusScale ?? '1');
  if (e.badgeRadius) root.style.setProperty('--ds-badge-radius', e.badgeRadius); else root.style.removeProperty('--ds-badge-radius');
  set('--ds-nav-radius', e.navRadius || 'inherit'); set('--ds-nav-hover', e.navHoverColor || 'transparent');
  root.dataset.dsNavRadius = e.navRadius ? 'custom' : '';
  root.dataset.dsNavHover = e.navHoverCustom ? 'custom' : '';
  root.dataset.dsNavActive = e.navActiveCustom ? 'custom' : '';
  root.dataset.dsTableRows = (e.tableRowScale && e.tableRowScale !== '1') ? 'custom' : '';
  set('--ds-table-head-weight', e.tableHeadWeight ?? '900');
  set('--ds-table-border', e.tableBorderColor ?? P['d6deea']);
  root.dataset.dsTable = e.tableBorder === 'unified' ? 'custom' : (e.tableBorder === 'none' ? 'none' : '');
  root.dataset.dsThead = (e.tableHeadWeight && e.tableHeadWeight !== '900') ? 'custom' : '';
  root.dataset.designMotion = e.motionEnabled ? 'on' : 'off';
  root.dataset.designHover = e.animateHover ? 'on' : 'off';
  /* تقليل الحركة: 'system' يتبع النظام، 'on' يجبر التقليل، 'off' ينبيه حتى مع أمر النظام */
  const prefersReduce = typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
  const effReduce = e.reduceMotion === 'on' ? true : e.reduceMotion === 'off' ? false : prefersReduce;
  root.dataset.reduce = effReduce ? 'on' : 'off';
}

/* النسخ المحفوظة قديما كانت تكتب textMuted = slate400 القديم (2.54:1 على الأبيض).
   نعيدها إلى الحبر المركزي عند القراءة فقط — بدون لمس localStorage ولا قاعدة البيانات،
   وأي لون مخصص آخر يبقى كما هو. */
const LEGACY_MUTED_INKS = new Set([DT_COLORS.slate400, DT_COLORS.slate400.toUpperCase()]);
function normalizeThemeColors(t: ThemeTokens): ThemeTokens {
  if (!t.colors || !LEGACY_MUTED_INKS.has(t.colors.textMuted)) return t;
  return { ...t, colors: { ...t.colors, textMuted: DEFAULT_COLORS.textMuted } };
}

function mergeThemeDefaults(t: ThemeTokens): ThemeTokens {
  return normalizeThemeColors({
    ...DEFAULT_THEME,
    ...t,
    colors: { ...DEFAULT_COLORS, ...(t.colors ?? {}) },
    modules: { ...DEFAULT_MODULES, ...(t.modules ?? {}) },
    effects: { ...DEFAULT_EFFECTS, ...(t.effects ?? {}) },
  } as ThemeTokens);
}

export function loadThemesFromStorage(): { themes: ThemeTokens[]; activeId: string } {
  if (typeof window === 'undefined') return { themes: BUILTIN_THEMES.map(mergeThemeDefaults), activeId: DEFAULT_THEME.id };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { themes: ThemeTokens[]; activeId: string };
      if (Array.isArray(parsed.themes) && parsed.themes.length) {
        const themes = parsed.themes.map(mergeThemeDefaults);
        if (!themes.some((t) => t.id === parsed.activeId)) parsed.activeId = DEFAULT_THEME.id;
        return { themes, activeId: parsed.activeId };
      }
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ themes: BUILTIN_THEMES.map(mergeThemeDefaults), activeId: DEFAULT_THEME.id }));
  } catch { /* ignore */ }
  return { themes: BUILTIN_THEMES.map(mergeThemeDefaults), activeId: DEFAULT_THEME.id };
}

export function persistThemes(themes: ThemeTokens[], activeId: string): void {
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ themes, activeId })); } catch { /* ignore */ }
}

export async function syncThemeToServer(themes: ThemeTokens[], activeId: string): Promise<boolean> {
  try {
    const res = await putSetting('design.theme.v1', { themes, activeId });
    return res?.ok ?? false;
  } catch { return false; }
}

export async function loadThemesFromServer(): Promise<{ themes: ThemeTokens[]; activeId: string } | null> {
  try {
    const res = await fetch('/api/settings?key=design.theme.v1', { method: 'GET' });
    if (!res.ok) return null;
    const json = await res.json() as { values?: Record<string, unknown> };
    const v = json.values?.['design.theme.v1'] as { themes: ThemeTokens[]; activeId: string } | undefined;
    if (v && Array.isArray(v.themes) && v.themes.length) {
      return { themes: v.themes.map(normalizeThemeColors), activeId: v.activeId };
    }
    return null;
  } catch { return null; }
}
