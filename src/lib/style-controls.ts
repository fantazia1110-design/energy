import { useEffect } from 'react';
import { putSetting } from '@/lib/client-csrf';

/**
 * ضوابط الشكل الإضافية (خط/وزن/حدود/أيقونات/حركة) — مصدر واحد يكتب سمات على <html>
 * وتقرأها src/design/style-controls.css. الافتراضي = بدون أي سمة = الشكل الحالي بالحرف.
 */
export interface StyleControls {
  fontFamily: 'default' | 'system' | 'tahoma';
  fontWeight: 'default' | 'light' | 'bold';
  borderWidth: number; /* 0 = الافتراضي (بدون تدخّل)، وإلا px */
  iconScale: number; /* 1 = الافتراضي */
  motionScale: number; /* 1 = الافتراضي، 0 = بدون حركة */
  errorColor: string; /* '' = الافتراضي (الأحمر الحالي) */
  disabledOpacity: number; /* 0 = الافتراضي (بدون تدخّل) */
}
export const DEFAULT_STYLE_CONTROLS: StyleControls = {
  fontFamily: 'default', fontWeight: 'default', borderWidth: 0, iconScale: 1, motionScale: 1, errorColor: '', disabledOpacity: 0,
};
export const STYLE_CONTROLS_KEY = 'design.style_controls.v1';
const LS_KEY = 'bravo_style_controls_v1';
const FAMILIES: Record<string, string> = {
  system: "'Segoe UI', system-ui, -apple-system, sans-serif",
  tahoma: "Tahoma, 'Segoe UI', sans-serif",
};

export function clampStyleControls(v: unknown): StyleControls {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<StyleControls>;
  const d = DEFAULT_STYLE_CONTROLS;
  const num = (x: unknown, lo: number, hi: number, def: number) => {
    const n = Number(x); return x == null || x === '' || !Number.isFinite(n) ? def : Math.min(hi, Math.max(lo, Math.round(n * 100) / 100));
  };
  return {
    fontFamily: o.fontFamily === 'system' || o.fontFamily === 'tahoma' ? o.fontFamily : d.fontFamily,
    fontWeight: o.fontWeight === 'light' || o.fontWeight === 'bold' ? o.fontWeight : d.fontWeight,
    borderWidth: num(o.borderWidth, 0, 3, d.borderWidth),
    iconScale: num(o.iconScale, 0.7, 1.4, d.iconScale),
    motionScale: num(o.motionScale, 0, 2, d.motionScale),
    errorColor: typeof o.errorColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(o.errorColor) ? o.errorColor : '',
    disabledOpacity: num(o.disabledOpacity, 0, 0.9, d.disabledOpacity),
  };
}

let motionBase: Record<string, number> | null = null;
function applyMotion(scale: number) {
  const root = document.documentElement;
  if (!motionBase) {
    motionBase = {};
    const cs = getComputedStyle(root);
    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList;
      try { rules = sheet.cssRules; } catch { continue; }
      for (const r of Array.from(rules)) {
        const st = (r as CSSStyleRule).style;
        if (!st) continue;
        for (const name of Array.from(st)) {
          if (name.startsWith('--ds-t-') && !(name in motionBase)) {
            const val = cs.getPropertyValue(name).trim();
            const m = /^([\d.]+)s$/.exec(val);
            if (m) motionBase[name] = Number(m[1]);
          }
        }
      }
    }
  }
  for (const [name, base] of Object.entries(motionBase)) {
    if (scale === 1) root.style.removeProperty(name);
    else root.style.setProperty(name, `${Math.round(base * scale * 1000) / 1000}s`);
  }
}

export function applyStyleControls(input: StyleControls): void {
  if (typeof document === 'undefined') return;
  const c = clampStyleControls(input);
  const root = document.documentElement;
  const set = (attr: string, on: boolean, val = '') => { if (on) root.setAttribute(attr, val || '1'); else root.removeAttribute(attr); };
  if (c.fontFamily === 'default') root.style.removeProperty('--font-ar'); else root.style.setProperty('--font-ar', FAMILIES[c.fontFamily]);
  set('data-fw', c.fontWeight !== 'default', c.fontWeight);
  if (c.borderWidth) { root.style.setProperty('--ctl-bw', `${c.borderWidth}px`); set('data-bw', true); } else { root.style.removeProperty('--ctl-bw'); set('data-bw', false); }
  if (c.iconScale !== 1) { root.style.setProperty('--ctl-icon', String(c.iconScale)); set('data-icon', true); } else { root.style.removeProperty('--ctl-icon'); set('data-icon', false); }
  if (c.errorColor) { root.style.setProperty('--ds-color-red-600', c.errorColor); root.style.setProperty('--error', c.errorColor); }
  else { root.style.removeProperty('--ds-color-red-600'); root.style.removeProperty('--error'); }
  if (c.disabledOpacity) { root.style.setProperty('--ctl-dis', String(c.disabledOpacity)); set('data-dis', true); } else { root.style.removeProperty('--ctl-dis'); set('data-dis', false); }
  applyMotion(c.motionScale);
}

export function loadLocalStyleControls(): StyleControls {
  try { return clampStyleControls(JSON.parse(window.localStorage.getItem(LS_KEY) || 'null')); } catch { return DEFAULT_STYLE_CONTROLS; }
}
export async function loadStyleControls(): Promise<StyleControls> {
  const local = loadLocalStyleControls();
  try {
    const res = await fetch(`/api/settings?key=${STYLE_CONTROLS_KEY}`, { cache: 'no-store' });
    if (!res.ok) return local;
    const json = (await res.json()) as { values?: Record<string, unknown> };
    let v = json.values?.[STYLE_CONTROLS_KEY];
    if (typeof v === 'string') { try { v = JSON.parse(v); } catch { /* ignore */ } }
    return v == null ? local : clampStyleControls(v);
  } catch { return local; }
}
export async function saveStyleControls(v: StyleControls): Promise<boolean> {
  const c = clampStyleControls(v);
  try { window.localStorage.setItem(LS_KEY, JSON.stringify(c)); } catch { /* ignore */ }
  const res = await putSetting(STYLE_CONTROLS_KEY, c).catch(() => null);
  return !!res?.ok;
}
export function useApplyStyleControls(): void {
  useEffect(() => {
    applyStyleControls(loadLocalStyleControls());
    let alive = true;
    void loadStyleControls().then((v) => { if (alive) applyStyleControls(v); });
    return () => { alive = false; };
  }, []);
}
