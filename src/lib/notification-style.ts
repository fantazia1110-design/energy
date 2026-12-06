import { useSyncExternalStore } from 'react';
import { pushLocalSetting } from '@/lib/settings-sync';

/** لون الإشعارات: semantic = خطأ أحمر وتحذير كهرماني (نجاح/معلومة بلون القسم)، section = كلها بلون القسم */
export type NotificationColorMode = 'semantic' | 'section';
export const NOTIFICATION_COLOR_KEY = 'bravo_notification_color_v1'; /* ↔ display.notification_color */
const EVENT = 'bravo:format-changed';

export function getNotificationColorMode(): NotificationColorMode {
  if (typeof window === 'undefined') return 'semantic';
  try { return window.localStorage.getItem(NOTIFICATION_COLOR_KEY) === 'section' ? 'section' : 'semantic'; } catch { return 'semantic'; }
}

export function setNotificationColorMode(mode: NotificationColorMode): void {
  try { window.localStorage.setItem(NOTIFICATION_COLOR_KEY, mode); } catch { /* ignore */ }
  pushLocalSetting(NOTIFICATION_COLOR_KEY);
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener('storage', cb); };
}

export function useNotificationColorMode(): NotificationColorMode {
  return useSyncExternalStore(subscribe, getNotificationColorMode, () => 'semantic');
}
