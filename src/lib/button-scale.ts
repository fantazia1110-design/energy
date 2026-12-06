import { putSetting } from '@/lib/client-csrf';

/** سلّم الأزرار: القيم الافتراضية = نفس قيم src/design/button-scale.css */
export interface ButtonScale { sm: number; md: number; lg: number; radius: number }
export const DEFAULT_BUTTON_SCALE: ButtonScale = { sm: 36, md: 48, lg: 56, radius: 10 };
export const BUTTON_SCALE_KEY = 'design.button_scale.v1';
const LS_KEY = 'bravo_button_scale_v1';
const LIMITS = { sm: [28, 48], md: [36, 64], lg: [44, 72], radius: [0, 28] } as const;

export function clampScale(v: Partial<ButtonScale> | null | undefined): ButtonScale {
  const out = { ...DEFAULT_BUTTON_SCALE };
  for (const k of ['sm', 'md', 'lg', 'radius'] as const) {
    const n = Number(v?.[k]);
    if (Number.isFinite(n)) out[k] = Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], Math.round(n)));
  }
  return out;
}

/** يكتب المتغيرات على :root — button-scale.css يقرأها فتتغير كل الأزرار */
export function applyButtonScale(s: ButtonScale): void {
  if (typeof document === 'undefined') return;
  const st = document.documentElement.style;
  st.setProperty('--btn-h-sm', `${s.sm}px`);
  st.setProperty('--btn-h-md', `${s.md}px`);
  st.setProperty('--btn-h-lg', `${s.lg}px`);
  st.setProperty('--btn-radius', `${s.radius}px`);
}

export function loadLocalButtonScale(): ButtonScale {
  try { return clampScale(JSON.parse(window.localStorage.getItem(LS_KEY) || 'null')); } catch { return DEFAULT_BUTTON_SCALE; }
}

export async function loadButtonScale(): Promise<ButtonScale> {
  const local = loadLocalButtonScale();
  try {
    const res = await fetch(`/api/settings?key=${BUTTON_SCALE_KEY}`, { cache: 'no-store' });
    if (!res.ok) return local;
    const json = (await res.json()) as { values?: Record<string, unknown> };
    let v = json.values?.[BUTTON_SCALE_KEY];
    if (typeof v === 'string') { try { v = JSON.parse(v); } catch { /* ignore */ } }
    return v && typeof v === 'object' ? clampScale(v as Partial<ButtonScale>) : local;
  } catch { return local; }
}

export async function saveButtonScale(s: ButtonScale): Promise<boolean> {
  try { window.localStorage.setItem(LS_KEY, JSON.stringify(s)); } catch { /* ignore */ }
  const res = await putSetting(BUTTON_SCALE_KEY, s).catch(() => null);
  return !!res?.ok;
}

/** hook يُركَّب مرة واحدة في الـProvider ليُطبَّق السلّم المحفوظ عند فتح البرنامج */
import { useEffect } from 'react';
export function useApplyButtonScale(): void {
  useEffect(() => {
    applyButtonScale(loadLocalButtonScale());
    let alive = true;
    void loadButtonScale().then((s) => { if (alive) applyButtonScale(s); });
    return () => { alive = false; };
  }, []);
}
