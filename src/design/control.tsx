'use client';
/* ═══ control المركزي — ملفات مدموجة في control.tsx (بانر باسم كل ملف أصلي). ═══ */

import { Armchair, ArrowLeftRight, BadgeCheck, BarChart3, Beaker, Blend, Boxes, Calculator, Check, CheckCircle2, Circle, Coins, DownloadCloud, Droplets, Factory, FlaskConical, GitBranch, Globe, GraduationCap, History, Image as ImageIcon, Layers, LayoutDashboard, type LucideIcon, PaintBucket, Palette, ReceiptText, RefreshCw, RotateCcw, Save, Scale, ScanBarcode, ServerCog, ShieldCheck, ShieldPlus, ShoppingCart, SlidersHorizontal, Smartphone, MonitorSmartphone, Sparkles, Table2, TrendingUp, UserPlus, Users, Wallet, XCircle } from 'lucide-react';
import { type DisplayMode, useDisplayMode } from '@/lib/core';
import { PageTabs, Select, StatRow, Icon3DGlyph } from '@/design/primitives';
import { ColorPickerField } from '@/design/primitives';
import { ALL_SECTION_THEMES, AR_FONTS, CONTROL_EVENT, type ChangeLogEntry, DEFAULT_SETTINGS_SPECS, DEFAULT_THEME_ID, ENGINES, ENGINE_ACCENT_VARS, EN_FONTS, type EngineId, FR_FONTS, type FontSelection, NUM_FONTS, POLICY_KEY, SECTION_THEMES, type SettingSpec, type SettingState, THEME_BY_ID, UI_FONTS, type UiPolicy, applyFontSelection, applyPolicy, applySectionTheming, buildDefaultPolicy, countEngineSettings, isOverridden, isSectionNavigable, mergePolicy, policyDefaultViewMode, readChangeLog, readFontSelection, readPolicy, readSectionTheming, resetAllPolicy, resetEnginePolicy, setSetting, settingsOfEngine, studioFontsHref, toArabicIndic, writeFontSelection, writePolicy, writeSectionTheming } from '@/design/system';
import { useRouter } from 'next/navigation';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useDesign } from '@/components/providers';
import { AuditLogsView } from '@/components/settings';
import { BackupHistoryView } from '@/components/settings';
import { BadgeSection } from '@/components/settings';
import { ColorSourceSection } from '@/components/settings';
import { ColorsSection } from '@/components/settings';
import { CurrenciesManagerView } from '@/components/settings';
import { GlowSection } from '@/components/settings';
import { HoverSection } from '@/components/settings';
import { NavSection } from '@/components/settings';
import { PopupSection } from '@/components/settings';
import { ShapesSection } from '@/components/settings';
import { StyleControlsSection } from '@/components/settings';
import { TableSection } from '@/components/settings';
import { UnitsManagerView } from '@/components/settings';
import { RolesSection, UsersSection } from '@/components/settings';
import { type ButtonScale, DEFAULT_BUTTON_SCALE, applyButtonScale, clampScale, loadButtonScale, saveButtonScale } from '@/lib/core';
import { fetchServerPolicy, initControlSync, schedulePolicyPush, suppressPolicyPush } from '@/lib/core';
import { DEFAULT_CURRENCY_CODE } from '@/lib/currency';
import { CURRENCY_META, currencyFlagCountry, getProgramCurrencyCode, refresh, saveCurrencies, setBaseCurrency, syncCurrenciesToDb } from '@/lib/core';
import { DEFAULT_DENSITY, applyDensity, clampDensity, loadDensity, saveDensity } from '@/lib/core';
import { DATE_FORMAT_EVENT, currencySymbol, formatDateTime } from '@/lib/core';
import { DEFAULT_FONT_SCALE, applyFontScale, clampFontScale, loadFontScale, saveFontScale } from '@/lib/core';
import { formatNumber, getNumberLocale, setNumberLocale } from '@/lib/core';
import { initOfflineImages } from '@/lib/core';
import { type ThresholdConflict, clearOfflineThresholdConflicts, listOfflineThresholdConflicts, offlineConflictsEnabled } from '@/lib/core';
import { PERMISSION_ACTIONS, PERMISSION_ACTION_LABELS, PERMISSION_MODULES, type Permission, type PermissionAction } from '@/lib/core';
import { DEFAULT_SHADOW_LEVEL, type ShadowLevel, applyShadowLevel, clampShadowLevel, loadShadowLevel, saveShadowLevel } from '@/lib/core';
import { DEFAULT_STYLE_CONTROLS, type StyleControls, applyStyleControls, clampStyleControls, loadStyleControls, saveStyleControls } from '@/lib/core';
import { Button, CardShell, RangeInput, StatCard, Switch, ThemeCard } from '@/design/primitives';

/* ═════════ src/design/control/BackupVerifyPanel.tsx (مدمج) ═════════ */
/**
 * BRAVO — لوحة تحقق سلامة النسخ الاحتياطية (verify).
 *
 * تقرأ قائمة اللقطات من `/api/backups/snapshots`، وتتيح التحقق من أي لقطة عبر
 * `POST /api/backups/verify` (قراءة فقط: manifest + SHA-256 لكل blob، بلا أي
 * كتابة على القرص). أسماء الحقول كما ترجعها الـ API — بلا تحويل ولا تخمين.
 */

interface SnapshotRow {
  id: string;
  createdAt?: string | null;
  files?: number;
  branch?: string | null;
}

interface VerifyResult {
  ok: boolean;
  snapshotId: string;
  files: number;
  verified: number;
  missing: string[];
  mismatched: string[];
  totalBytes: number;
}

export function BackupVerifyPanel() {
  const [rows, setRows] = useState<SnapshotRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch('/api/backups/snapshots?kind=snapshots&limit=12', { cache: 'no-store' });
      const json = (await res.json()) as { success?: boolean; entries?: SnapshotRow[]; error?: string };
      if (!res.ok || !json.success) throw new Error(json.error || 'تعذر قراءة اللقطات');
      setRows(Array.isArray(json.entries) ? json.entries.slice(0, 12) : []);
    } catch (error) {
      setRows([]);
      setMessage(error instanceof Error ? error.message : 'تعذر قراءة اللقطات');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const verify = useCallback(async (snapshotId: string) => {
    setVerifying(snapshotId);
    setMessage(null);
    setResult(null);
    try {
      const res = await fetch('/api/backups/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ snapshotId }),
      });
      const json = (await res.json()) as VerifyResult & { success?: boolean; error?: string };
      if (!res.ok || !json.success) throw new Error(json.error || 'فشل التحقق');
      setResult(json);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'فشل التحقق');
    } finally {
      setVerifying(null);
    }
  }, []);

  return (
    <section className="cc-card">
      <h2 className="cc-card-title">
        <ShieldCheck size={16} aria-hidden /> تحقق سلامة النسخ (Verify)
      </h2>
      <p className="cc-card-sub">
        يقرأ الـ manifest ويتحقق من SHA-256 لكل ملف داخل اللقطة — قراءة فقط، ولا يكتب أي بايت على القرص.
      </p>

      <div className="cc-fx-actions">
        <button type="button" className="cc-btn" onClick={() => void load()} disabled={loading}>
          <RefreshCw size={15} aria-hidden /> {loading ? 'جارٍ التحميل…' : 'تحديث قائمة اللقطات'}
        </button>
      </div>

      {message ? <div className="cc-note cc-fx-error">{message}</div> : null}

      {rows.length === 0 && !loading && !message ? (
        <div className="cc-empty">لا توجد لقطات متاحة على هذا الخادم.</div>
      ) : null}

      <div className="cc-log">
        {rows.map((row) => (
          <div className="cc-log-row" key={row.id}>
            <div>
              <div className="cc-row-name">{(row.id || '').slice(0, 22) || '—'}</div>
              <div className="cc-row-code">
                {row.createdAt ? formatDateTime(row.createdAt) : '—'} · {formatNumber(row.files ?? 0, 0)} ملف
                {row.branch ? ` · ${row.branch}` : ''}
              </div>
            </div>
            <button
              type="button"
              className="cc-btn"
              onClick={() => void verify(row.id)}
              disabled={verifying === row.id}
            >
              {verifying === row.id ? 'جارٍ التحقق…' : 'تحقق'}
            </button>
          </div>
        ))}
      </div>

      {result ? (
        <div className={result.ok ? 'cc-note cc-fx-ok' : 'cc-note cc-fx-error'}>
          <strong className="cc-fx-verify-head">
            {result.ok ? <CheckCircle2 size={15} aria-hidden /> : <XCircle size={15} aria-hidden />}
            {result.ok ? 'اللقطة سليمة' : 'اللقطة بها مشاكل'}
          </strong>
          <div className="cc-row-code">
            {formatNumber(result.verified, 0)} من {formatNumber(result.files, 0)} ملفًا مطابق ·{' '}
            {formatNumber(result.totalBytes / 1024 / 1024, 2)} ميجابايت
          </div>
          {result.missing.length > 0 ? (
            <div className="cc-row-code">ملفات ناقصة: {result.missing.slice(0, 5).join(' · ')}</div>
          ) : null}
          {result.mismatched.length > 0 ? (
            <div className="cc-row-code">ملفات مختلفة: {result.mismatched.slice(0, 5).join(' · ')}</div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

/* ═════════ src/design/control/CentralAuditPanel.tsx (مدمج) ═════════ */
/**
 * BRAVO — سجل التدقيق المركزي (central_audit_logs).
 *
 * كل إجراء من إجراءات التحكم المركزي (reset / update_fx / sync_fx_usd /
 * add_unit / toggle_seat / save_view_pref) يُكتب في الجدول على الخادم.
 * هذه اللوحة تقرأه من `GET /api/v1/audit` — عرض فقط.
 */

interface AuditRow {
  id: string;
  action: string;
  target: string | null;
  detail: unknown;
  ipAddress: string | null;
  createdAt: string;
}

const ACTION_LABELS: Record<string, string> = {
  reset: 'إعادة ضبط كل الإعدادات',
  policy: 'حفظ سياسة الواجهة',
  save_view_pref: 'حفظ تفضيل عرض',
  update_fx: 'تعديل أسعار صرف',
  sync_fx_usd: 'مزامنة أسعار من الدولار',
  add_unit: 'إضافة وحدة قياس',
  toggle_seat: 'فتح/غلق مقعد',
  create_role: 'إنشاء دور',
};

export function CentralAuditPanel() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch('/api/v1/audit', { cache: 'no-store' });
      const json = (await res.json()) as { success?: boolean; entries?: AuditRow[]; error?: string };
      if (!res.ok || !json.success) throw new Error(json.error || 'تعذر قراءة سجل التدقيق المركزي');
      setRows(Array.isArray(json.entries) ? json.entries : []);
    } catch (error) {
      setRows([]);
      setMessage(error instanceof Error ? error.message : 'تعذر قراءة سجل التدقيق المركزي');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(id);
  }, [load]);

  return (
    <section className="cc-card">
      <h2 className="cc-card-title">
        <History size={16} aria-hidden /> سجل التدقيق المركزي (central_audit_logs)
      </h2>
      <p className="cc-card-sub">
        كل إجراء إداري يُسجَّل على الخادم بالمنفّذ والهدف والتوقيت وعنوان IP — مستقل عن سجل التغييرات المحلي.
      </p>

      <div className="cc-fx-actions">
        <button type="button" className="cc-btn" onClick={() => void load()} disabled={loading}>
          <RefreshCw size={15} aria-hidden /> {loading ? 'جارٍ التحميل…' : 'تحديث السجل'}
        </button>
        <span className="cc-chip">{formatNumber(rows.length, 0)} إجراء</span>
      </div>

      {message ? <div className="cc-note cc-fx-error">{message}</div> : null}

      <div className="cc-log">
        {rows.length === 0 && !message ? (
          <div className="cc-empty">لا توجد إجراءات مسجّلة على الخادم بعد.</div>
        ) : (
          rows.map((row) => (
            <div className="cc-log-row" key={row.id}>
              <div>
                <div className="cc-row-name">{ACTION_LABELS[row.action] ?? row.action}</div>
                <div className="cc-row-code">
                  {formatDateTime(row.createdAt)}
                  {row.target ? ` · ${row.target}` : ''}
                  {row.ipAddress ? ` · ${row.ipAddress}` : ''}
                </div>
              </div>
              <div className="cc-row-hint">{row.action}</div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

/* ═════════ src/design/control/ControlProvider.tsx (مدمج) ═════════ */
interface ControlContextValue {
  /** السياسة الكاملة (كل المحركات). */
  policy: UiPolicy;
  /** خط الواجهة + خط الأرقام. */
  fonts: FontSelection;
  /** هل طبقة ألوان الأقسام مفعّلة. */
  sectionTheming: boolean;
  /** آخر التغييرات (قبل/بعد). */
  changelog: ChangeLogEntry[];
  /** تعديل إعداد واحد. */
  updateSetting: (engine: EngineId, key: string, patch: Partial<SettingState>) => void;
  /** إعادة ضبط محرك. */
  resetEngine: (engine: EngineId) => void;
  /** استعادة كل الافتراضيات. */
  resetAll: () => void;
  /** تبديل خط. */
  setFont: (kind: 'ui' | 'ar' | 'en' | 'fr' | 'num', id: string) => void;
  /** تشغيل/إيقاف ألوان الأقسام. */
  toggleSectionTheming: (on: boolean) => void;
  /** إعادة قراءة السجل. */
  refreshLog: () => void;
}

const ControlContext = createContext<ControlContextValue | null>(null);

const PRESET_MIGRATION_KEY = 'bravo.control.preset-migration.v1';

/** تصحيح مرة واحدة لثيم قادم من الخادم بالقيمة الافتراضية القديمة. */
function migrateIncomingPreset(policy: UiPolicy): UiPolicy {
  try {
    if (window.localStorage.getItem(PRESET_MIGRATION_KEY)) return policy;
    window.localStorage.setItem(PRESET_MIGRATION_KEY, '1');
    if (policy.theme?.preset?.value !== 'dark_luxury') return policy;
    return { ...policy, theme: { ...policy.theme, preset: { value: DEFAULT_THEME_ID, enabled: true } } };
  } catch {
    return policy;
  }
}

export function ControlProvider({ children }: { children: React.ReactNode }) {
  const [policy, setPolicy] = useState<UiPolicy>(() => buildDefaultPolicy());
  const [fonts, setFonts] = useState<FontSelection>({ ui: 'tajawal', ar: 'tajawal', en: 'inter', fr: 'inter', num: 'inter' });
  const [sectionTheming, setSectionTheming] = useState<boolean>(true);
  const [changelog, setChangelog] = useState<ChangeLogEntry[]>([]);

  /* أول تحميل: نقرأ من المتصفح ونطبّق فورًا */
  useEffect(() => {
    /* 1) نطبّق على المستند فورًا (نظام خارجي — لا يحتاج State). */
    const loaded = readPolicy();
    const loadedFonts = readFontSelection();
    applyPolicy(loaded);
    applyFontSelection(loadedFonts);
    applySectionTheming(readSectionTheming());
    /* 2) ثم نحدّث حالة React في مهمة لاحقة لتفادي إعادة الرسم المتسلسل
       داخل الـ effect (قاعدة react-hooks/set-state-in-effect). */
    const run = () => {
      setPolicy(readPolicy());
      setFonts(readFontSelection());
      setSectionTheming(readSectionTheming());
      setChangelog(readChangeLog());
    };
    const id = window.setTimeout(run, 0);
    return () => window.clearTimeout(id);
  }, []);

  /* مزامنة الخادم: مصدر الحقيقة عند توفره، وإلا نكمل محليًا بهدوء. */
  useEffect(() => {
    initControlSync();
    /* أيقونات البرنامج العامة فقط — يقرأ الحالة من المحرك ويبثّها للـSW */
    initOfflineImages();
    let cancelled = false;
    const id = window.setTimeout(() => {
      const localBeforeFetch = window.localStorage.getItem(POLICY_KEY);
      void fetchServerPolicy().then((serverPolicy) => {
        if (cancelled) return;
        /* المستخدم عدّل أثناء جلب سياسة الخادم: تعديله الأحدث يغلب ولا
           يُدهس بنسخة الخادم الأقدم (رفعه مجدول أصلًا من CONTROL_EVENT). */
        if (window.localStorage.getItem(POLICY_KEY) !== localBeforeFetch) return;
        if (!serverPolicy) {
          /* لا نسخة على الخادم بعد: ارفع المحلية مرة (ترحيل أول) بدل ما
             تفضل على جهاز واحد لحد التعديل الجاي. */
          schedulePolicyPush(readPolicy());
          return;
        }
        /* ترحيل لمرة واحدة: سياسة قديمة على الخادم ممكن تكون بالثيم الافتراضي القديم
           (dark_luxury) — نصحّحها للافتراضي الجديد المطابق لهوية البرنامج مرة واحدة
           حتى ما تنقلبش شاشة المستخدم للداكن من غير ما يطلب. */
        const incoming = migrateIncomingPreset(serverPolicy);
        suppressPolicyPush();
        writePolicy(incoming);
        applyPolicy(incoming);
        setPolicy(incoming);
      });
    }, 1200);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, []);

  /* أي تغيير في مكان آخر من التطبيق يُعيد المزامنة */
  useEffect(() => {
    const onChange = () => {
      setPolicy(readPolicy());
      setFonts(readFontSelection());
      setSectionTheming(readSectionTheming());
      setChangelog(readChangeLog());
    };
    window.addEventListener(CONTROL_EVENT, onChange);
    return () => window.removeEventListener(CONTROL_EVENT, onChange);
  }, []);

  const updateSetting = useCallback((engine: EngineId, key: string, patch: Partial<SettingState>) => {
    setPolicy((prev) => {
      const next = setSetting(mergePolicy(prev), engine, key, patch);
      writePolicy(next);
      return next;
    });
  }, []);

  const resetEngine = useCallback((engine: EngineId) => {
    setPolicy((prev) => {
      const next = resetEnginePolicy(mergePolicy(prev), engine);
      writePolicy(next);
      return next;
    });
  }, []);

  const resetAll = useCallback(() => {
    setPolicy((prev) => {
      const next = resetAllPolicy(prev);
      writePolicy(next);
      return next;
    });
  }, []);

  const setFont = useCallback((kind: 'ui' | 'ar' | 'en' | 'fr' | 'num', id: string) => {
    setFonts((prev) => {
      const next: FontSelection = { ...prev, [kind]: id, ...(kind === 'ar' ? { ui: id } : {}) };
      writeFontSelection(next);
      return next;
    });
  }, []);

  const toggleSectionTheming = useCallback((on: boolean) => {
    writeSectionTheming(on);
    setSectionTheming(on);
  }, []);

  /* جسر شكل الأرقام: «شكل الأرقام» في التحكم المركزي يكتب في إعدادات الأرقام
     الفعلية (نفس مصدر formatNumber) — فقط عند تغييره عن الافتراضي. */
  useEffect(() => {
    if (!isOverridden(policy, 'localization', 'numeralStyle')) return;
    const style = String(policy.localization?.numeralStyle?.value ?? 'western');
    const desired = style === 'arabic_indic' ? 'ar-EG' : 'en-US';
    if (getNumberLocale() === desired) return;
    setNumberLocale(desired);
    window.dispatchEvent(new Event(DATE_FORMAT_EVENT));
  }, [policy]);

  /* جسر العملة الأساسية: اختيارها في مركز التحكم يطبّق فعليًا على عملات
     البرنامج (إعادة معايرة + عرض) — فقط عند تغييرها عن الافتراضي،
     ولو العملة موجودة في قسم العملات. */
  useEffect(() => {
    if (!isOverridden(policy, 'currency_units', 'baseCurrency')) return;
    const code = String(policy.currency_units?.baseCurrency?.value ?? '').toUpperCase();
    if (!code || code === getProgramCurrencyCode().toUpperCase()) return;
    setBaseCurrency(code);
  }, [policy]);

  const refreshLog = useCallback(() => setChangelog(readChangeLog()), []);

  const value = useMemo<ControlContextValue>(
    () => ({
      policy,
      fonts,
      sectionTheming,
      changelog,
      updateSetting,
      resetEngine,
      resetAll,
      setFont,
      toggleSectionTheming,
      refreshLog,
    }),
    [policy, fonts, sectionTheming, changelog, updateSetting, resetEngine, resetAll, setFont, toggleSectionTheming, refreshLog],
  );

  return <ControlContext.Provider value={value}>{children}</ControlContext.Provider>;
}

export function useControl(): ControlContextValue {
  const ctx = useContext(ControlContext);
  if (!ctx) throw new Error('useControl must be used inside <ControlProvider>');
  return ctx;
}

/* ═════════ src/design/control/icons.tsx (مدمج) ═════════ */
/** خريطة واحدة لكل أيقونات محرك التحكم — تُقرأ بالاسم من ملفات البيانات. */
const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard,
  Palette,
  Sparkles,
  Blend,
  Table2,
  Image: ImageIcon,
  Globe,
  Coins,
  GitBranch,
  ShieldCheck,
  Beaker,
  Calculator,
  Boxes,
  Factory,
  BadgeCheck,
  ShoppingCart,
  ReceiptText,
  ScanBarcode,
  Users,
  Scale,
  BarChart3,
  GraduationCap,
  ServerCog,
  RefreshCw,
  DownloadCloud,
  SlidersHorizontal,
  Droplets,
  FlaskConical,
};

export function SectionIcon({ name, size = 16 }: { name: string; size?: number }) {
  const Icon = ICONS[name] ?? Circle;
  return <Icon size={size} aria-hidden />;
}

/* ═════════ src/design/control/controls.tsx (مدمج) ═════════ */
/** مفتاح تبديل موحّد (يعمل بالكيبورد). */
export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  /* نفس مفتاح التبديل المركزي المستخدم في كل البرنامج (Switch) */
  return <Switch checked={checked} onChange={(next) => onChange(next)} disabled={disabled} label={undefined} />;
}

/** قائمة اختيار موحّدة. */
export function SelectField({
  value,
  options,
  onChange,
  label,
}: {
  value: string;
  options: { value: string; labelAr: string }[];
  onChange: (next: string) => void;
  label: string;
}) {
  /* نفس قائمة الاختيار المركزية (Select) في وضعها الأصلي:
     بتلبس شكل `.input` المركزي بدل ما الصفحة يكون عندها select خاص بيها. */
  return (
    <Select
      ariaLabel={label}
      value={value}
      onChange={(next) => onChange(next)}
      options={options.map((o) => ({ value: o.value, label: o.labelAr }))}
    />
  );
}

/** حقل رقمي مع شريط تمرير عند وجود حدّين. */
export function NumberField({
  value,
  min,
  max,
  unitAr,
  onChange,
  label,
}: {
  value: number;
  min?: number;
  max?: number;
  unitAr?: string;
  onChange: (next: number) => void;
  label: string;
}) {
  const clamp = (n: number) => {
    if (typeof min === 'number' && n < min) return min;
    if (typeof max === 'number' && n > max) return max;
    return n;
  };
  const hasRange = typeof min === 'number' && typeof max === 'number';
  return (
    <span className="cc-number-wrap">
      {hasRange ? (
        <input
          type="range"
          className="cc-range"
          min={min}
          max={max}
          value={Number.isFinite(value) ? value : (min as number)}
          aria-label={label}
          onChange={(e) => onChange(clamp(Number(e.target.value)))}
        />
      ) : null}
      <input
        type="number"
        className="cc-number"
        min={min}
        max={max}
        value={Number.isFinite(value) ? value : 0}
        aria-label={label}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
      />
      {unitAr ? <span className="cc-color-code">{unitAr}</span> : null}
    </span>
  );
}

/** حقل لون + كود اللون. */
export function ColorField({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (next: string) => void;
  label: string;
}) {
  return (
    <span className="cc-number-wrap">
      <input type="color" className="cc-color" value={value} aria-label={label} onChange={(e) => onChange(e.target.value)} />
      <span className="cc-color-code">{value.toUpperCase()}</span>
    </span>
  );
}

/** صف إعداد واحد: الاسم + الوصف + أداة التحكم. */
const SPEC_TYPE_LABELS_AR: Record<string, string> = { boolean: 'مفتاح تشغيل', select: 'قائمة منسدلة', number: 'رقم', color: 'لون', text: 'نص' };

export function SettingRow({
  spec,
  state,
  onChange,
}: {
  spec: SettingSpec;
  state: SettingState;
  onChange: (patch: Partial<SettingState>) => void;
}) {
  const value = state.value;
  const disabled = state.enabled === false;

  const control = (() => {
    switch (spec.type) {
      case 'boolean':
        return (
          <Toggle
            checked={value === true}
            label={spec.labelAr}
            disabled={disabled}
            onChange={(next) => onChange({ value: next })}
          />
        );
      case 'select':
        return (
          <SelectField
            label={spec.labelAr}
            value={String(value)}
            options={spec.options ?? []}
            onChange={(next) => onChange({ value: next })}
          />
        );
      case 'number':
        return (
          <NumberField
            label={spec.labelAr}
            value={Number(value)}
            min={spec.min}
            max={spec.max}
            unitAr={spec.unitAr}
            onChange={(next) => onChange({ value: next })}
          />
        );
      case 'color':
        return (
          <ColorField
            label={spec.labelAr}
            value={String(value)}
            onChange={(next) => onChange({ value: next })}
          />
        );
      default:
        return (
          <input
            type="text"
            className="cc-number"
            value={String(value)}
            aria-label={spec.labelAr}
            onChange={(e) => onChange({ value: e.target.value })}
          />
        );
    }
  })();

  return (
    <div className="cc-row">
      <div className="cc-row-label">
        <div className="cc-row-name">
          <span>{spec.labelAr}</span>
          <span className="cc-chip">{SPEC_TYPE_LABELS_AR[spec.type] ?? spec.type}</span>
        </div>
        {spec.hintAr ? <div className="cc-row-hint">{spec.hintAr}</div> : null}
        <div className="cc-row-code">
          {spec.engine}.{spec.key}
        </div>
      </div>
      {control}
    </div>
  );
}

/* ═════════ src/design/control/SectionsDirectory.tsx (مدمج) ═════════ */
/**
 * دليل الأقسام — الجزء الوحيد اللي كان مستقل في `ThemeStudio` القديم.
 * ---------------------------------------------------------------------------
 * التعديل بقى في مكانه الطبيعي: ألوان الأقسام الستة بتتعدّل من صفوف محرك
 * «الثيمات والألوان» فوق (specs.ts → deptColor*)، واللوحة الكاملة من
 * «مصدر اللون الواحد». الشاشة دي **قراءة وتنقّل بس** — مفيش حقل لون هنا،
 * فمفيش مصدر تاني للقيم.
 */
export function SectionsDirectory() {
  const router = useRouter();

  return (
    <div>
      <div className="cc-note">
        <Check size={13} aria-hidden /> ثيم واحد موحّد للبرنامج كله — التمييز اللوني بيجي من
        <span className="cc-color-code"> لون القسم </span>
        اللي بيسري على الهيدر والأزرار والبطاقات والجداول والنوافذ والقوائم المنسدلة.
      </div>

      <div className="cc-section-head">
        <h3>دليل الأقسام — 17 قسمًا</h3>
        <span className="cc-chip">اضغط أي بطاقة للانتقال إلى القسم</span>
      </div>

      <div className="cc-sections">
        {ALL_SECTION_THEMES.map((s) => (
          <button
            key={s.id}
            type="button"
            className="cc-section"
            style={{ '--sec-accent': s.accent } as React.CSSProperties}
            onClick={() => {
              if (isSectionNavigable(s.id)) router.push(s.route);
            }}
            title={isSectionNavigable(s.id) ? `الانتقال إلى ${s.nameAr}` : `${s.nameAr} — شاشة قادمة`}
            aria-disabled={!isSectionNavigable(s.id)}
          >
            <span className="cc-section-icon">
              <SectionIcon name={s.icon} size={15} />
            </span>
            <div className="cc-section-name">{s.nameAr}</div>
            <div className="cc-section-route">{s.route}</div>
            <div className="cc-section-dots">
              {/* لون واحد لكل قسم — مفيش درجات فاتحة/غامقة جانبه */}
              <span className="cc-section-dot" style={{ background: s.accent }} />
            </div>
          </button>
        ))}
      </div>

      <div className="cc-section-head">
        <h3>الأقسام الأساسية</h3>
        <span className="cc-chip">{SECTION_THEMES.length} قسمًا</span>
      </div>
      <div className="cc-card">
        <div className="cc-settings">
          {SECTION_THEMES.map((s) => (
            <div className="cc-row" key={s.id}>
              <div className="cc-row-label">
                <div className="cc-row-name">
                  <SectionIcon name={s.icon} size={14} /> {s.nameAr}
                </div>
                <div className="cc-row-code">{s.route}</div>
              </div>
              <div className="cc-section-dots" aria-hidden>
                <span className="cc-section-dot" style={{ background: s.accent }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="cc-note cc-mt">
        المصدر الوحيد لألوان الأقسام هو
        <span className="cc-color-code"> src/design/system/control/sections.ts </span>
        (مقروء من لوحة <span className="cc-color-code">--p-*</span>) — لا يكتب أي مكوّن لونه بنفسه.
      </div>
    </div>
  );
}

/* ═════════ src/design/control/DesignAppearancePanel.tsx (مدمج) ═════════ */
const BUTTON_FIELDS: { key: keyof ButtonScale; label: string; min: number; max: number }[] = [
  { key: 'sm', label: 'زر صغير (الجداول والهيدر)', min: 28, max: 48 },
  { key: 'md', label: 'زر متوسط (الافتراضي)', min: 36, max: 64 },
  { key: 'lg', label: 'زر كبير (حفظ / إضافة)', min: 44, max: 72 },
  { key: 'radius', label: 'استدارة الأزرار', min: 0, max: 28 },
];

/**
 * لوحة التصميم الكاملة — اتنقلت من `components/settings/DesignSection.tsx` في المرحلة 5.
 * ---------------------------------------------------------------------------
 * كانت الصفحة **مش مستوردة في أي مكان** (وظائفها ماكانتش متاحة للمستخدم)، ومعاها
 * 10 أقسام فرعية (أزرار/جداول/شارات/نوافذ/هوفر/توهج/قوائم/أشكال/تحكم كامل/مصدر اللون).
 * اتنقلت زي ما هي لمركز التحكم المركزي: نفس التوكنات، نفس دوال الحفظ، صفر تغيير سلوك.
 */
export function DesignAppearancePanel() {
  const { themes, activeId, active, setActive, updateActive } = useDesign();
  const [scale, setScale] = useState<ButtonScale>(DEFAULT_BUTTON_SCALE);
  const [saved, setSaved] = useState<ButtonScale>(DEFAULT_BUTTON_SCALE);
  const [shadow, setShadow] = useState<ShadowLevel>(DEFAULT_SHADOW_LEVEL);
  const [shadowSaved, setShadowSaved] = useState<ShadowLevel>(DEFAULT_SHADOW_LEVEL);
  const [density, setDensity] = useState<number>(DEFAULT_DENSITY);
  const [densitySaved, setDensitySaved] = useState<number>(DEFAULT_DENSITY);
  const [fontScale, setFontScale] = useState<number>(DEFAULT_FONT_SCALE);
  const [fontSaved, setFontSaved] = useState<number>(DEFAULT_FONT_SCALE);
  const [styleControls, setStyleControls] = useState<StyleControls>(DEFAULT_STYLE_CONTROLS);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    let alive = true;
    void loadButtonScale().then((s) => { if (alive) { setScale(s); setSaved(s); } });
    void loadShadowLevel().then((l) => { if (alive) { setShadow(l); setShadowSaved(l); } });
    void loadDensity().then((d) => { if (alive) { setDensity(d); setDensitySaved(d); } });
    void loadFontScale().then((v) => { if (alive) { setFontScale(v); setFontSaved(v); } });
    void loadStyleControls().then((c) => { if (alive) setStyleControls(c); });
    return () => { alive = false; };
  }, []);

  const radiusPct = Math.round(Number((active.effects as unknown as { radiusScale?: string }).radiusScale ?? '1') * 100);
  const motionPct = Math.round(clampStyleControls(styleControls).motionScale * 100);

  const changeFont = (value: number) => {
    const next = clampFontScale(value);
    setFontScale(next);
    applyFontScale(next);
    setMsg('');
  };

  const changeDensity = (value: number) => {
    const next = clampDensity(value);
    setDensity(next);
    applyDensity(next);
    setMsg('');
  };

  const changeRadius = (pct: number) => {
    const next = String(pct / 100);
    updateActive({ effects: { ...active.effects, radiusScale: next } as typeof active.effects });
    setMsg('');
  };

  const changeMotion = (pct: number) => {
    const next = { ...styleControls, motionScale: pct / 100 };
    setStyleControls(next);
    applyStyleControls(next);
    setMsg('');
  };

  const change = (key: keyof ButtonScale, value: number) => {
    const next = clampScale({ ...scale, [key]: value });
    setScale(next);
    applyButtonScale(next);
    setMsg('');
  };

  const changeShadow = (value: number) => {
    const next = clampShadowLevel(value);
    setShadow(next);
    applyShadowLevel(next);
    setMsg('');
  };

  const save = async () => {
    const ok = await saveButtonScale(scale);
    if (ok) setSaved(scale);
    if (await saveShadowLevel(shadow)) setShadowSaved(shadow);
    if (await saveDensity(density)) setDensitySaved(density);
    if (await saveFontScale(fontScale)) setFontSaved(fontScale);
    await saveStyleControls(styleControls);
    setMsg(ok ? 'اتحفظ' : 'اتحفظ على الجهاز ده بس (تعذّر الحفظ في القاعدة)');
  };

  const resetAll = () => {
    setScale(DEFAULT_BUTTON_SCALE); applyButtonScale(DEFAULT_BUTTON_SCALE);
    setShadow(DEFAULT_SHADOW_LEVEL); applyShadowLevel(DEFAULT_SHADOW_LEVEL);
    setDensity(DEFAULT_DENSITY); applyDensity(DEFAULT_DENSITY);
    setFontScale(DEFAULT_FONT_SCALE); applyFontScale(DEFAULT_FONT_SCALE);
    setStyleControls(DEFAULT_STYLE_CONTROLS); applyStyleControls(DEFAULT_STYLE_CONTROLS);
    updateActive({ effects: { ...active.effects, radiusScale: '1' } as typeof active.effects });
    setMsg('رجعت للافتراضي');
  };

  const advanced = [
    {
      id: 'buttons',
      title: 'الأزرار والظل',
      hint: 'مقاسات، استدارة، ومستوى الظل',
      node: (
        <div className="space-y-3">
          {BUTTON_FIELDS.map((f) => (
            <label key={f.key} className="ds-slider-row">
              <span>{f.label}</span>
              <RangeInput min={f.min} max={f.max} value={scale[f.key]} onChange={(v) => change(f.key, Number(v))} ariaLabel={f.label} />
              <span className="ds-slider-value">{scale[f.key]}</span>
            </label>
          ))}
          <label className="ds-slider-row">
            <span>مستوى الظل</span>
            <RangeInput min={1} max={5} value={shadow} onChange={(v) => changeShadow(Number(v))} ariaLabel="مستوى الظل" />
            <span className="ds-slider-value">{shadow}</span>
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" size="sm">زر صغير</Button>
            <Button variant="outline">زر متوسط</Button>
            <Button variant="primary" size="lg">زر كبير</Button>
          </div>
        </div>
      ),
    },
    { id: 'colors', title: 'ألوان الثيم التفصيلية', hint: 'اثنا عشر لونًا للثيم النشط', node: <ColorsSection /> },
    { id: 'tables', title: 'الجداول', hint: 'كثافة وحدود', node: <TableSection /> },
    { id: 'badges', title: 'الشارات', hint: 'شكل الحالة', node: <BadgeSection /> },
    { id: 'popups', title: 'النوافذ', hint: 'خلفية وشفافية', node: <PopupSection /> },
    { id: 'hover', title: 'الهوفر', hint: 'رفع وظل', node: <HoverSection /> },
    { id: 'glow', title: 'التوهج', hint: 'قوة الإضاءة', node: <GlowSection /> },
    { id: 'nav', title: 'القوائم الجانبية', hint: 'عرض ولون', node: <NavSection /> },
    { id: 'shapes', title: 'الأشكال', hint: 'استدارة المكوّنات', node: <ShapesSection /> },
    { id: 'style', title: 'خط ووزن وحدود وحركة', hint: 'التحكم الكامل', node: <StyleControlsSection /> },
    { id: 'source', title: 'مصدر اللون الواحد', hint: 'ألوان اللوحة كاملة', node: <ColorSourceSection /> },
  ];

  return (
    <div className="ds-stack" data-testid="design-section">
      <CardShell className="ds-card">
        <div className="ds-card-head">
          <span className="ds-card-icon"><Palette size={18} strokeWidth={2.3} /></span>
          <div className="ds-card-text">
            <h2 className="ds-card-title">الثيم</h2>
            <p className="ds-card-sub">شكل جاهز بيتغيّر كله مرة واحدة</p>
          </div>
        </div>
        <div className="card-body">
          <div className="ds-theme-grid">
            {themes.map((t) => (
              <ThemeCard
                key={t.id}
                name={t.name}
                note={t.id === activeId ? 'المختار' : undefined}
                background={t.colors.background}
                surface={t.colors.surface}
                primary={t.colors.primary}
                selected={t.id === activeId}
                onSelect={() => setActive(t.id)}
              />
            ))}
          </div>
        </div>
      </CardShell>

      <CardShell className="ds-card">
        <div className="ds-card-head">
          <span className="ds-card-icon"><PaintBucket size={18} strokeWidth={2.3} /></span>
          <div className="ds-card-text">
            <h2 className="ds-card-title">اللون الأساسي</h2>
            <p className="ds-card-sub">بيتغيّر معاه الأزرار والروابط والعناصر النشطة في كل الأقسام</p>
          </div>
        </div>
        <div className="card-body">
          <ColorPickerField
            value={active.colors.primary}
            onChange={(v) => updateActive({ colors: { ...active.colors, primary: v } })}
            ariaLabel="اللون الأساسي"
          />
        </div>
      </CardShell>

      <CardShell className="ds-card">
        <div className="ds-card-head">
          <span className="ds-card-icon"><SlidersHorizontal size={18} strokeWidth={2.3} /></span>
          <div className="ds-card-text">
            <h2 className="ds-card-title">الحجم والشكل</h2>
            <p className="ds-card-sub">أربع تحكمات بس</p>
          </div>
        </div>
        <div className="card-body">
          <label className="ds-slider-row">
            <span>حجم الخط</span>
            <RangeInput min={85} max={125} value={Math.round(fontScale * 100)} onChange={(v) => changeFont(Number(v) / 100)} ariaLabel="حجم الخط" />
            <span className="ds-slider-value">{Math.round(fontScale * 100)}%</span>
          </label>
          <label className="ds-slider-row">
            <span>التباعد</span>
            <RangeInput min={70} max={140} value={Math.round(density * 100)} onChange={(v) => changeDensity(Number(v) / 100)} ariaLabel="التباعد" />
            <span className="ds-slider-value">{Math.round(density * 100)}%</span>
          </label>
          <label className="ds-slider-row">
            <span>استدارة الشكل</span>
            <RangeInput min={0} max={200} step={5} value={radiusPct} onChange={(v) => changeRadius(Number(v))} ariaLabel="استدارة الشكل" />
            <span className="ds-slider-value">{radiusPct}%</span>
          </label>
          <label className="ds-slider-row">
            <span>قوة الحركة</span>
            <RangeInput min={0} max={100} step={5} value={motionPct} onChange={(v) => changeMotion(Number(v))} ariaLabel="قوة الحركة" />
            <span className="ds-slider-value">{motionPct}%</span>
          </label>
        </div>
      </CardShell>

      <details className="ds-adv">
        <summary>
          <div>
            <span>خيارات متقدمة <b className="ds-adv-count">{advanced.length} أقسام</b></span>
            <small>الأزرار والجداول والشارات والنوافذ والهوفر والتوهج والقوائم ومصدر اللون</small>
          </div>
          <span className="ds-adv-open">افتح</span>
        </summary>
        <div className="ds-adv-grid">
          {advanced.map((item) => (
            <details className="ds-adv-card" key={item.id}>
              <summary>
                <span>{item.title}</span>
                <span className="ds-adv-hint">{item.hint}</span>
              </summary>
              <div className="ds-adv-card-body">{item.node}</div>
            </details>
          ))}
        </div>
      </details>

      <div className="ds-actions">
        <Button variant="primary" onClick={save}>حفظ التغييرات</Button>
        <Button variant="outline" onClick={resetAll}>إرجاع للافتراضي</Button>
        {msg ? <span className="ds-actions-msg">{msg}</span> : null}
        <span className="ds-actions-note">التغييرات بتتطبق على طول وبتتحفظ على جهازك.</span>
      </div>
    </div>
  );
}

/* ═════════ src/design/control/FontStudio.tsx (مدمج) ═════════ */
const SAMPLE = 'ماء منزوع الأيونات (RO) · RM-WTR-01 | 72.50% | 72,500.0 جم | 2,534.15';

/** استوديو الخطوط: 6 خطوط عربية + 7 خطوط أرقام + معاينة حية. */
export function FontStudio() {
  const { fonts, setFont, policy, updateSetting } = useControl();
  const numerals = String(policy.localization?.numeralStyle?.value ?? 'western');

  /* تحميل كل الخطوط مرة واحدة عند فتح الاستوديو */
  useEffect(() => {
    const id = 'bravo-studio-fonts';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = studioFontsHref();
    document.head.appendChild(link);
  }, []);

  const ui = useMemo(() => UI_FONTS.find((f) => f.id === fonts.ui) ?? UI_FONTS[0], [fonts.ui]);
  const num = useMemo(() => NUM_FONTS.find((f) => f.id === fonts.num) ?? NUM_FONTS[0], [fonts.num]);
  const sample = numerals === 'arabic_indic' ? toArabicIndic(SAMPLE) : SAMPLE;

  return (
    <div>
<div className="cc-card cc-font-picker"><div className="cc-row"><div className="cc-row-label"><div className="cc-row-name">خط الواجهة العربية</div><div className="cc-row-hint cc-font-preview">التركيبات والمخازن 123</div></div><Select value={fonts.ar || fonts.ui} onChange={(v) => setFont('ar', v)} options={UI_FONTS.map((f) => ({ value: f.id, label: f.labelAr || f.labelEn }))} /></div></div>
<div className="cc-card cc-font-picker"><div className="cc-row"><div className="cc-row-label"><div className="cc-row-name">خط الواجهة الإنجليزية</div><div className="cc-row-hint cc-font-preview">Formulas & Inventory 123</div></div><Select value={fonts.en} onChange={(v) => setFont('en', v)} options={EN_FONTS.map((f) => ({ value: f.id, label: f.labelAr || f.labelEn }))} /></div></div>
<div className="cc-card cc-font-picker"><div className="cc-row"><div className="cc-row-label"><div className="cc-row-name">خط الواجهة الفرنسية</div><div className="cc-row-hint cc-font-preview">Formules et inventaire 123</div></div><Select value={fonts.fr} onChange={(v) => setFont('fr', v)} options={FR_FONTS.map((f) => ({ value: f.id, label: f.labelAr || f.labelEn }))} /></div></div>
<div className="cc-card cc-font-picker"><div className="cc-row"><div className="cc-row-label"><div className="cc-row-name">خط الأرقام والجداول</div><div className="cc-row-hint cc-font-preview">72,500.00 · 2,534.15</div></div><Select value={fonts.num} onChange={(v) => setFont('num', v)} options={NUM_FONTS.map((f) => ({ value: f.id, label: f.labelAr || f.labelEn }))} /></div></div>
      <div className="cc-section-head">
        <h3>شكل الأرقام</h3>
      </div>
      <div className="cc-card">
        <div className="cc-row">
          <div className="cc-row-label">
            <div className="cc-row-name">123 إنجليزي / 123 عربي</div>
            <div className="cc-row-hint">يُطبَّق على كل الأرقام في البرنامج عبر data-numerals.</div>
          </div>
          <Switch
            checked={numerals === 'arabic_indic'}
            ariaLabel="تبديل شكل الأرقام"
            onChange={(next) =>
              updateSetting('localization', 'numeralStyle', {
                value: next ? 'arabic_indic' : 'western',
              })
            }
          />
        </div>
      </div>

      <div className="cc-preview">
        <div className="cc-preview-line">
          <span>{sample.split('|')[0]}</span>
          <span className="cc-preview-nums">{numerals === 'arabic_indic' ? '72٫50%' : '72.50%'}</span>
          <span className="cc-preview-nums">{numerals === 'arabic_indic' ? '72٬500٫0 جم' : '72,500.0 جم'}</span>
          <span className="cc-preview-nums">
            {numerals === 'arabic_indic' ? '2٬534٫15' : '2,534.15'} {currencySymbol()}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ═════════ src/design/control/MotionStudio.tsx (مدمج) ═════════ */
const TOGGLES: [string, string, string][] = [
  ['hoverEffects', 'تأثيرات المرور والوقوف', 'رفع وظل عند المرور على الأزرار والكروت'],
  ['shineEffects', 'اللمعان', 'لمعة الفورم وهيدره والأزرار والكروت والشارات'],
  ['glowEffects', 'التوهج', 'توهج البطاقات والأقسام'],
  ['pressRipple', 'تأثير الضغط واللمس', 'استجابة فورية عند اللمس'],
  ['pageTransitions', 'انتقالات الصفحات', 'حركة التنقل بين الشاشات'],
  ['skeletonShimmer', 'مؤثرات التحميل', 'لمعان هياكل التحميل'],
  ['zoomPreview', 'التكبير السلس', 'تكبير الصور والمعاينات'],
];
const SLIDERS: [string, string, number, number, string][] = [
  ['durationMs', 'سرعة الحركة', 0, 600, 'ms'],
  ['shineIntensity', 'شدة اللمعان', 0, 100, '%'],
  ['hoverLift', 'شدة رفع المرور', 0, 150, '%'],
];

export function MotionStudio() {
  const { policy, updateSetting } = useControl();
  const val = (k: string, d: unknown) => policy.animation?.[k]?.value ?? d;
  return (
    <div>
      <div className="cc-section-head"><h3>الحركة والمرور واللمعان — تحكم مركزي</h3><span className="cc-chip">يطبق فوراً ويحفظ</span></div>
      <div className="cc-card">
        {TOGGLES.map(([key, label, hint]) => (
          <div className="cc-row" key={key}>
            <div className="cc-row-label"><div className="cc-row-name">{label}</div><div className="cc-row-hint">{hint}</div></div>
            <Switch checked={val(key, true) === true} ariaLabel={label}
              onChange={(next) => updateSetting('animation', key, { value: next })} />
          </div>
        ))}
        {SLIDERS.map(([key, label, min, max, unit]) => (
          <div className="cc-row" key={key}>
            <div className="cc-row-label"><div className="cc-row-name">{label}</div><span className="cc-chip">{String(val(key, key === 'durationMs' ? 220 : key === 'shineIntensity' ? 70 : 100))} {unit}</span></div>
            <RangeInput min={min} max={max} step={key === 'durationMs' ? 10 : 5} ariaLabel={label}
              value={Number(val(key, key === 'durationMs' ? 220 : key === 'shineIntensity' ? 70 : 100))}
              onChange={(v) => updateSetting('animation', key, { value: Number(v) })} />
          </div>
        ))}
      </div>
      <div className="cc-section-head"><h3>شكل العملات ووحدات القياس والشارات</h3></div>
      <div className="cc-card">
        {([['currencyDisplay', 'شكل العملة'], ['unitDisplay', 'شكل وحدة القياس']] as const).map(([key, label]) => {
          const cur = String(policy.currency_units?.[key]?.value ?? 'badge');
          return (
            <div className="cc-row" key={key}>
              <div className="cc-row-label"><div className="cc-row-name">{label}</div><div className="cc-row-hint">شارة ملونة أو نص عادي — على كل البرنامج</div></div>
              <div style={{ display: 'flex', gap: 8 }}>
                {([['badge', 'شارة'], ['plain', 'نص عادي']] as const).map(([v, l]) => (
                  <button key={v} type="button" className="cc-chip" aria-pressed={cur === v}
                    onClick={() => updateSetting('currency_units', key, { value: v })}>{l}</button>
                ))}
              </div>
            </div>
          );
        })}
        <div className="cc-row"><span className="currency-badge">ج.م</span><span className="unit-badge">كجم</span><span>معاينة الشارة / النص</span></div>
      </div>
    </div>
  );
}

/* ═════════ src/design/control/FxStudio.tsx (مدمج) ═════════ */
/**
 * BRAVO — استوديو أسعار الصرف (FX Studio).
 *
 * المرجع: مواصفة «التحكم المركزي» — 14 عملة، الربط بالدولار الأمريكي كنقطة
 * مرجعية وحيدة (USD anchored)، محوّل مباشر، وسجل لأسعار الصرف (fxHistory).
 *
 * المبدأ: كل سعر مخزَّن كـ «كم وحدة من العملة مقابل 1 USD» (quotes).
 * سعر العملة مقابل عملة البرنامج = quotes[البرنامج] ÷ quotes[العملة]،
 * وهو نفس تعريف حقل rate في جدول currencies (قيمة 1 وحدة مقابل عملة البرنامج).
 *
 * لا قيم ألوان أو مقاسات هنا: كل الشكل من .cc-fx-* في control.css.
 */

/** عملات الاستوديو الأربعة عشر — مصدر واحد لترتيبها وعرضها. */
export const FX_CODES: readonly string[] = [
  'USD',
  'EGP',
  'EUR',
  'SAR',
  'AED',
  'KWD',
  'QAR',
  'BHD',
  'OMR',
  'JOD',
  'MAD',
  'GBP',
  'TRY',
  'CHF',
];

/** مفتاح سجل أسعار الصرف في المتصفح (آخر 40 لقطة). */
const FX_HISTORY_KEY = 'bravo_fx_history_v1';
const FX_HISTORY_MAX = 40;

interface FxSnapshot {
  /** ISO timestamp */
  at: string;
  /** المرجع الثابت للمواصفة */
  base: 'USD';
  /** كم وحدة من كل عملة مقابل 1 USD */
  quotes: Record<string, number>;
}

function safeParse(raw: string | null): FxSnapshot[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((s): s is FxSnapshot => !!s && typeof s === 'object' && typeof (s as FxSnapshot).at === 'string')
      .slice(0, FX_HISTORY_MAX);
  } catch {
    return [];
  }
}

function readSnapshots(): FxSnapshot[] {
  if (typeof window === 'undefined') return [];
  try {
    return safeParse(window.localStorage.getItem(FX_HISTORY_KEY));
  } catch {
    return [];
  }
}

function writeSnapshots(list: FxSnapshot[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FX_HISTORY_KEY, JSON.stringify(list.slice(0, FX_HISTORY_MAX)));
  } catch {
    /* المتصفح ممتلئ — السجل اختياري */
  }
}

function currencyLabel(code: string): string {
  return CURRENCY_META[code]?.ar ?? code;
}

function codeOptions(): { value: string; label: string }[] {
  return FX_CODES.map((code) => ({ value: code, label: `${code} — ${currencyLabel(code)}` }));
}

/** يحوّل شفافية الشفافية/الزمن إلى مسار SVG بسيط بلا مكتبات. */
function sparkPoints(values: number[]): string {
  if (values.length < 2) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const step = 100 / (values.length - 1);
  const round = (n: number) => String(Math.round(n * 100) / 100);
  return values
    .map((v, i) => `${round(i * step)},${round(30 - ((v - min) / span) * 26)}`)
    .join(' ');
}

export function FxStudio() {
  const { policy } = useControl();
  const autoSync = policy.currency_units?.autoSyncFx?.value !== false;
  const refreshHours = Number(policy.currency_units?.fxRefreshHours?.value ?? 1) || 1;

  const [quotes, setQuotes] = useState<Record<string, number>>({});
  const [snapshots, setSnapshots] = useState<FxSnapshot[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [amount, setAmount] = useState('1');
  const [from, setFrom] = useState('USD');
  const [to, setTo] = useState(DEFAULT_CURRENCY_CODE);

  /* استعادة آخر لقطة من المتصفح — في مهمة لاحقة لتجنّب setState داخل الـ effect */
  useEffect(() => {
    const id = window.setTimeout(() => {
      const history = readSnapshots();
      setSnapshots(history);
      if (history[0]?.quotes) setQuotes(history[0].quotes);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const sync = useCallback(
    async (silent: boolean) => {
      setSyncing(true);
      if (!silent) setError(null);
      try {
        const res = await fetch('/api/rates?base=USD', { cache: 'no-store' });
        const data = (await res.json()) as { ok?: boolean; rates?: Record<string, number> };
        if (!res.ok || !data?.ok || !data.rates) throw new Error('تعذر جلب أسعار الصرف من المزوّد.');
        const next: FxSnapshot = { at: new Date().toISOString(), base: 'USD', quotes: data.rates };
        const merged = [next, ...readSnapshots()].slice(0, FX_HISTORY_MAX);
        writeSnapshots(merged);
        setSnapshots(merged);
        setQuotes(data.rates);
        setNotice(`تمت مزامنة ${Object.keys(data.rates).length} سعرًا من مرجع الدولار الأمريكي.`);
      } catch (err) {
        if (!silent) setError(err instanceof Error ? err.message : 'فشلت المزامنة.');
      } finally {
        setSyncing(false);
      }
    },
    [],
  );

  /* التحديث التلقائي حسب مفتاح autoSyncFx وفترة fxRefreshHours */
  useEffect(() => {
    if (!autoSync) return;
    const last = snapshots[0]?.at ? Date.parse(snapshots[0].at) : 0;
    if (Number.isFinite(last) && Date.now() - last < refreshHours * 3600 * 1000) return;
    const id = window.setTimeout(() => void sync(true), 1500);
    return () => window.clearTimeout(id);
  }, [autoSync, refreshHours, snapshots, sync]);

  /* عملة البرنامج الحالية لحظة الاستخدام — لا قيمة مجمّدة من أول رندر،
     وإلا تُطبَّق الأسعار على أساس قديم بعد تغيير الأساسية من شاشة أخرى */
  const [programCode, setProgramCode] = useState(() => getProgramCurrencyCode() || DEFAULT_CURRENCY_CODE);
  useEffect(() => {
    const syncCode = () => setProgramCode(getProgramCurrencyCode() || DEFAULT_CURRENCY_CODE);
    syncCode();
    window.addEventListener('bravo:currency-changed', syncCode);
    return () => window.removeEventListener('bravo:currency-changed', syncCode);
  }, []);

  const rateInProgram = useCallback(
    (code: string, baseCode: string = programCode): number | null => {
      const q = quotes[code];
      const base = quotes[baseCode];
      if (!q || !base) return null;
      const value = base / q;
      return Number.isFinite(value) && value > 0 ? value : null;
    },
    [quotes, programCode],
  );

  const converted = useMemo(() => {
    const qFrom = quotes[from];
    const qTo = quotes[to];
    const value = Number(String(amount).replace(/,/g, ''));
    if (!qFrom || !qTo || !Number.isFinite(value)) return null;
    return (value * qTo) / qFrom;
  }, [amount, from, to, quotes]);

  const applyToProgram = useCallback(async () => {
    if (Object.keys(quotes).length === 0) {
      setError('زامن الأسعار أولًا قبل التطبيق على البرنامج.');
      return;
    }
    setApplying(true);
    setError(null);
    try {
      const baseCode = getProgramCurrencyCode() || DEFAULT_CURRENCY_CODE;
      const list = refresh().map((c) => {
        if (c.code.toUpperCase() === baseCode.toUpperCase()) return { ...c, rate: '1', isDefault: true };
        const rate = rateInProgram(c.code, baseCode);
        return rate === null ? { ...c, isDefault: false } : { ...c, rate: String(rate), isDefault: false };
      });
      saveCurrencies(list);
      const synced = await syncCurrenciesToDb(list);
      window.dispatchEvent(new Event('bravo:currency-changed'));
      if (synced) {
        setNotice('تم تطبيق الأسعار على عملات البرنامج وحفظها محليًا وعلى الخادم.');
      } else {
        /* فشل المزامنة لا يُقدَّم كنجاح كامل */
        setError('طُبّقت الأسعار وحُفظت على هذا الجهاز فقط — تعذّرت مزامنتها مع الخادم، تحقق من الاتصال وتسجيل الدخول.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تطبيق الأسعار.');
    } finally {
      setApplying(false);
    }
  }, [quotes, rateInProgram]);

  const series = useMemo(() => {
    const values = snapshots
      .slice(0, 12)
      .map((s) => s.quotes?.[to])
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    return values.reverse();
  }, [snapshots, to]);

  const lastSyncLabel = snapshots[0]?.at ? formatDateTime(snapshots[0].at) : null;

  return (
    <div className="cc-grid cc-fx">
      {/* ── 1) لوحة الحالة ── */}
      <div className="cc-kpis">
        <div className="cc-kpi" data-tone="a">
          <div className="cc-kpi-label">مرجع الصرف</div>
          <div className="cc-kpi-value">USD</div>
          <div className="cc-kpi-hint">كل الأسعار مشتقّة من 1 دولار أمريكي</div>
        </div>
        <div className="cc-kpi" data-tone="b">
          <div className="cc-kpi-label">عملات الاستوديو</div>
          <div className="cc-kpi-value">{formatNumber(FX_CODES.length, 0)}</div>
          <div className="cc-kpi-hint">من أصل {formatNumber(14, 0)} عملة في المواصفة</div>
        </div>
        <div className="cc-kpi" data-tone="c">
          <div className="cc-kpi-label">فترة التحديث</div>
          <div className="cc-kpi-value">{formatNumber(refreshHours, 0)}</div>
          <div className="cc-kpi-hint">{autoSync ? 'تحديث تلقائي مفعّل (ساعات)' : 'تحديث يدوي فقط'}</div>
        </div>
        <div className="cc-kpi" data-tone="d">
          <div className="cc-kpi-label">آخر مزامنة</div>
          <div className="cc-kpi-value cc-fx-ts">{lastSyncLabel ?? '—'}</div>
          <div className="cc-kpi-hint">{snapshots.length ? `${formatNumber(snapshots.length, 0)} لقطة محفوظة` : 'لا سجل بعد'}</div>
        </div>
      </div>

      {error ? <div className="cc-note cc-fx-error">{error}</div> : null}
      {notice && !error ? <div className="cc-note">{notice}</div> : null}

      {/* ── 2) المحوّل ── */}
      <section className="cc-card">
        <h2 className="cc-card-title">
          <ArrowLeftRight size={16} aria-hidden /> محوّل العملات المباشر
        </h2>
        <p className="cc-card-sub">
          التحويل عبر مرجع الدولار: النتيجة = المبلغ × سعر العملة الهدف ÷ سعر العملة المصدر.
        </p>
        <div className="cc-fx-convert">
          <label className="cc-fx-field">
            <span className="cc-row-label">المبلغ</span>
            <input
              className="cc-number"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              aria-label="المبلغ المراد تحويله"
            />
          </label>
          <label className="cc-fx-field">
            <span className="cc-row-label">من عملة</span>
            <Select value={from} onChange={setFrom} ariaLabel="من عملة" options={codeOptions()} />
          </label>
          <button
            type="button"
            className="cc-btn cc-fx-swap"
            onClick={() => {
              setFrom(to);
              setTo(from);
            }}
            aria-label="تبديل العملتين"
          >
            <ArrowLeftRight size={15} aria-hidden />
          </button>
          <label className="cc-fx-field">
            <span className="cc-row-label">إلى عملة</span>
            <Select value={to} onChange={setTo} ariaLabel="إلى عملة" options={codeOptions()} />
          </label>
          <div className="cc-fx-result">
            <span className="cc-row-label">النتيجة</span>
            <strong className="cc-fx-amount">
              {converted === null ? '—' : formatNumber(converted, 4)} <span className="cc-fx-code">{to}</span>
            </strong>
          </div>
        </div>
      </section>

      {/* ── 3) جدول الـ 14 عملة ── */}
      <section className="cc-card">
        <h2 className="cc-card-title">
          <Coins size={16} aria-hidden /> عملات ودول الاستوديو
        </h2>
        <p className="cc-card-sub">
          سعر كل عملة مقابل الدولار، وما يقابلها بعملة البرنامج ({programCode}). الأسعار تأتي من المزامنة أو من آخر لقطة محفوظة.
        </p>
        <div className="cc-fx-grid">
          {FX_CODES.map((code) => {
            const perUsd = quotes[code];
            const inProgram = rateInProgram(code);
            const country = currencyFlagCountry(code);
            return (
              <button
                type="button"
                key={code}
                className="cc-fx-card"
                data-active={code === to ? 'true' : 'false'}
                onClick={() => setTo(code)}
                title={`عرض سجل ${currencyLabel(code)}`}
              >
                <span className="cc-fx-card-top">
                  <span className="cc-fx-code">{code}</span>
                  <span className="cc-fx-country">{country}</span>
                </span>
                <span className="cc-fx-name">{currencyLabel(code)}</span>
                <span className="cc-fx-rate">
                  <span className="cc-fx-rate-label">1 USD =</span>
                  {typeof perUsd === 'number' ? `${formatNumber(perUsd, 4)} ${code}` : '—'}
                </span>
                <span className="cc-fx-rate">
                  <span className="cc-fx-rate-label">1 {code} =</span>
                  {inProgram === null ? '—' : `${formatNumber(inProgram, 4)} ${programCode}`}
                </span>
              </button>
            );
          })}
        </div>
        <div className="cc-fx-actions">
          <button type="button" className="cc-btn" data-tone="primary" onClick={() => void sync(false)} disabled={syncing}>
            <RefreshCw size={15} aria-hidden /> {syncing ? 'جارٍ المزامنة…' : 'مزامنة من الدولار'}
          </button>
          <button type="button" className="cc-btn" onClick={() => void applyToProgram()} disabled={applying}>
            <Save size={15} aria-hidden /> {applying ? 'جارٍ التطبيق…' : 'تطبيق على عملات البرنامج'}
          </button>
        </div>
      </section>

      {/* ── 4) سجل الأسعار ── */}
      <section className="cc-card">
        <h2 className="cc-card-title">
          <TrendingUp size={16} aria-hidden /> سجل أسعار الصرف ({to})
        </h2>
        <p className="cc-card-sub">
          آخر {formatNumber(Math.min(snapshots.length, 12), 0)} لقطة — الأعلى خطًّا هو الأحدث. السجل محفوظ في المتصفح بمفتاح{' '}
          <code>{FX_HISTORY_KEY}</code>.
        </p>
        {series.length >= 2 ? (
          <svg className="cc-spark" viewBox="0 0 100 32" preserveAspectRatio="none" role="img" aria-label={`منحنى سعر ${to}`}>
            <polyline className="cc-spark-line" points={sparkPoints(series)} />
          </svg>
        ) : (
          <div className="cc-empty">محتاج لقطتين على الأقل لرسم المنحنى.</div>
        )}
        <div className="cc-log">
          {snapshots.length === 0 ? (
            <div className="cc-empty">لا يوجد سجل بعد — اضغط «مزامنة من الدولار».</div>
          ) : (
            snapshots.slice(0, 8).map((s) => (
              <div className="cc-log-row" key={s.at}>
                <div>
                  <div className="cc-row-name">{formatDateTime(s.at)}</div>
                  <div className="cc-row-code">
                    1 USD = {typeof s.quotes?.[to] === 'number' ? formatNumber(s.quotes[to], 4) : '—'} {to}
                  </div>
                </div>
                <div className="cc-row-hint">{formatNumber(Object.keys(s.quotes ?? {}).length, 0)} سعر</div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

/* ═════════ src/design/control/RoleComposer.tsx (مدمج) ═════════ */
/**
 * BRAVO — إنشاء دور جديد من التحكم المركزي.
 *
 * يستهلك `POST /api/v1/settings { action: 'create_role' }` بصلاحية users:create.
 * الصلاحيات تُختار من نفس كتالوج `src/lib/permissions.ts` (مصدر واحد للواجهة
 * والـ API)، والدور يُخزَّن في جدول `roles` ويُربط بالمستخدم عبر `users.role_key`.
 */

function slugFromName(name: string): string {
  const latin = name
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return latin.length >= 3 ? latin.slice(0, 40) : `role_${Date.now().toString(36)}`;
}

export function RoleComposer() {
  const [nameAr, setNameAr] = useState('');
  const [key, setKey] = useState('');
  const [keyTouched, setKeyTouched] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  const toggle = useCallback((permission: Permission) => {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(permission)) next.delete(permission);
      else next.add(permission);
      return next;
    });
  }, []);

  const toggleModule = useCallback((moduleKey: string) => {
    setPicked((prev) => {
      const next = new Set(prev);
      const all = PERMISSION_ACTIONS.map((a) => `${moduleKey}:${a}`);
      const hasAll = all.every((p) => next.has(p));
      for (const p of all) {
        if (hasAll) next.delete(p);
        else next.add(p);
      }
      return next;
    });
  }, []);

  const selected = useMemo(() => [...picked] as Permission[], [picked]);

  const submit = useCallback(async () => {
    setMessage(null);
    const finalKey = (keyTouched ? key : slugFromName(nameAr)).trim().toLowerCase();
    if (!nameAr.trim()) {
      setMessage({ tone: 'error', text: 'اكتب اسم الدور بالعربي.' });
      return;
    }
    if (selected.length === 0) {
      setMessage({ tone: 'error', text: 'اختر صلاحية واحدة على الأقل.' });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/v1/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create_role', key: finalKey, name: { ar: nameAr.trim() }, permissions: selected }),
      });
      const json = (await res.json()) as { success?: boolean; error?: string; key?: string; permissions?: string[] };
      if (!res.ok || !json.success) throw new Error(json.error || 'تعذر إنشاء الدور');
      setMessage({
        tone: 'ok',
        text: `تم إنشاء الدور «${nameAr.trim()}» (${json.key ?? finalKey}) بـ ${json.permissions?.length ?? selected.length} صلاحية.`,
      });
      setNameAr('');
      setKey('');
      setKeyTouched(false);
      setPicked(new Set());
    } catch (error) {
      setMessage({ tone: 'error', text: error instanceof Error ? error.message : 'تعذر إنشاء الدور' });
    } finally {
      setSaving(false);
    }
  }, [key, keyTouched, nameAr, selected]);

  return (
    <section className="cc-card">
      <h2 className="cc-card-title">
        <ShieldPlus size={16} aria-hidden /> إنشاء دور جديد (RBAC)
      </h2>
      <p className="cc-card-sub">
        الدور يُخزَّن في جدول <code>roles</code> ويُربط بالمستخدم عبر <code>users.role_key</code>؛ صلاحياته تُضاف فوق
        صلاحيات المستخدم عند كل تحقق في الـ API.
      </p>

      <div className="cc-fx-convert">
        <label className="cc-fx-field">
          <span className="cc-row-label">اسم الدور (عربي)</span>
          <input
            className="cc-number"
            value={nameAr}
            onChange={(e) => setNameAr(e.target.value)}
            placeholder="مثال: مسؤول مخازن الفرع"
            aria-label="اسم الدور بالعربي"
          />
        </label>
        <label className="cc-fx-field">
          <span className="cc-row-label">مفتاح الدور (لاتيني)</span>
          <input
            className="cc-number"
            dir="ltr"
            value={key}
            onChange={(e) => {
              setKey(e.target.value);
              setKeyTouched(true);
            }}
            placeholder={slugFromName(nameAr || 'role')}
            aria-label="مفتاح الدور"
          />
        </label>
      </div>

      <div className="cc-role-grid">
        {PERMISSION_MODULES.map((mod) => (
          <div className="cc-role-module" key={mod.key}>
            <button type="button" className="cc-role-head" onClick={() => toggleModule(mod.key)}>
              {mod.label}
            </button>
            <div className="cc-role-perms">
              {PERMISSION_ACTIONS.map((action: PermissionAction) => {
                const permission = `${mod.key}:${action}` as Permission;
                const on = picked.has(permission);
                return (
                  <button
                    type="button"
                    key={permission}
                    className="cc-role-perm"
                    data-on={on ? 'true' : 'false'}
                    aria-pressed={on}
                    onClick={() => toggle(permission)}
                    title={permission}
                  >
                    {PERMISSION_ACTION_LABELS[action]}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="cc-fx-actions">
        <span className="cc-chip">{selected.length} صلاحية مختارة</span>
        <button type="button" className="cc-btn" data-tone="primary" onClick={() => void submit()} disabled={saving}>
          <UserPlus size={15} aria-hidden /> {saving ? 'جارٍ الإنشاء…' : 'إنشاء الدور'}
        </button>
      </div>

      {message ? <div className={message.tone === 'ok' ? 'cc-note cc-fx-ok' : 'cc-note cc-fx-error'}>{message.text}</div> : null}
    </section>
  );
}

/* ═════════ src/design/control/SeatCapPanel.tsx (مدمج) ═════════ */
/**
 * BRAVO — سقف المقاعد الصلب (Hard Seat Cap).
 *
 * القيمة تُخزَّن في جدول `settings` بالمفتاح `ui.seats.cap` ويقرأها إجراء
 * `toggle_seat` في `/api/v1/settings` قبل تفعيل أي مستخدم — فلو السقف ممتلئ
 * يرجع 409 ولا يتفعّل المقعد. هذه اللوحة تعدّل السقف فقط.
 */

const SEAT_CAP_KEY = 'ui.seats.cap';
const DEFAULT_SEAT_CAP = 25;

export function SeatCapPanel() {
  const [cap, setCap] = useState<number>(DEFAULT_SEAT_CAP);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/settings?key=${encodeURIComponent(SEAT_CAP_KEY)}`, { cache: 'no-store' });
      const json = (await res.json()) as { success?: boolean; values?: Record<string, unknown> };
      const raw = Number(json?.values?.[SEAT_CAP_KEY]);
      setCap(Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_SEAT_CAP);
    } catch {
      setCap(DEFAULT_SEAT_CAP);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const save = useCallback(async () => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: SEAT_CAP_KEY, value: cap }),
      });
      const json = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok || !json.success) throw new Error(json.error || 'تعذر حفظ السقف');
      setMessage({ tone: 'ok', text: `تم حفظ سقف المقاعد: ${formatNumber(cap, 0)} مستخدمًا نشطًا كحد أقصى.` });
    } catch (error) {
      setMessage({ tone: 'error', text: error instanceof Error ? error.message : 'تعذر حفظ السقف' });
    } finally {
      setSaving(false);
    }
  }, [cap]);

  return (
    <section className="cc-card">
      <h2 className="cc-card-title">
        <Armchair size={16} aria-hidden /> سقف المقاعد الصلب (Hard Seat Cap)
      </h2>
      <p className="cc-card-sub">
        الحد الأقصى لعدد المستخدمين النشطين في المؤسسة. إجراء <code>toggle_seat</code> يرفض تفعيل أي مقعد إضافي
        بكود <strong>409</strong> عند الوصول للسقف — التخزين في <code>settings.{SEAT_CAP_KEY}</code>.
      </p>
      <div className="cc-fx-convert">
        <label className="cc-fx-field">
          <span className="cc-row-label">عدد المقاعد</span>
          <input
            className="cc-number"
            inputMode="numeric"
            value={String(cap)}
            onChange={(e) => {
              const next = Number(e.target.value.replace(/[^\d]/g, ''));
              setCap(Number.isFinite(next) && next > 0 ? next : 1);
            }}
            aria-label="سقف المقاعد"
          />
        </label>
        <button type="button" className="cc-btn" data-tone="primary" onClick={() => void save()} disabled={saving || loading}>
          <Save size={15} aria-hidden /> {saving ? 'جارٍ الحفظ…' : 'حفظ السقف'}
        </button>
      </div>
      {message ? (
        <div className={message.tone === 'ok' ? 'cc-note cc-fx-ok' : 'cc-note cc-fx-error'}>{message.text}</div>
      ) : null}
    </section>
  );
}

/* ═════════ src/design/control/ControlCenter.tsx (مدمج) ═════════ */
type TabKey = 'engines' | 'motion' | 'users' | 'backup' | 'currency' | 'audit';

const TABS: { key: TabKey; label: string; icon: React.ReactNode }[] = [
  { key: 'engines', label: 'محركات الإعدادات (10)', icon: <SlidersHorizontal size={15} aria-hidden /> },
  { key: 'motion', label: 'الحركة واللمعان والخطوط', icon: <Sparkles size={15} aria-hidden /> },
  { key: 'users', label: 'المستخدمون والمقاعد وRBAC', icon: <Users size={15} aria-hidden /> },
  { key: 'backup', label: 'النسخ الاحتياطي المشفّر', icon: <Layers size={15} aria-hidden /> },
  { key: 'currency', label: 'العملات والدول والوحدات', icon: <Wallet size={15} aria-hidden /> },
  { key: 'audit', label: 'سجل التدقيق', icon: <History size={15} aria-hidden /> },
];

/* وضع العرض على الهاتف — بطاقة داخل مركز التحكم بنفس بطاقات المحركات */
function DisplayModeSection() {
  const [mode, setMode] = useDisplayMode();
  const options: { value: DisplayMode; title: string; desc: string; icon: React.ReactNode }[] = [
    { value: 'phone', title: 'شكل الهاتف', desc: 'التصميم المعتاد للهاتف: أعمدة أساسية وتفاصيل عند الضغط على الصف', icon: <Smartphone size={26} /> },
    { value: 'desktop-phone', title: 'شكل الكمبيوتر بمقاسات الهاتف', desc: 'نفس ترتيب وشكل الكمبيوتر وكل الأعمدة، بمقاسات مريحة للهاتف', icon: <MonitorSmartphone size={26} /> },
  ];
  return (
    <section className="cc-card" style={{ marginBottom: '1rem' }}>
      <h2 className="cc-card-title">
        <Smartphone size={16} aria-hidden /> وضع العرض على الهاتف
        <span className="cc-chip">يُطبَّق فورًا على كل البرنامج ويُحفظ</span>
      </h2>
      <p className="cc-card-sub">اختر الشكل المناسب للهاتف — التبديل فوري وينعكس على كل الشاشات.</p>
      <div className="display-mode-options" role="radiogroup" aria-label="وضع العرض على الهاتف" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(280px,100%),1fr))', gap: '0.8rem' }}>
        {options.map((opt) => {
          const active = mode === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setMode(opt.value)}
              className={active ? 'display-mode-option active' : 'display-mode-option'}
              style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', width: '100%', textAlign: 'right' }}
            >
              <span className="display-mode-icon" aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none', width: '3rem', height: '3rem' }}>
                <Icon3DGlyph icon={opt.icon} />
              </span>
              <span className="display-mode-texts" style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', minWidth: 0, flex: 1 }}>
                <span className="display-mode-title">{opt.title}</span>
                <span className="display-mode-desc">{opt.desc}</span>
              </span>
              {active && (
                <span className="display-mode-check" aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                  <Check size={14} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function ControlCenter() {
  const { policy, updateSetting, resetEngine, resetAll, changelog } = useControl();
  const [tab, setTab] = useState<TabKey>('engines');
  const [engine, setEngine] = useState<EngineId>('layout');
  const [logVersion, setLogVersion] = useState(0);

  const activeCount = useMemo(
    () => DEFAULT_SETTINGS_SPECS.filter((s) => policy[s.engine]?.[s.key]?.enabled !== false).length,
    [policy],
  );

  const localLog = useMemo(() => (logVersion >= 0 ? readChangeLog() : changelog), [changelog, logVersion]);

  const engineSpec = ENGINES.find((e) => e.id === engine) ?? ENGINES[0];
  const specs = settingsOfEngine(engine);
  const preset = THEME_BY_ID[String(policy.theme?.preset?.value ?? 'light_professional')] ?? THEME_BY_ID.light_professional;

  return (
    <div className="cc-root">
      <div className="cc-shell">
        {/* ── شريط أدوات مركز التحكم ── */}
        <header className="cc-toolbar">
          <div className="cc-toolbar-title">
            <span className="cc-toolbar-icon" aria-hidden="true">
              <Sparkles size={18} />
            </span>
            <div className="cc-toolbar-text">
              <span className="cc-toolbar-name">مركز التحكم</span>
              <span className="cc-toolbar-sub">محرك التحكم المركزي — كل إعدادات البرنامج من مكان واحد</span>
            </div>
          </div>
          <div className="cc-toolbar-actions">
            <span className="cc-chip">
              الثيم: {preset.nameAr} · {preset.mode === 'dark' ? 'داكن' : 'فاتح'}
            </span>
            <span className="cc-chip">{activeCount} إعدادًا مفعّلًا الآن</span>
            {/* نفس أزرار البرنامج المركزية (Button) — نفس المقاس والظل والهوفر */}
            <Button variant="secondary" size="sm" icon={<RotateCcw size={15} aria-hidden />} onClick={() => resetEngine(engine)}>
              إعادة ضبط المحرك
            </Button>
            <Button variant="danger" size="sm" icon={<RotateCcw size={15} aria-hidden />} onClick={() => resetAll()}>
              استعادة كل الافتراضيات
            </Button>
          </div>
        </header>

        <DisplayModeSection />

        {/* ── التبويبات ── */}
        {/* نفس شريط التبويبات المركزي المستخدم في كل الصفحات */}
        <PageTabs
          tabs={TABS}
          active={tab}
          onChange={(key) => setTab(key as TabKey)}
          ariaLabel="أقسام محرك التحكم"
          dock={false}
          wrap
        />

        {/* ── 1) المحركات ── */}
        {tab === 'engines' ? (
          <div className="cc-layout">
            <aside className="cc-card">
              <h2 className="cc-card-title">
                <SlidersHorizontal size={16} aria-hidden /> المحركات
              </h2>
              <p className="cc-card-sub">اختر محركًا لعرض إعداداته وتعديلها فورًا.</p>
              <div className="cc-engines">
                {ENGINES.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    className="cc-engine"
                    aria-current={engine === e.id}
                    style={{ '--engine-color': ENGINE_ACCENT_VARS[e.id] } as React.CSSProperties}
                    onClick={() => setEngine(e.id)}
                  >
                    <span className="cc-engine-icon">
                      <SectionIcon name={e.icon} size={15} />
                    </span>
                    <span className="cc-engine-name">{e.labelAr}</span>
                    <span className="cc-engine-count">{countEngineSettings(e.id)}</span>
                  </button>
                ))}
              </div>
            </aside>

            <section className="cc-card">
              <h2 className="cc-card-title">
                <SectionIcon name={engineSpec.icon} size={16} /> {engineSpec.labelAr}
                <span className="cc-chip">{countEngineSettings(engineSpec.id)} إعدادًا</span>
              </h2>
              <p className="cc-card-sub">{engineSpec.descriptionAr}</p>

              <div className="cc-settings">
                {specs.map((spec) => (
                  <SettingRow
                    key={`${spec.engine}.${spec.key}`}
                    spec={spec}
                    state={policy[spec.engine]?.[spec.key] ?? { value: spec.defaultValue, enabled: spec.defaultEnabled }}
                    onChange={(patch) => updateSetting(spec.engine, spec.key, patch)}
                  />
                ))}
              </div>

              {engine === 'theme' ? (
                <>
                  <SectionsDirectory />
                  <FontStudio />
                  <div className="cc-section-head">
                    <h3>اللوحة الكاملة — مصدر اللون الواحد</h3>
                    <span className="cc-chip">كل لون في البرنامج من هنا</span>
                  </div>
                  <ColorSourceSection />
                  <div className="cc-section-head">
                    <h3>لوحة التصميم الكاملة</h3>
                    <span className="cc-chip">ثيم · لون أساسي · خط · تباعد · استدارة · حركة · أدوات متقدمة</span>
                  </div>
                  <DesignAppearancePanel />
                </>
              ) : null}
            </section>
          </div>
        ) : null}

        {tab === 'motion' ? (<div className="cc-grid"><MotionStudio /><FontStudio /></div>) : null}
        {/* ── 2) المستخدمون والمقاعد وRBAC ── */}
        {tab === 'users' ? (
          <div className="cc-grid">
            <div className="cc-note">
              سقف المقاعد المدفوعة وتقييد الأجهزة النشطة يُقرآن من محرك الأمان: الحد الأقصى للأجهزة لكل مستخدم ={' '}
              <strong>{String(policy.security_backup?.maxDevicesPerUser?.value ?? 2)}</strong>، ومنع مشاركة الحساب ={' '}
              <strong>{policy.security_backup?.preventAccountSharing?.value === true ? 'مفعّل' : 'متوقف'}</strong>.
            </div>
            <SeatCapPanel />
            <UsersSection />
            <RolesSection />
            <RoleComposer />
          </div>
        ) : null}

        {/* ── 3) النسخ الاحتياطي ── */}
        {tab === 'backup' ? (
          <div className="cc-grid">
            <div className="cc-note">
              تكرار النسخ التلقائي الحالي ={' '}
              <strong>{String(policy.security_backup?.autoBackupFrequency?.value ?? 'daily')}</strong> · تشفير AES-256-GCM ={' '}
              <strong>{policy.security_backup?.encryptBackupsAes256?.value === true ? 'مفعّل' : 'متوقف'}</strong>.
            </div>
            <BackupVerifyPanel />
            <BackupHistoryView />
          </div>
        ) : null}

        {/* ── 4) العملات والدول والوحدات ── */}
        {tab === 'currency' ? (
          <div className="cc-grid">
            <div className="cc-note">
              العملة الأساسية = <strong>{String(policy.currency_units?.baseCurrency?.value ?? 'EGP')}</strong> · الخانات
              العشرية = <strong>{String(policy.currency_units?.moneyDecimals?.value ?? 2)}</strong> · تحديث الأسعار كل{' '}
              <strong>{String(policy.currency_units?.fxRefreshHours?.value ?? 1)}</strong> ساعة.
            </div>
            <FxStudio />
            <CurrenciesManagerView />
            <UnitsManagerView />
          </div>
        ) : null}

        {/* ── 5) سجل التدقيق ── */}
        {tab === 'audit' ? (
          <div className="cc-grid">
            <CentralAuditPanel />
            <OfflineConflictsPanel />
            <section className="cc-card">
              <h2 className="cc-card-title">
                <History size={16} aria-hidden /> تغييرات الإعدادات (قبل / بعد)
              </h2>
              <p className="cc-card-sub">
                كل تعديل يُسجَّل فورًا بالقيمة القديمة والجديدة والمنفّذ والتوقيت، ويُعرض هنا كفروق مقروءة.
              </p>
              <div className="cc-log">
                {localLog.length === 0 ? (
                  <div className="cc-empty">لا توجد تغييرات مسجّلة بعد — عدّل أي إعداد وسيظهر هنا.</div>
                ) : (
                  localLog.slice(0, 60).map((entry) => (
                    <div className="cc-log-row" key={entry.id}>
                      <div>
                        <div className="cc-row-name">{entry.labelAr}</div>
                        <div className="cc-row-code">
                          {entry.engine}.{entry.key} · {entry.actor}
                        </div>
                      </div>
                      <div className="cc-diff" dir="ltr">
                        <span className="cc-diff-old">{formatValue(entry.oldValue)}</span>
                        <span aria-hidden>→</span>
                        <span className="cc-diff-new">{formatValue(entry.newValue)}</span>
                      </div>
                      <div className="cc-log-time">{formatDateTime(entry.at)}</div>
                      <div />
                    </div>
                  ))
                )}
              </div>
              <div className="cc-section-head">
                <h3>تحديث السجل</h3>
                <button type="button" className="cc-btn" data-tone="ghost" onClick={() => setLogVersion((v) => v + 1)}>
                  <RotateCcw size={14} aria-hidden /> إعادة القراءة
                </button>
              </div>
            </section>

            <AuditLogsView />
          </div>
        ) : null}

        <p className="cc-note cc-mt">
          تُحفظ كل القيم فورًا في المتصفح ثم تُزامَن مع الخادم — وتتطبق على كل الشاشات مباشرة.
        </p>
      </div>
    </div>
  );
}

/**
 * تعارض حدود المخزون أثناء العمل دون إنترنت
 * (`permissions_workflow.flagOfflineThresholdConflicts`).
 * يُسجَّل من شاشة المواد الخام لما تكون الشبكة فاصلة، ويُعرض هنا للمراجعة والمسح.
 */
function OfflineConflictsPanel() {
  const [rows, setRows] = React.useState<ThresholdConflict[]>([]);
  const [enabled, setEnabled] = React.useState(true);

  React.useEffect(() => {
    const load = () => {
      setRows(listOfflineThresholdConflicts());
      setEnabled(offlineConflictsEnabled());
    };
    /* القراءة من localStorage بعد الرسم — ميكروتاسك، بلا setState متزامن داخل effect */
    queueMicrotask(load);
    window.addEventListener('bravo:offline-conflicts-changed', load);
    return () => window.removeEventListener('bravo:offline-conflicts-changed', load);
  }, []);

  return (
    <section className="cc-card">
      <h2 className="cc-card-title">
        <History size={16} aria-hidden /> تعارضات حدود المخزون دون إنترنت
      </h2>
      <p className="cc-card-sub">
        {enabled
          ? 'كل صنف وصل للحد الأدنى أو أقل أثناء انقطاع الشبكة يُسجَّل هنا لمراجعته عند عودة الاتصال.'
          : 'الإعداد «تسجيل تعارض حدود العمل دون إنترنت» مغلق — لن تُسجَّل تعارضات جديدة.'}
      </p>
      <div className="cc-log">
        {rows.length === 0 ? (
          <div className="cc-empty">لا توجد تعارضات مسجّلة — لا شيء يحتاج مراجعة.</div>
        ) : (
          rows.slice(0, 60).map((row) => (
            <div className="cc-log-row" key={row.id}>
              <div>
                <div className="cc-row-name">{row.name}</div>
                <div className="cc-row-code">
                  {row.kind === 'raw' ? 'مادة خام' : 'منتج'} · الحد الأدنى {row.min}
                </div>
              </div>
              <div className="cc-diff" dir="ltr">
                <span className="cc-diff-old">{row.min}</span>
                <span aria-hidden>←</span>
                <span className="cc-diff-new">{row.stock}</span>
              </div>
              <div className="cc-log-time">{formatDateTime(row.at)}</div>
              <div />
            </div>
          ))
        )}
      </div>
      <div className="cc-section-head">
        <h3>{rows.length > 0 ? `عدد التعارضات: ${rows.length}` : 'السجل فاضي'}</h3>
        <button
          type="button"
          className="cc-btn"
          data-tone="ghost"
          onClick={() => {
            clearOfflineThresholdConflicts();
            setRows([]);
          }}
        >
          <RotateCcw size={14} aria-hidden /> مسح السجل
        </button>
      </div>
    </section>
  );
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  return String(value);
}

/* ═════════ src/design/control/usePolicyViewMode.ts (مدمج) ═════════ */
export type ViewMode = 'grid' | 'table';

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CONTROL_EVENT, onChange);
  return () => window.removeEventListener(CONTROL_EVENT, onChange);
}

/**
 * BRAVO — شكل العرض الافتراضي من التحكم المركزي (table_grid.defaultViewMode).
 *
 * • server snapshot = fallback ⇒ صفر اختلاف في الترطيب.
 * • أي تغيير في المحرك ينشر CONTROL_EVENT فيُعاد الحساب فورًا على كل الشاشات.
 * • الشاشة تقدر تتفوق على الافتراضي باختيار المستخدم المحلي (override).
 */
export function usePolicyViewMode(fallback: ViewMode = 'grid'): ViewMode {
  return useSyncExternalStore(
    subscribe,
    () => policyDefaultViewMode(fallback),
    () => fallback,
  );
}
