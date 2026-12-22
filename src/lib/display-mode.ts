'use client';

import { useEffect, useState } from 'react';
import { putSetting } from '@/lib/client-csrf';

/** وضع العرض على الهاتف — مصدر واحد لكل البرنامج.
 *  phone: شكل الهاتف المعتاد. desktop-phone: نفس شكل وترتيب الكمبيوتر بمقاسات هاتف مريحة. */
export type DisplayMode = 'phone' | 'desktop-phone';

export const DISPLAY_MODE_KEY = 'design.display_mode.v1';
const STORAGE_KEY = 'bravo.displayMode.v1';
const EVENT = 'bravo:display-mode';
export const DEFAULT_DISPLAY_MODE: DisplayMode = 'desktop-phone';

export function isDisplayMode(v: unknown): v is DisplayMode {
  return v === 'phone' || v === 'desktop-phone';
}

export function loadDisplayMode(): DisplayMode {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    if (isDisplayMode(v)) return v;
  } catch { /* تجاهل */ }
  return DEFAULT_DISPLAY_MODE;
}

/** هل اختار المستخدم وضعًا صراحة على هذا الجهاز؟ اختياره المحلي يسبق قاعدة البيانات دائمًا. */
export function hasLocalDisplayMode(): boolean {
  try {
    return isDisplayMode(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return false;
  }
}

export function applyDisplayMode(mode: DisplayMode) {
  document.documentElement.dataset.bravoDisplayMode = mode;
}

export function setDisplayMode(mode: DisplayMode, sync = true) {
  applyDisplayMode(mode);
  try { window.localStorage.setItem(STORAGE_KEY, mode); } catch { /* تجاهل */ }
  window.dispatchEvent(new CustomEvent<DisplayMode>(EVENT, { detail: mode }));
  if (sync) void putSetting(DISPLAY_MODE_KEY, mode).catch(() => null);
}

/** يطبّق المحفوظ فورًا. قاعدة البيانات تزرع الوضع فقط لو لم يختر المستخدم وضعًا على هذا الجهاز؛
 *  اختيار «شكل الهاتف» الصريح لا تتجاوزه قيمة قاعدة البيانات أبدًا. */
export function useApplyDisplayMode() {
  useEffect(() => {
    applyDisplayMode(loadDisplayMode());
    if (hasLocalDisplayMode()) {
      const onStorageOnly = (e: StorageEvent) => {
        if (e.key === STORAGE_KEY && isDisplayMode(e.newValue)) applyDisplayMode(e.newValue);
      };
      window.addEventListener('storage', onStorageOnly);
      return () => window.removeEventListener('storage', onStorageOnly);
    }
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`/api/settings?key=${encodeURIComponent(DISPLAY_MODE_KEY)}`, { cache: 'no-store' });
        const json = await res.json().catch(() => null) as { success?: boolean; values?: Record<string, unknown> } | null;
        const v = json?.values?.[DISPLAY_MODE_KEY];
        // لو اختار المستخدم أثناء الجلب، اختياره يكسب.
        if (alive && !hasLocalDisplayMode() && res.ok && json?.success && isDisplayMode(v)) setDisplayMode(v, false);
      } catch { /* المحلي يكفي */ }
    })();
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && isDisplayMode(e.newValue)) applyDisplayMode(e.newValue);
    };
    window.addEventListener('storage', onStorage);
    return () => { alive = false; window.removeEventListener('storage', onStorage); };
  }, []);
}

export function useDisplayMode(): [DisplayMode, (m: DisplayMode) => void] {
  const [mode, setMode] = useState<DisplayMode>(DEFAULT_DISPLAY_MODE);
  useEffect(() => {
    setMode(loadDisplayMode());
    const on = (e: Event) => setMode((e as CustomEvent<DisplayMode>).detail);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  return [mode, (m) => { setMode(m); setDisplayMode(m); }];
}
