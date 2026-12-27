'use client';
import React from 'react';
/* ═══ providers المركزي — ملفات مدموجة في providers.tsx (بانر باسم كل ملف أصلي). ═══ */

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useApplyButtonScale } from '@/lib/core';
import { applyColorSource, loadColorSource } from '@/lib/core';
import { lastRatesRefreshAt, refresh as refreshCurrencies, refreshCurrencyRatesFromServer } from '@/lib/core';
import { useApplyDensity } from '@/lib/core';
import { BUILTIN_THEMES, DEFAULT_THEME, STORAGE_KEY as THEME_STORAGE_KEY, type ThemeTokens, applyThemeTokens, archiveForeignThemes, loadThemesFromServer, loadThemesFromStorage, persistThemes, syncThemeToServer } from '@/lib/core';
import { DATE_FORMAT_EVENT } from '@/lib/core';
import { useApplyDisplayMode } from '@/lib/core';
import { useApplyFontScale } from '@/lib/core';
import { DEFAULT_MATERIAL_NAME_DISPLAY, type MaterialNameDisplayConfig, type MaterialNameField, getMaterialNameDisplay, initMaterialNameDisplay, setMaterialNameDisplay as persistMaterialNameDisplay } from '@/lib/core';
import { initUnits } from '@/lib/core';
import { DEFAULT_NUMBER_FORMAT, type NumberFormatConfig, type NumberLocale, getNumberFormat, getNumberLocale, initNumberFormat, setNumberFormat as persistNumberFormat, setNumberLocale as persistNumberLocale } from '@/lib/core';
import { hydrateSettingsFromServer } from '@/lib/core';
import { useApplyShadowLevel } from '@/lib/core';
import { useApplyStyleControls } from '@/lib/core';
import { type LayeredVisualProps, OVERRIDES_STORAGE_KEY, type OverrideStore, type VisualKind, applyOverridesToDOM, buildOverridesCss, emptyOverrideStore, loadOverridesFromServer, loadOverridesFromStorage, persistOverrides, syncOverridesToServer } from '@/lib/core';

/* ═════════ src/components/providers/ClientVersionSync.tsx (مدمج) ═════════ */
/**
 * يتأكد إن التاب شايل نفس كود السيرفر بعد كل بناء.
 * المشكلة: التنقل جوه Next.js بيحصل بـ client-side navigation، فالتاب اللي اتفتح
 * قبل البناء يفضل شايل JS قديم في الذاكرة مهما ضغط «عرض» أو رجّع صفحة.
 * الحل: مقارنة BUILD_ID كل 30 ثانية وإعادة تحميل تلقائية لما يتغيّر.
 */
const STORAGE_KEY = 'bravo-app-version';
const CHECK_INTERVAL = 30_000;

export function ClientVersionSync() {
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setInterval> | undefined;

    const check = async () => {
      try {
        const res = await fetch('/api/app-version', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const json = (await res.json()) as { version?: string };
        const version = json.version;
        if (!version || !active) return;

        const previous = sessionStorage.getItem(STORAGE_KEY);
        if (previous === null) {
          sessionStorage.setItem(STORAGE_KEY, version);
          return;
        }
        if (previous !== version) {
          /* لو فيه نافذة مفتوحة، نسيب التحديث للمرة الجاية عشان ما نقطعش شغل المستخدم. */
          if (!document.querySelector('[role="dialog"]')) {
            sessionStorage.setItem(STORAGE_KEY, version);
            window.location.reload();
          }
        }
      } catch {
        /* الشبكة غير متاحة — المحاولة الجاية هتعوض. */
      }
    };

    void check();
    timer = setInterval(() => { void check(); }, CHECK_INTERVAL);
    return () => {
      active = false;
      if (timer) clearInterval(timer);
    };
  }, []);

  return null;
}

/* ═════════ src/components/providers/DesignProvider.tsx (مدمج) ═════════ */
interface DesignContextValue {
  themes: ThemeTokens[];
  activeId: string;
  active: ThemeTokens;
  setActive: (id: string) => void;
  updateActive: (patch: Partial<ThemeTokens>) => void;
  addTheme: (name: string) => void;
  copyTheme: (id: string) => void;
  renameTheme: (id: string, name: string) => void;
  resetActive: () => void;
  exportJson: () => string;
  importJson: (txt: string) => boolean;
  usingServerCopy: boolean;
  /* --- Visual Control: Overrides --- */
  overrides: OverrideStore;
  draft: OverrideStore;
  setGlobalOverride: (kind: VisualKind, layered: LayeredVisualProps) => void;
  setSectionOverride: (section: string, kind: VisualKind, layered: LayeredVisualProps) => void;
  setComponentOverride: (componentId: string, layered: LayeredVisualProps) => void;
  setInstanceOverride: (instanceId: string, layered: LayeredVisualProps) => void;
  applyLayeredBundle: (scope: 'global' | 'section', section: string, bundle: Partial<Record<VisualKind, LayeredVisualProps>>, label?: string) => void;
  clearOverride: (scope: 'global' | 'section' | 'component' | 'instance', section: string, kind: VisualKind, target?: string) => void;
  applyDraft: () => void;
  discardDraft: () => void;
  resetAllOverrides: () => void;
  hasDraftChanges: boolean;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  historyLog: string[];
}

const DesignContext = createContext<DesignContextValue>({
  themes: BUILTIN_THEMES, activeId: DEFAULT_THEME.id, active: DEFAULT_THEME,
  setActive: () => {}, updateActive: () => {}, addTheme: () => {}, copyTheme: () => {},
  renameTheme: () => {}, resetActive: () => {}, exportJson: () => '{}', importJson: () => false,
  usingServerCopy: false,
  overrides: emptyOverrideStore(), draft: emptyOverrideStore(),
  setGlobalOverride: () => {}, setSectionOverride: () => {}, setComponentOverride: () => {},
  setInstanceOverride: () => {}, applyLayeredBundle: () => {}, clearOverride: () => {}, applyDraft: () => {},
  discardDraft: () => {}, resetAllOverrides: () => {}, hasDraftChanges: false,
  undo: () => {}, redo: () => {}, canUndo: false, canRedo: false, historyLog: [],
});

function cloneStore(s: OverrideStore): OverrideStore {
  return JSON.parse(JSON.stringify(s)) as OverrideStore;
}

export function DesignProvider({ children }: { children: React.ReactNode }) {
  /* يطبّق سلّم الأزرار المحفوظ (design.button_scale.v1) عند الإقلاع في كل الصفحات */
  useApplyButtonScale();
  useApplyShadowLevel();
  useApplyDensity();
  useApplyFontScale();
  useApplyStyleControls();
  useApplyDisplayMode();
  const [themes, setThemes] = useState<ThemeTokens[]>(() => loadThemesFromStorage().themes);
  const [activeId, setActiveId] = useState<string>(() => loadThemesFromStorage().activeId);
  const [usingServerCopy, setUsingServerCopy] = useState(false);
  const [overrides, setOverrides] = useState<OverrideStore>(() => loadOverridesFromStorage());
  const [draft, setDraft] = useState<OverrideStore>(() => loadOverridesFromStorage());
  // سجل التعديلات (تراجع/إعادة) — محلي للجلسة فقط
  const [past, setPast] = useState<Array<{ label: string; store: OverrideStore }>>([]);
  const [future, setFuture] = useState<Array<{ label: string; store: OverrideStore }>>([]);
  const [historyLog, setHistoryLog] = useState<string[]>([]);

  useEffect(() => {
    const local = loadThemesFromStorage();
    archiveForeignThemes(local.themes);
    applyThemeTokens(local.themes.find((t) => t.id === local.activeId) ?? DEFAULT_THEME);
    applyOverridesToDOM(buildOverridesCss(loadOverridesFromStorage()));
    applyColorSource(loadColorSource());
    // مراقبة تغيّر أمر النظام لتطبيق data-reduce فورًا دون تحميل الصفحة
    const currentActive = () => {
      const cur = loadThemesFromStorage();
      return cur.themes.find((t) => t.id === cur.activeId) ?? DEFAULT_THEME;
    };
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mqHandler = () => applyThemeTokens(currentActive());
    if (mq.addEventListener) mq.addEventListener('change', mqHandler);
    else mq.addListener(mqHandler);
    (async () => {
      const themeBeforeFetch = window.localStorage.getItem(THEME_STORAGE_KEY);
      const overridesBeforeFetch = window.localStorage.getItem(OVERRIDES_STORAGE_KEY);
      const server = await loadThemesFromServer();
      /* تعديل محلي أثناء الجلب يغلب نسخة الخادم الأقدم ولا يُدهس بها */
      if (server && window.localStorage.getItem(THEME_STORAGE_KEY) === themeBeforeFetch) {
        archiveForeignThemes(server.themes);
        setThemes(server.themes); setActiveId(server.activeId);
        applyThemeTokens(server.themes.find((t) => t.id === server.activeId) ?? DEFAULT_THEME);
        setUsingServerCopy(true);
      }
      const serverOverrides = await loadOverridesFromServer();
      if (serverOverrides && window.localStorage.getItem(OVERRIDES_STORAGE_KEY) === overridesBeforeFetch) {
        setOverrides(serverOverrides);
        setDraft(serverOverrides);
        applyOverridesToDOM(buildOverridesCss(serverOverrides));
      }
    })();
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', mqHandler);
      else mq.removeListener(mqHandler);
    };
  }, []);

  const active = themes.find((t) => t.id === activeId) ?? DEFAULT_THEME;

  const commit = useCallback((nextThemes: ThemeTokens[], nextActive: string) => {
    setThemes(nextThemes); setActiveId(nextActive);
    persistThemes(nextThemes, nextActive);
    applyThemeTokens(nextThemes.find((t) => t.id === nextActive) ?? DEFAULT_THEME);
    void syncThemeToServer(nextThemes, nextActive);
  }, []);

  const commitOverrides = useCallback((next: OverrideStore, persist = true, label = 'تعديل إعدادات') => {
    setPast((prev) => {
      const trimmed = [...prev.slice(-60), { label, store: cloneStore(draft) }];
      return trimmed;
    });
    setFuture([]);
    setHistoryLog((log) => [`${new Date().toLocaleTimeString('ar')} — ${label}`, ...log].slice(0, 30));
    setDraft(cloneStore(next));
    applyOverridesToDOM(buildOverridesCss(next));
    if (persist) {
      setOverrides(cloneStore(next));
      persistOverrides(next);
      void syncOverridesToServer(next);
    }
  }, [draft]);

  const undo = useCallback(() => {
    setPast((prev) => {
      if (!prev.length) return prev;
      const delta = prev[prev.length - 1];
      const rest = prev.slice(0, -1);
      setFuture((f) => [{ label: delta.label, store: cloneStore(draft) }, ...f].slice(0, 60));
      setDraft(cloneStore(delta.store));
      applyOverridesToDOM(buildOverridesCss(delta.store));
      setOverrides(cloneStore(delta.store));
      persistOverrides(delta.store);
      void syncOverridesToServer(delta.store);
      return rest;
    });
  }, [draft]);

  const redo = useCallback(() => {
    setFuture((prev) => {
      if (!prev.length) return prev;
      const delta = prev[0];
      const rest = prev.slice(1);
      setPast((p) => [...p.slice(-60), { label: delta.label, store: cloneStore(draft) }]);
      setDraft(cloneStore(delta.store));
      applyOverridesToDOM(buildOverridesCss(delta.store));
      setOverrides(cloneStore(delta.store));
      persistOverrides(delta.store);
      void syncOverridesToServer(delta.store);
      return rest;
    });
  }, [draft]);

  const setActive = useCallback((id: string) => { commit(themes, id); }, [commit, themes]);
  const updateActive = useCallback((patch: Partial<ThemeTokens>) => {
    const nextThemes = themes.map((t) => (t.id === activeId ? { ...t, ...patch } : t));
    commit(nextThemes, activeId);
  }, [commit, themes, activeId]);
  const addTheme = useCallback((name: string) => {
    const id = `custom-${Date.now()}`;
    const next: ThemeTokens = { id, name: name || 'تصميم مخصص', colors: { ...active.colors }, modules: active.modules, effects: { ...active.effects } };
    commit([...themes, next], id);
  }, [commit, themes, active]);
  const copyTheme = useCallback((id: string) => {
    const src = themes.find((t) => t.id === id); if (!src) return;
    const nid = `custom-${Date.now()}`;
    commit([...themes, { ...src, id: nid, name: `${src.name} — نسخة` }], nid);
  }, [commit, themes]);
  const renameTheme = useCallback((id: string, name: string) => {
    commit(themes.map((t) => (t.id === id ? { ...t, name } : t)), activeId);
  }, [commit, themes, activeId]);
  const resetActive = useCallback(() => {
    const defaults = BUILTIN_THEMES.find((t) => t.id === DEFAULT_THEME.id) ?? DEFAULT_THEME;
    commit(themes.map((t) => (t.id === activeId ? defaults : t)), activeId);
  }, [commit, themes, activeId]);
  const exportJson = useCallback(() => JSON.stringify({ themes, activeId, overrides }, null, 2), [themes, activeId, overrides]);
  const importJson = useCallback((txt: string) => {
    try {
      const parsed = JSON.parse(txt) as { themes: ThemeTokens[]; activeId: string; overrides?: OverrideStore };
      if (parsed.themes?.length) commit(parsed.themes, parsed.activeId);
      if (parsed.overrides) commitOverrides({ ...emptyOverrideStore(), ...parsed.overrides });
      return true;
    } catch { return false; }
  }, [commit, commitOverrides]);

  /* --- Overrides (تعديل مباشر = حفظ + مسودة متطابقة) --- */
  const setGlobalOverride = useCallback((kind: VisualKind, layered: LayeredVisualProps) => {
    const next = cloneStore(draft); next.global[kind] = layered; commitOverrides(next);
  }, [draft, commitOverrides]);
  const setSectionOverride = useCallback((section: string, kind: VisualKind, layered: LayeredVisualProps) => {
    const next = cloneStore(draft);
    next.section[section] = { ...(next.section[section] ?? {}), [kind]: layered };
    commitOverrides(next);
  }, [draft, commitOverrides]);
  const setComponentOverride = useCallback((componentId: string, layered: LayeredVisualProps) => {
    const next = cloneStore(draft); next.component[componentId] = layered; commitOverrides(next);
  }, [draft, commitOverrides]);
  const setInstanceOverride = useCallback((instanceId: string, layered: LayeredVisualProps) => {
    const next = cloneStore(draft); next.instance[instanceId] = layered; commitOverrides(next);
  }, [draft, commitOverrides]);
  const applyLayeredBundle = useCallback((scope: 'global' | 'section', section: string, bundle: Partial<Record<VisualKind, LayeredVisualProps>>, label = 'تطبيق مجموعة') => {
    const next = cloneStore(draft);
    if (scope === 'global') {
      for (const [k, v] of Object.entries(bundle)) if (v) next.global[k as VisualKind] = v;
    } else {
      for (const [k, v] of Object.entries(bundle)) {
        if (!v) continue;
        next.section[section] = { ...(next.section[section] ?? {}), [k]: v };
      }
    }
    commitOverrides(next, true, label);
  }, [draft, commitOverrides]);
  const clearOverride = useCallback((scope: 'global' | 'section' | 'component' | 'instance', section: string, kind: VisualKind, target?: string) => {
    const next = cloneStore(draft);
    if (scope === 'global') delete next.global[kind];
    else if (scope === 'section' && next.section[section]) {
      delete next.section[section][kind];
      if (!Object.keys(next.section[section]).length) delete next.section[section];
    }
    else if (scope === 'component' && target) delete next.component[target];
    else if (scope === 'instance' && target) delete next.instance[target];
    commitOverrides(next);
  }, [draft, commitOverrides]);
  const applyDraft = useCallback(() => {
    commitOverrides(cloneStore(draft), true);
  }, [draft, commitOverrides]);
  const discardDraft = useCallback(() => {
    setDraft(cloneStore(overrides));
    applyOverridesToDOM(buildOverridesCss(overrides));
  }, [overrides]);
  const resetAllOverrides = useCallback(() => {
    commitOverrides(emptyOverrideStore());
  }, [commitOverrides]);

  const hasDraftChanges = JSON.stringify(draft) !== JSON.stringify(overrides);

  return (
    <DesignContext.Provider value={{
      themes, activeId, active, setActive, updateActive, addTheme, copyTheme, renameTheme, resetActive, exportJson, importJson, usingServerCopy,
      overrides, draft, setGlobalOverride, setSectionOverride, setComponentOverride, setInstanceOverride,
      clearOverride, applyDraft, discardDraft, resetAllOverrides, hasDraftChanges,
      applyLayeredBundle,
      undo, redo, canUndo: past.length > 0, canRedo: future.length > 0, historyLog,
    }}>
      {children}
    </DesignContext.Provider>
  );
}

export function useDesign() { return useContext(DesignContext); }

/* ═════════ src/components/providers/SettingsProvider.tsx (مدمج) ═════════ */
interface SettingsContextValue {
  numberLocale: NumberLocale;
  setNumberLocale: (locale: NumberLocale) => void;
  numberFormatConfig: NumberFormatConfig;
  updateNumberFormat: (partial: Partial<NumberFormatConfig>) => void;
  /** الحقول التي تظهر في عمود اسم المادة الخام */
  materialNameFields: MaterialNameField[];
  setMaterialNameFields: (fields: MaterialNameField[]) => void;
  toggleMaterialNameField: (field: MaterialNameField, enabled: boolean) => void;
  /** إعادة البناء الكاملة بالقيمة (تُستخدم في إعادة التركيب) */
  materialNameDisplayConfig: MaterialNameDisplayConfig;
}

const SettingsContext = createContext<SettingsContextValue>({
  numberLocale: 'en-US',
  setNumberLocale: () => {},
  numberFormatConfig: DEFAULT_NUMBER_FORMAT,
  updateNumberFormat: () => {},
  materialNameFields: DEFAULT_MATERIAL_NAME_DISPLAY.fields,
  setMaterialNameFields: () => {},
  toggleMaterialNameField: () => {},
  materialNameDisplayConfig: DEFAULT_MATERIAL_NAME_DISPLAY,
});

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [numberLocale, setNumberLocaleState] = useState<NumberLocale>('en-US');
  const [numberFormatConfig, setNumberFormatConfigState] = useState<NumberFormatConfig>(DEFAULT_NUMBER_FORMAT);
  const [materialNameDisplayConfig, setMaterialNameDisplayState] = useState<MaterialNameDisplayConfig>(
    DEFAULT_MATERIAL_NAME_DISPLAY
  );
  const [version, setVersion] = useState(0);

  useEffect(() => {
    initNumberFormat();
    initMaterialNameDisplay();
    // مصدر الحقيقة = قاعدة البيانات: لو الخادم فيه قيم تحل محل قيم الجهاز ثم نعيد قراءة الوحدات ونعيد الرسم
    void hydrateSettingsFromServer().then((changed) => {
      if (changed.length === 0) return;
      initNumberFormat();
      initMaterialNameDisplay();
      initUnits();
      refreshCurrencies();
      window.dispatchEvent(new Event('bravo:currency-changed'));
      setNumberFormatConfigState(getNumberFormat());
      setNumberLocaleState(getNumberLocale());
      setMaterialNameDisplayState({ fields: [...getMaterialNameDisplay().fields] });
      setVersion((v) => v + 1);
    });
    const cfg = getNumberFormat();
    const loc = getNumberLocale();
    const names = getMaterialNameDisplay();
    Promise.resolve().then(() => {
      setNumberFormatConfigState(cfg);
      setNumberLocaleState(loc);
      setMaterialNameDisplayState({ fields: [...names.fields] });
      //Values are SSR-rendered with the default settings (the server has no localStorage),
      // so if the saved settings differ from the default, the tree is rebuilt once
      // to ensure every number/money/unit on every page is shown with the saved settings.
      const differs =
        cfg.digits !== DEFAULT_NUMBER_FORMAT.digits ||
        cfg.decimals !== DEFAULT_NUMBER_FORMAT.decimals ||
        cfg.decimalSeparator !== DEFAULT_NUMBER_FORMAT.decimalSeparator ||
        cfg.thousandsSeparator !== DEFAULT_NUMBER_FORMAT.thousandsSeparator;
      const namesDiffer =
        names.fields.length !== DEFAULT_MATERIAL_NAME_DISPLAY.fields.length ||
        names.fields.some((f, i) => f !== DEFAULT_MATERIAL_NAME_DISPLAY.fields[i]);
      if (differs || namesDiffer) {
        const t = window.setTimeout(() => setVersion((v) => v + 1), 0);
        return () => window.clearTimeout(t);
      }
    });
  }, []);

  useEffect(() => {
    const onFormat = () => setVersion((v) => v + 1);
    window.addEventListener(DATE_FORMAT_EVENT, onFormat);
    return () => window.removeEventListener(DATE_FORMAT_EVENT, onFormat);
  }, []);

  /* تحديث أسعار العملات تلقائيًا في الخلفية حتى وشاشة العملات مقفولة:
     عند فتح التطبيق إذا مرّ أكثر من ساعة على آخر تحديث، ثم فحص كل 15 دقيقة */
  useEffect(() => {
    const STALE_MS = 60 * 60 * 1000;
    const tick = () => {
      if (Date.now() - lastRatesRefreshAt() >= STALE_MS) void refreshCurrencyRatesFromServer();
    };
    const first = window.setTimeout(tick, 4000);
    const iv = window.setInterval(tick, 15 * 60 * 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(iv);
    };
  }, []);

  const applyChange = () => {
    setNumberLocaleState(getNumberLocale());
    setVersion((v) => v + 1);
  };

  const setNumberLocale = (locale: NumberLocale) => {
    persistNumberLocale(locale);
    applyChange();
  };

  const updateNumberFormat = (partial: Partial<NumberFormatConfig>) => {
    const next = persistNumberFormat(partial);
    setNumberFormatConfigState(next);
    applyChange();
  };

  const setMaterialNameFields = (fields: MaterialNameField[]) => {
    const next = persistMaterialNameDisplay({ fields });
    setMaterialNameDisplayState({ fields: [...next.fields] });
    applyChange();
  };

  const toggleMaterialNameField = (field: MaterialNameField, enabled: boolean) => {
    const current = getMaterialNameDisplay().fields;
    setMaterialNameFields(enabled ? [...current, field] : current.filter((f) => f !== field));
  };

  return (
    <SettingsContext.Provider
      value={{
        numberLocale,
        setNumberLocale,
        numberFormatConfig,
        updateNumberFormat,
        materialNameFields: materialNameDisplayConfig.fields,
        setMaterialNameFields,
        toggleMaterialNameField,
        materialNameDisplayConfig,
      }}
    >
      <span key={version}  className="setp-auto-1">
        {children}
      </span>
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  return useContext(SettingsContext);
}
