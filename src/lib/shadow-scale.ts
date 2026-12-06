import { useEffect } from 'react';
import { putSetting } from '@/lib/client-csrf';

/**
 * سلّم الظلال المركزي (5 مستويات) — مصدره src/design/cards.css.
 * المستوى 3 هو المعتمد للبطاقات حاليًا (نفس قيمة --card-shadow الحالية بالحرف).
 * التطبيق: متغير --card-shadow على :root — فيسري على كل البطاقات في البرنامج.
 */
export const SHADOW_LEVELS = [1, 2, 3, 4, 5] as const;
export type ShadowLevel = (typeof SHADOW_LEVELS)[number];
export const DEFAULT_SHADOW_LEVEL: ShadowLevel = 3;
export const SHADOW_LEVEL_KEY = 'design.shadow_level.v1';
const LS_KEY = 'bravo_shadow_level_v1';

export function clampShadowLevel(v: unknown): ShadowLevel {
  /* null/'' يجب أن تعطي الافتراضي 3 — Number(null) = 0 وإلا سقط على 1 */
  if (v === null || v === undefined || v === '') return DEFAULT_SHADOW_LEVEL;
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return DEFAULT_SHADOW_LEVEL;
  const c = Math.min(5, Math.max(1, n));
  return c as ShadowLevel;
}

/** يكتب الظل على :root — cards.css يقرأه فتتغير كل البطاقات */
export function applyShadowLevel(level: ShadowLevel): void {
  if (typeof document === 'undefined') return;
  const v = `var(--shadow-${level})`;
  document.documentElement.style.setProperty('--card-shadow', v);
  /* النوافذ المنبثقة تقرأ --ds-card-shadow — نفس المستوى حتى تتوحّد كل الأسطح المرتفعة */
  document.documentElement.style.setProperty('--ds-card-shadow', v);
  document.documentElement.style.setProperty('--shadow-level', String(level));
}

export function loadLocalShadowLevel(): ShadowLevel {
  try { return clampShadowLevel(window.localStorage.getItem(LS_KEY)); } catch { return DEFAULT_SHADOW_LEVEL; }
}

export async function loadShadowLevel(): Promise<ShadowLevel> {
  const local = loadLocalShadowLevel();
  try {
    const res = await fetch(`/api/settings?key=${SHADOW_LEVEL_KEY}`, { cache: 'no-store' });
    if (!res.ok) return local;
    const json = (await res.json()) as { values?: Record<string, unknown> };
    let v = json.values?.[SHADOW_LEVEL_KEY];
    if (typeof v === 'string') { try { v = JSON.parse(v); } catch { /* ignore */ } }
    return v == null ? local : clampShadowLevel(v);
  } catch {
    return local;
  }
}

export async function saveShadowLevel(level: ShadowLevel): Promise<boolean> {
  try { window.localStorage.setItem(LS_KEY, String(level)); } catch { /* ignore */ }
  const res = await putSetting(SHADOW_LEVEL_KEY, level).catch(() => null);
  return !!res?.ok;
}

/** يطبّق المستوى المحفوظ ثم مستوى الخادم عند الإقلاع — على كل الصفحات */
export function useApplyShadowLevel(): void {
  useEffect(() => {
    applyShadowLevel(loadLocalShadowLevel());
    let alive = true;
    void loadShadowLevel().then((l) => { if (alive) applyShadowLevel(l); });
    return () => { alive = false; };
  }, []);
}
