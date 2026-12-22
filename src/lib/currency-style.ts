import { useSyncExternalStore } from 'react';
import { pushLocalSetting } from '@/lib/settings-sync';
import { CONTROL_EVENT, readPolicy, setSetting, writePolicy } from '@/design/system/control/policy';

/**
 * شكل رمز العملة في كل البرنامج: text = رمز صغير بجانب الرقم، badge = شارة ملونة.
 *
 * المصدر المركزي الوحيد هو سياسة التحكم (`currency_units.currencyDisplay`:
 * badge/plain) — نفس ما يقرأه CSS عبر `data-currency-display` وما تعدّله
 * شاشتا مركز التحكم. هذا الملف مجرد واجهة بنفس الاسم القديم فوق السياسة،
 * حتى لا يوجد إعدادان متنافسان أحدهما محفوظ ولا يُطبَّق.
 * المفتاح المحلي القديم يُكتب مرآةً فقط لمزامنة display.currency_style.
 */
export type CurrencyStyle = 'text' | 'badge';
export const CURRENCY_STYLE_KEY = 'bravo_currency_style_v1'; /* ↔ display.currency_style في settings-sync */
const EVENT = 'bravo:format-changed';

export function getCurrencyStyle(): CurrencyStyle {
  if (typeof window === 'undefined') return 'badge';
  const cell = readPolicy().currency_units?.currencyDisplay;
  if (!cell || cell.enabled === false) return 'badge';
  return cell.value === 'plain' ? 'text' : 'badge';
}

export function setCurrencyStyle(style: CurrencyStyle): void {
  if (typeof window === 'undefined') return;
  /* كتابة السياسة تُطبّق data-currency-display فورًا وتُزامَن مع الخادم
     عبر CONTROL_EVENT (control-sync) — نفس مسار مركز التحكم بالحرف. */
  writePolicy(setSetting(readPolicy(), 'currency_units', 'currencyDisplay', {
    value: style === 'text' ? 'plain' : 'badge',
    enabled: true,
  }));
  try { window.localStorage.setItem(CURRENCY_STYLE_KEY, style); } catch { /* ignore */ }
  pushLocalSetting(CURRENCY_STYLE_KEY);
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener(CONTROL_EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener(CONTROL_EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

export function useCurrencyStyle(): CurrencyStyle {
  return useSyncExternalStore(subscribe, getCurrencyStyle, () => 'badge');
}
