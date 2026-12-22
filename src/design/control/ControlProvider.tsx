'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  CONTROL_EVENT,
  isOverridden,
  applyFontSelection,
  applyPolicy,
  applySectionTheming,
  mergePolicy,
  readChangeLog,
  readFontSelection,
  readPolicy,
  POLICY_KEY,
  readSectionTheming,
  resetAllPolicy,
  resetEnginePolicy,
  setSetting,
  writeFontSelection,
  writePolicy,
  writeSectionTheming,
  type ChangeLogEntry,
  type FontSelection,
} from '@/design/system/control/policy';
import { buildDefaultPolicy } from '@/design/system/control/policy';
import type { EngineId, SettingState, UiPolicy } from '@/design/system/control/types';
import { DEFAULT_THEME_ID } from '@/design/system/control/themes';
import { getNumberLocale, setNumberLocale } from '@/lib/number-format';
import { DATE_FORMAT_EVENT } from '@/lib/display-format';
import { getProgramCurrencyCode, setBaseCurrency } from '@/lib/currencies';
import { fetchServerPolicy, initControlSync, schedulePolicyPush, suppressPolicyPush } from '@/lib/control-sync';
import { initOfflineImages } from '@/lib/offline-images';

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
