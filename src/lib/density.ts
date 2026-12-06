import { useEffect } from 'react';
import { putSetting } from '@/lib/client-csrf';

/**
 * كثافة المسافات المركزية — مضاعف واحد يمر عليه مقياس الفراغات كله
 * (--gap-r* في src/design/foundations.css).
 * 1 = الوضع الحالي بالحرف، أقل = أضيق، أكثر = أوسع.
 */
export const DENSITY_PRESETS = [
  { value: 0.85, label: 'مضغوط' },
  { value: 1, label: 'افتراضي' },
  { value: 1.15, label: 'موسّع' },
] as const;
export const DEFAULT_DENSITY = 1;
export const DENSITY_KEY = 'design.density.v1';
const LS_KEY = 'bravo_density_v1';
const MIN = 0.7, MAX = 1.4;

export function clampDensity(v: unknown): number {
  if (v === null || v === undefined || v === '') return DEFAULT_DENSITY;
  const n = Number(v);
  if (!Number.isFinite(n)) return DEFAULT_DENSITY;
  return Math.round(Math.min(MAX, Math.max(MIN, n)) * 100) / 100;
}

export function applyDensity(d: number): void {
  if (typeof document === 'undefined') return;
  document.documentElement.style.setProperty('--density', String(clampDensity(d)));
}

export function loadLocalDensity(): number {
  try { return clampDensity(window.localStorage.getItem(LS_KEY)); } catch { return DEFAULT_DENSITY; }
}

export async function loadDensity(): Promise<number> {
  const local = loadLocalDensity();
  try {
    const res = await fetch(`/api/settings?key=${DENSITY_KEY}`, { cache: 'no-store' });
    if (!res.ok) return local;
    const json = (await res.json()) as { values?: Record<string, unknown> };
    let v = json.values?.[DENSITY_KEY];
    if (typeof v === 'string') { try { v = JSON.parse(v); } catch { /* ignore */ } }
    return v == null ? local : clampDensity(v);
  } catch {
    return local;
  }
}

export async function saveDensity(d: number): Promise<boolean> {
  try { window.localStorage.setItem(LS_KEY, String(d)); } catch { /* ignore */ }
  const res = await putSetting(DENSITY_KEY, clampDensity(d)).catch(() => null);
  return !!res?.ok;
}

/** يُطبَّق مرة واحدة في الـProvider — على كل الصفحات */
export function useApplyDensity(): void {
  useEffect(() => {
    applyDensity(loadLocalDensity());
    let alive = true;
    void loadDensity().then((d) => { if (alive) applyDensity(d); });
    return () => { alive = false; };
  }, []);
}
