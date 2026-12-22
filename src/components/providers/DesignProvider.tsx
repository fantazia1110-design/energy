'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  applyThemeTokens, BUILTIN_THEMES, DEFAULT_THEME,
  loadThemesFromStorage, loadThemesFromServer, persistThemes, syncThemeToServer,
  archiveForeignThemes, STORAGE_KEY as THEME_STORAGE_KEY, type ThemeTokens,
} from '@/lib/design-tokens';
import { applyColorSource, loadColorSource } from '@/lib/color-source';
import { useApplyButtonScale } from '@/lib/button-scale';
import { useApplyShadowLevel } from '@/lib/shadow-scale';
import { useApplyDensity } from '@/lib/density';
import { useApplyFontScale } from '@/lib/font-scale';
import { useApplyStyleControls } from '@/lib/style-controls';
import { useApplyDisplayMode } from '@/lib/display-mode';
import {
  applyOverridesToDOM, buildOverridesCss, emptyOverrideStore,
  loadOverridesFromStorage, loadOverridesFromServer, persistOverrides, syncOverridesToServer, OVERRIDES_STORAGE_KEY,
  type LayeredVisualProps, type OverrideStore, type VisualKind,
} from '@/lib/visual-control';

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
