import { DEFAULT_SETTINGS_SPECS } from './specs';
import { DEFAULT_NUM_FONT, DEFAULT_UI_FONT, numFontById, uiFontById } from './fonts';
import { DEFAULT_THEME_ID, THEME_BY_ID } from './themes';
import type { EngineId, SettingState, UiLanguage, UiPolicy } from './types';
import { P } from '@/design/system/palette';

/**
 * BRAVO — مخزن سياسة الواجهة (UiPolicy) وتطبيقها على المستند.
 *
 * • الحفظ الفوري: localStorage أولًا (استجابة بدون وميض).
 * • المزامنة مع الخادم: تُطبَّق لاحقًا عبر `/api/v1/settings` (انظر settings-sync).
 * • كل تغيير يُسجَّل في سجل تغييرات محلي (قبل/بعد) يظهر في تبويب سجل التدقيق.
 */

export const POLICY_KEY = 'bravo.control.policy.v2';
/** مفتاح الإصدار السابق — يُقرأ مرة واحدة للترحيل ثم يبقى مكانه (لا حذف لبيانات المستخدم). */
export const LEGACY_POLICY_KEY = 'bravo.control.policy.v1';
export const CHANGELOG_KEY = 'bravo.control.changelog.v1';
export const THEMING_KEY = 'bravo.control.section-theming.v1';
export const VIEW_PREFS_KEY = 'bravo.control.view-prefs.v1';
export const CONTROL_EVENT = 'bravo:control-changed';

/** القيمة الافتراضية لنصف قطر الزوايا في المواصفة — الجسر يبدأ منها. */
export const DEFAULT_RADIUS_PX = 14;
/** نصف قطر الشارات/الكروت الحالي في نظام التصميم (1.5rem) — أساس تحويل المقياس. */
const DS_RADIUS_BASE_PX = 24;

/**
 * هل الإعداد مُعدَّل عن قيمته الافتراضية في المواصفة؟
 * الجسور مع بقية النظام تعمل فقط عند التعديل، عشان الشكل الافتراضي مايتغيرش أبدًا
 * ولو تغيّرت القيم الافتراضية في specs.ts لاحقًا.
 */
/** قيمة منطقية من السياسة (للمفاتيح اللي بتقرأها مكوّنات الشِل). */
export function policyBool(engine: EngineId, key: string, fallback = false): boolean {
  if (typeof window === 'undefined') return fallback;
  const spec = DEFAULT_SETTINGS_SPECS.find((s2) => s2.engine === engine && s2.key === key);
  const cell = readPolicy()[engine]?.[key];
  if (cell?.enabled === false) return fallback;
  if (typeof cell?.value === 'boolean') return cell.value;
  return typeof spec?.defaultValue === 'boolean' ? spec.defaultValue : fallback;
}

/** شكل العرض الافتراضي للجداول/الشبكات من محرك الجداول. */
export function policyDefaultViewMode(fallback: 'grid' | 'table' = 'grid'): 'grid' | 'table' {
  if (typeof window === 'undefined') return fallback;
  const raw = String(readValue(readPolicy(), 'table_grid', 'defaultViewMode', 'table'));
  return raw === 'grid' ? 'grid' : raw === 'table' ? 'table' : fallback;
}

/** حد رفع الصور الفعلي (ميجابايت) من محرك الصور والوسائط. */
export function policyUploadMaxMb(fallback = 5): number {
  if (typeof window === 'undefined') return fallback;
  const raw = Number(readValue(readPolicy(), 'media', 'maxUploadMb', 5));
  return Number.isFinite(raw) && raw > 0 ? raw : fallback;
}

/** جودة ضغط الصور (0–1) من محرك الصور والوسائط. */
export function policyCompressionQuality(fallback = 0.82): number {
  if (typeof window === 'undefined') return fallback;
  const raw = Number(readValue(readPolicy(), 'media', 'compressionQuality', 82));
  if (!Number.isFinite(raw) || raw <= 0) return fallback;
  return Math.min(1, Math.max(0.4, raw / 100));
}

/** حجم الصفحة الفعلي للجداول — يقرأ «عدد الصفوف في الصفحة» من التحكم المركزي. */
export function policyPageSize(fallback = 20): number {
  if (typeof window === 'undefined') return fallback;
  const raw = Number(readValue(readPolicy(), 'table_grid', 'pageSize', '20'));
  return Number.isFinite(raw) && raw > 0 ? raw : fallback;
}

export function isOverridden(policy: UiPolicy, engine: EngineId, key: string): boolean {
  const spec = DEFAULT_SETTINGS_SPECS.find((s) => s.engine === engine && s.key === key);
  const cell = policy[engine]?.[key];
  if (!spec || !cell) return false;
  if (cell.enabled === false) return false;
  return JSON.stringify(cell.value) !== JSON.stringify(spec.defaultValue);
}

/** سطر في سجل التغييرات المحلي. */
export interface ChangeLogEntry {
  id: string;
  at: string;
  engine: EngineId | 'system';
  key: string;
  labelAr: string;
  oldValue: unknown;
  newValue: unknown;
  actor: string;
}

/** بناء السياسة الافتراضية من المواصفة. */
export function buildDefaultPolicy(): UiPolicy {
  const policy = {} as UiPolicy;
  for (const spec of DEFAULT_SETTINGS_SPECS) {
    if (!policy[spec.engine]) policy[spec.engine] = {};
    policy[spec.engine][spec.key] = { value: spec.defaultValue, enabled: spec.defaultEnabled };
  }
  return policy;
}

/** دمج أي سياسة محفوظة مع الافتراضيات (يضمن وجود كل مفتاح جديد). */
export function mergePolicy(saved: unknown): UiPolicy {
  const base = buildDefaultPolicy();
  if (!saved || typeof saved !== 'object') return base;
  const raw = saved as Record<string, Record<string, SettingState>>;
  for (const engine of Object.keys(base) as EngineId[]) {
    const savedEngine = raw[engine];
    if (!savedEngine || typeof savedEngine !== 'object') continue;
    for (const key of Object.keys(base[engine])) {
      const v = savedEngine[key];
      if (!v || typeof v !== 'object') continue;
      const spec = DEFAULT_SETTINGS_SPECS.find((s) => s.engine === engine && s.key === key);
      const fallback = base[engine][key];
      let value = v.value;
      if (spec?.type === 'number') {
        const n = Number(value);
        value = Number.isFinite(n) ? n : fallback.value;
      } else if (spec?.type === 'boolean') {
        value = value === true || value === 'true';
      } else if (spec?.type === 'select' && spec.options && !spec.options.some((o) => o.value === String(value))) {
        value = fallback.value;
      }
      base[engine][key] = { value: value as string | number | boolean, enabled: v.enabled !== false };
    }
  }
  return base;
}

/** قراءة السياسة من المتصفح (آمنة على الخادم). */
export function readPolicy(): UiPolicy {
  if (typeof window === 'undefined') return buildDefaultPolicy();
  try {
    const raw = window.localStorage.getItem(POLICY_KEY);
    if (raw) return mergePolicy(JSON.parse(raw));

    /* ترحيل v1 → v2: الثيم الافتراضي القديم (dark_luxury) بقى light_professional
       المطابق لهوية البرنامج. نحفظ كل اختيارات المستخدم ونصحّح الثيم فقط لتفادي
       انقلاب الشاشة إلى الداكن لمجرد تغيير الافتراضي. */
    const legacyRaw = window.localStorage.getItem(LEGACY_POLICY_KEY);
    if (legacyRaw) {
      const migrated = mergePolicy(JSON.parse(legacyRaw));
      migrated.theme = { ...migrated.theme, preset: { value: DEFAULT_THEME_ID, enabled: true } };
      try {
        window.localStorage.setItem(POLICY_KEY, JSON.stringify(migrated));
      } catch {
        /* التخزين ممتلئ — نكمل بالقيمة في الذاكرة */
      }
      return migrated;
    }

    return mergePolicy(null);
  } catch {
    return buildDefaultPolicy();
  }
}

/** قراءة قيمة إعداد واحد. */
export function readValue<K extends string | number | boolean>(policy: UiPolicy, engine: EngineId, key: string, fallback: K): K {
  const cell = policy[engine]?.[key];
  if (!cell) return fallback;
  return (cell.enabled === false ? fallback : (cell.value as K)) ?? fallback;
}

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** تسجيل تغيير (قبل/بعد) في السجل المحلي. */
export function logChange(entry: Omit<ChangeLogEntry, 'id' | 'at'>): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(CHANGELOG_KEY);
    const list = raw ? (JSON.parse(raw) as ChangeLogEntry[]) : [];
    list.unshift({ ...entry, id: uid(), at: new Date().toISOString() });
    window.localStorage.setItem(CHANGELOG_KEY, JSON.stringify(list.slice(0, 300)));
  } catch {
    /* التخزين ممتلئ أو محظور — لا نُسقط الواجهة */
  }
}

export function readChangeLog(): ChangeLogEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CHANGELOG_KEY);
    return raw ? (JSON.parse(raw) as ChangeLogEntry[]) : [];
  } catch {
    return [];
  }
}

export function clearChangeLog(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(CHANGELOG_KEY);
}

/** حفظ السياسة كاملة. */
export function writePolicy(policy: UiPolicy): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(POLICY_KEY, JSON.stringify(policy));
  } catch {
    /* تجاهل */
  }
  applyPolicy(policy);
  try {
    window.dispatchEvent(new CustomEvent(CONTROL_EVENT, { detail: policy }));
  } catch {
    /* بيئة قديمة */
  }
}

/** تعديل إعداد واحد مع تسجيل التغيير. */
export function setSetting(policy: UiPolicy, engine: EngineId, key: string, patch: Partial<SettingState>, actor = 'المستخدم الحالي'): UiPolicy {
  const spec = DEFAULT_SETTINGS_SPECS.find((s) => s.engine === engine && s.key === key);
  if (!spec) return policy;
  const before = policy[engine]?.[key] ?? { value: spec.defaultValue, enabled: spec.defaultEnabled };
  const next: SettingState = { ...before, ...patch };
  const result: UiPolicy = { ...policy, [engine]: { ...policy[engine], [key]: next } };
  logChange({
    engine,
    key,
    labelAr: spec.labelAr,
    oldValue: before.value,
    newValue: next.value,
    actor,
  });
  return result;
}

/** إعادة ضبط محرك واحد على القيمة الافتراضية. */
export function resetEnginePolicy(policy: UiPolicy, engine: EngineId): UiPolicy {
  const next: UiPolicy = { ...policy, [engine]: {} };
  for (const spec of DEFAULT_SETTINGS_SPECS.filter((s) => s.engine === engine)) {
    next[engine][spec.key] = { value: spec.defaultValue, enabled: spec.defaultEnabled };
    logChange({
      engine,
      key: spec.key,
      labelAr: spec.labelAr,
      oldValue: policy[engine]?.[spec.key]?.value,
      newValue: spec.defaultValue,
      actor: 'إعادة ضبط المحرك',
    });
  }
  return next;
}

/** استعادة كل الإعدادات الافتراضية. */
export function resetAllPolicy(_policy: UiPolicy): UiPolicy {
  const fresh = buildDefaultPolicy();
  logChange({ engine: 'system', key: 'all', labelAr: 'استعادة كل الإعدادات الافتراضية', oldValue: null, newValue: 'defaults', actor: 'إعادة ضبط شاملة' });
  return fresh;
}

/** حالة تفعيل «ألوان الأقسام». */
export function readSectionTheming(): boolean {
  if (typeof window === 'undefined') return true;
  const v = window.localStorage.getItem(THEMING_KEY);
  return v === null ? true : v === '1';
}

export function writeSectionTheming(on: boolean): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(THEMING_KEY, on ? '1' : '0');
  applySectionTheming(on);
  try {
    window.dispatchEvent(new CustomEvent(CONTROL_EVENT));
  } catch {
    /* تجاهل */
  }
}

function bool(policy: UiPolicy, engine: EngineId, key: string, fallback: boolean): boolean {
  const cell = policy[engine]?.[key];
  if (!cell || cell.enabled === false) return fallback;
  return cell.value === true;
}

/**
 * تطبيق السياسة على `<html>` عبر `data-*` وخصائص CSS.
 * كل الأنماط تقرأ هذه السمات — لا يوجد مكوّن يفرض شكلًا بنفسه.
 */
export function applyPolicy(policy: UiPolicy): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const set = (k: string, v: string) => root.style.setProperty(k, v);

  /* التخطيط */
  root.dataset.density = String(readValue(policy, 'layout', 'density', 'comfortable'));
  const maxWidth = String(readValue(policy, 'layout', 'maxWidth', 'full'));
  set('--ct-max-width', maxWidth === 'full' ? '2560px' : `${maxWidth}px`);
  root.dataset.wideLayout = maxWidth === '1440' ? 'narrow' : maxWidth === '1920' ? 'medium' : 'full';
  root.dataset.sidebarCollapsed = bool(policy, 'layout', 'sidebarCollapsed', false) ? '1' : '0';
  root.dataset.mobileBar = bool(policy, 'layout', 'showMobileBottomBar', true) ? 'on' : 'off';

  /* الحركة */
  root.dataset.pageAnim = bool(policy, 'animation', 'pageTransitions', true) ? 'on' : 'off';
  root.dataset.hover = bool(policy, 'animation', 'hoverEffects', true) ? 'on' : 'off';
  root.dataset.press = bool(policy, 'animation', 'pressRipple', true) ? 'on' : 'off';
  root.dataset.glow = bool(policy, 'animation', 'glowEffects', true) ? 'on' : 'off';
  root.dataset.zoom = bool(policy, 'animation', 'zoomPreview', true) ? 'on' : 'off';
  root.dataset.shimmer = bool(policy, 'animation', 'skeletonShimmer', true) ? 'on' : 'off';
  const duration = Number(readValue(policy, 'animation', 'durationMs', 220));
  set('--anim-ms', `${Number.isFinite(duration) ? duration : 220}ms`);

  /* المؤثرات البصرية */
  root.dataset.glass = bool(policy, 'visual_effects', 'glassmorphism', true) ? 'on' : 'off';
  root.dataset.shadows = bool(policy, 'visual_effects', 'elevationShadows', true) ? 'on' : 'off';
  /* `data-ambient` اتشال مع الخلفيات: النظام بقى أسطحًا مسطّحة بلا هالات. */
  const radius = Number(readValue(policy, 'visual_effects', 'borderRadiusPx', 14));
  set('--radius-card', `${Number.isFinite(radius) ? radius : 14}px`);

  /* الجداول */
  root.dataset.viewMode = String(readValue(policy, 'table_grid', 'defaultViewMode', 'table'));
  root.dataset.stickyHead = bool(policy, 'table_grid', 'stickyHeaders', true) ? 'on' : 'off';
  root.dataset.multiSelect = bool(policy, 'table_grid', 'enableMultiSelect', true) ? 'on' : 'off';
  set('--ct-page-size', String(readValue(policy, 'table_grid', 'pageSize', '20')));

  /* الوسائط */
  set('--ct-upload-max', `${Number(readValue(policy, 'media', 'maxUploadMb', 5)) || 5}MB`);
  set('--ct-compress', String(Number(readValue(policy, 'media', 'compressionQuality', 82)) || 82));

  /* اللغات */
  const lang = String(readValue(policy, 'localization', 'language', 'ar')) as UiLanguage;
  root.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  root.dataset.numerals = String(readValue(policy, 'localization', 'numeralStyle', 'western'));
  root.dataset.country = String(readValue(policy, 'localization', 'countryCode', 'EG'));

  /* الثيم: نُفعّل متغيرات الثيم المختار على مستوى المستند */
  const presetId = String(readValue(policy, 'theme', 'preset', DEFAULT_THEME_ID));
  const preset = THEME_BY_ID[presetId] ?? THEME_BY_ID[DEFAULT_THEME_ID];
  root.dataset.theme = preset.id;
  root.dataset.themeMode = preset.mode;
  set('--ct-accent', preset.accent);
  set('--ct-accent-2', preset.accentSecondary);
  set('--ct-bg-base', preset.bgBase);
  set('--ct-bg-surface', preset.bgSurface);
  set('--ct-bg-elevated', preset.bgElevated);
  set('--ct-text', preset.textPrimary);
  set('--ct-text-2', preset.textSecondary);
  set('--ct-border', preset.border);

  /* ألوان الأقسام القابلة للتخصيص (ستة ألوان) */
  const deptMap: Array<[string, string]> = [
    ['detergents', String(readValue(policy, 'theme', 'deptColorDetergents', P['2563eb']))],
    ['cosmetics', String(readValue(policy, 'theme', 'deptColorCosmetics', P['9333ea']))],
    ['perfumes', String(readValue(policy, 'theme', 'deptColorPerfumes', P['d97706']))],
    ['inventory', String(readValue(policy, 'theme', 'deptColorInventory', P['059669']))],
    ['manufacturing', String(readValue(policy, 'theme', 'deptColorManufacturing', P['e11d48']))],
    ['accounting', String(readValue(policy, 'theme', 'deptColorAccounting', P['1e3a8a']))],
  ];
  for (const [id, color] of deptMap) {
    set(`--sc-override-${id}`, color);
  }

  /* حجم الخط العام + توضيح النصوص (WCAG) */
  const fontScale = Number(readValue(policy, 'theme', 'fontScale', 100));
  const safeScale = Number.isFinite(fontScale) ? Math.min(135, Math.max(85, fontScale)) : 100;
  set('--font-scale', String(safeScale / 100));
  root.dataset.fontScale = String(safeScale);
  root.dataset.textClarity = bool(policy, 'theme', 'highContrastText', true) ? 'high' : 'standard';

  /* العملات: العملة النشطة، المزامنة، الشارة، اللمعان، اللغة */
  root.dataset.currency = String(readValue(policy, 'currency_units', 'baseCurrency', 'EGP'));
  root.dataset.fxAuto = bool(policy, 'currency_units', 'autoSyncFx', true) ? 'on' : 'off';
  root.dataset.currChips = bool(policy, 'currency_units', 'showCurrencyChips', true) ? 'on' : 'off';
  root.dataset.currGleam = bool(policy, 'currency_units', 'currencyGleamEnabled', true) ? 'on' : 'off';
  root.dataset.currencyLang = String(readValue(policy, 'currency_units', 'currencyBadgeLanguage', 'auto'));

  const gleamSpeeds: Record<string, [string, string]> = {
    calm: ['9.5s', '11.5s'],
    balanced: ['5.6s', '6.8s'],
    lively: ['3.6s', '4.4s'],
  };
  const speedId = String(readValue(policy, 'currency_units', 'currencyGleamSpeed', 'balanced'));
  const [gleamDur, chipDur] = gleamSpeeds[speedId] ?? gleamSpeeds.balanced;
  set('--curr-gleam-dur', gleamDur);
  set('--curr-chip-dur', chipDur);

  const gleamAlphas: Record<string, [string, string]> = {
    soft: ['0.30', '0.24'],
    rich: ['0.62', '0.50'],
    brilliant: ['0.86', '0.72'],
  };
  const intensityId = String(readValue(policy, 'currency_units', 'currencyGleamIntensity', 'rich'));
  const [gleamAlpha, chipAlpha] = gleamAlphas[intensityId] ?? gleamAlphas.rich;
  set('--curr-gleam-alpha', gleamAlpha);
  set('--curr-chip-alpha', chipAlpha);

  const decimals = Number(readValue(policy, 'currency_units', 'moneyDecimals', 2));
  set('--ct-money-decimals', String(Number.isFinite(decimals) ? decimals : 2));
  const fxHours = Number(readValue(policy, 'currency_units', 'fxRefreshHours', 1));
  set('--ct-fx-refresh-h', String(Number.isFinite(fxHours) ? fxHours : 1));

  /* ── الجسر مع بقية نظام التصميم ──────────────────────────────
     المحركات بتتحكم في توكنات التصميم الفعلية (مش متغيرات التحكم المركزي بس):
     · اللمعان  → --ds-glow-scale
     · التحويم → --ds-hover-lift-scale
     · الزوايا  → --ds-radius-scale (فقط لو الإعداد اتغيّر عن 14px)
     · الثيم    → --ds-theme-* (فقط لو الثيم المختار غير الافتراضي)
     القاعدة: الافتراضي مايلمسش أي توكن ⇒ الشكل الحالي زي ما هو بالحرف. */
  set('--ds-glow-scale', bool(policy, 'animation', 'glowEffects', true) ? '1' : '0');
  set('--ds-hover-lift-scale', bool(policy, 'animation', 'hoverEffects', true) ? '1' : '0');

  if (radius !== DEFAULT_RADIUS_PX) {
    set('--ds-radius-scale', String(Math.round((radius / DS_RADIUS_BASE_PX) * 1000) / 1000));
  } else {
    root.style.removeProperty('--ds-radius-scale');
  }

  /* الثيم يُطبَّق دائمًا — والافتراضي (light_professional) قيمه مطابقة حرفيًا
     لهوية البرنامج الحالية، فالشكل الافتراضي صفر تغيير، وأي ثيم آخر يعيد تلوين
     كل الأقسام والصفحات فورًا. */
  set('--ds-theme-primary', preset.accent);
  set('--ds-theme-primary-light', preset.accentSecondary);
  set('--ds-theme-primary-dark', preset.accentDeep ?? preset.accent);
  set('--ds-theme-accent', preset.accentSecondary);
  set('--ds-theme-secondary', preset.secondary ?? preset.accentSecondary);
  set('--ds-theme-background', preset.bgBase);
  set('--ds-theme-surface', preset.bgSurface);
  set('--ds-theme-surface-hover', preset.bgElevated);
  set('--ds-theme-border', preset.border);
  set('--ds-theme-text-primary', preset.textPrimary);
  set('--ds-theme-text-secondary', preset.textSecondary);
  root.style.colorScheme = preset.mode === 'light' ? 'light' : 'dark';

  /* ألوان الأقسام على المستند */
  applySectionTheming(readSectionTheming());
}

/** تشغيل/إيقاف طبقة ألوان الأقسام. */
export function applySectionTheming(on: boolean): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.sectionTheming = on ? 'on' : 'off';
}

/** حفظ تفضيل عرض (جدول/شبكة) لكل مستخدم لكل قسم. */
export function readViewPreference(sectionId: string): 'table' | 'grid' | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(VIEW_PREFS_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, 'table' | 'grid'>;
    return map[sectionId] ?? null;
  } catch {
    return null;
  }
}

export function writeViewPreference(sectionId: string, mode: 'table' | 'grid'): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(VIEW_PREFS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, 'table' | 'grid'>) : {};
    map[sectionId] = mode;
    window.localStorage.setItem(VIEW_PREFS_KEY, JSON.stringify(map));
  } catch {
    /* تجاهل */
  }
}

/** أسماء الخطوط المختارة — تُقرأ لتطبيقها في الاستوديو. */
export function fontVars(uiFont: string, numFont: string, numerals: string): Record<string, string> {
  const ui = uiFontById(uiFont);
  const num = numFontById(numFont);
  return {
    '--font-ui': ui.stack,
    '--font-num': num.stack,
    '--font-num-tracking': num.tracking,
    '--ct-numerals': numerals,
  };
}

export const DEFAULT_FONT_SELECTION = { ui: DEFAULT_UI_FONT, num: DEFAULT_NUM_FONT };

/* ── استوديو الخطوط: اختيار مستقل عن محركات الإعدادات الـ 54 ── */
export const FONTS_KEY = 'bravo.control.fonts.v1';

export interface FontSelection {
  ui: string;
  num: string;
}

export function readFontSelection(): FontSelection {
  if (typeof window === 'undefined') return { ...DEFAULT_FONT_SELECTION };
  try {
    const raw = window.localStorage.getItem(FONTS_KEY);
    if (!raw) return { ...DEFAULT_FONT_SELECTION };
    const parsed = JSON.parse(raw) as Partial<FontSelection>;
    return { ui: parsed.ui ?? DEFAULT_UI_FONT, num: parsed.num ?? DEFAULT_NUM_FONT };
  } catch {
    return { ...DEFAULT_FONT_SELECTION };
  }
}

/** تطبيق الخطوط على المستند فورًا. */
export function applyFontSelection(selection: FontSelection): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const ui = uiFontById(selection.ui);
  const num = numFontById(selection.num);
  root.style.setProperty('--font-ui', ui.stack);
  root.style.setProperty('--font-num', num.stack);
  root.style.setProperty('--font-num-tracking', num.tracking);
  root.dataset.uiFont = selection.ui;
  root.dataset.numFont = selection.num;
}

export function writeFontSelection(selection: FontSelection, actor = 'المستخدم الحالي'): FontSelection {
  if (typeof window === 'undefined') return selection;
  try {
    window.localStorage.setItem(FONTS_KEY, JSON.stringify(selection));
  } catch {
    /* تجاهل */
  }
  applyFontSelection(selection);
  logChange({ engine: 'theme', key: 'font', labelAr: 'خط الواجهة والأرقام', oldValue: null, newValue: `${selection.ui}/${selection.num}`, actor });
  try {
    window.dispatchEvent(new CustomEvent(CONTROL_EVENT));
  } catch {
    /* تجاهل */
  }
  return selection;
}
