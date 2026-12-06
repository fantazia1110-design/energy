import { useEffect } from 'react';
import { putSetting } from '@/lib/client-csrf';

/**
 * مقياس الخط المركزي — مضاعف واحد يمر عليه مقياس الخطوط كله
 * (--fs-r* في src/design/foundations.css). 1 = الوضع الحالي بالحرف.
 */
export const DEFAULT_FONT_SCALE = 1;
export const FONT_SCALE_KEY = 'design.font_scale.v1';
const LS_KEY = 'bravo_font_scale_v1';
const MIN = 0.85, MAX = 1.25;

export function clampFontScale(v: unknown): number {
  if (v === null || v === undefined || v === '') return DEFAULT_FONT_SCALE;
  const n = Number(v);
  if (!Number.isFinite(n)) return DEFAULT_FONT_SCALE;
  return Math.round(Math.min(MAX, Math.max(MIN, n)) * 100) / 100;
}

export function applyFontScale(v: number): void {
  if (typeof document === 'undefined') return;
  document.documentElement.style.setProperty('--font-scale', String(clampFontScale(v)));
}

export function loadLocalFontScale(): number {
  try { return clampFontScale(window.localStorage.getItem(LS_KEY)); } catch { return DEFAULT_FONT_SCALE; }
}

export async function loadFontScale(): Promise<number> {
  const local = loadLocalFontScale();
  try {
    const res = await fetch(`/api/settings?key=${FONT_SCALE_KEY}`, { cache: 'no-store' });
    if (!res.ok) return local;
    const json = (await res.json()) as { values?: Record<string, unknown> };
    let v = json.values?.[FONT_SCALE_KEY];
    if (typeof v === 'string') { try { v = JSON.parse(v); } catch { /* ignore */ } }
    return v == null ? local : clampFontScale(v);
  } catch {
    return local;
  }
}

export async function saveFontScale(v: number): Promise<boolean> {
  try { window.localStorage.setItem(LS_KEY, String(v)); } catch { /* ignore */ }
  const res = await putSetting(FONT_SCALE_KEY, clampFontScale(v)).catch(() => null);
  return !!res?.ok;
}

export function useApplyFontScale(): void {
  useEffect(() => {
    applyFontScale(loadLocalFontScale());
    let alive = true;
    void loadFontScale().then((v) => { if (alive) applyFontScale(v); });
    return () => { alive = false; };
  }, []);
}
