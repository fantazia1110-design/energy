export const NOTIFICATION_PREFS_KEY = 'notifications.prefs';

export interface NotificationPrefs {
  sound: boolean;
  lowStock: boolean;
  overdueDebts: boolean;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = { sound: true, lowStock: true, overdueDebts: true };

export function normalizeNotificationPrefs(raw: unknown): NotificationPrefs {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const pick = (k: keyof NotificationPrefs) => (typeof r[k] === 'boolean' ? (r[k] as boolean) : DEFAULT_NOTIFICATION_PREFS[k]);
  return { sound: pick('sound'), lowStock: pick('lowStock'), overdueDebts: pick('overdueDebts') };
}
