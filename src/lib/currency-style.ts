import { useSyncExternalStore } from 'react';
import { pushLocalSetting } from '@/lib/settings-sync';

/** شكل رمز العملة في كل البرنامج: text = رمز صغير بجانب الرقم (قرار المالك)، badge = شارة ملونة */
export type CurrencyStyle = 'text' | 'badge';
export const CURRENCY_STYLE_KEY = 'bravo_currency_style_v1'; /* ↔ display.currency_style في settings-sync */
const EVENT = 'bravo:format-changed';

export function getCurrencyStyle(): CurrencyStyle {
  if (typeof window === 'undefined') return 'text';
  try { return window.localStorage.getItem(CURRENCY_STYLE_KEY) === 'badge' ? 'badge' : 'text'; } catch { return 'text'; }
}

export function setCurrencyStyle(style: CurrencyStyle): void {
  try { window.localStorage.setItem(CURRENCY_STYLE_KEY, style); } catch { /* ignore */ }
  pushLocalSetting(CURRENCY_STYLE_KEY);
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener('storage', cb); };
}

export function useCurrencyStyle(): CurrencyStyle {
  return useSyncExternalStore(subscribe, getCurrencyStyle, () => 'text');
}
