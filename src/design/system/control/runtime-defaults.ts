/**
 * BRAVO — القيم الافتراضية لإعدادات المحرك التي تُقرأ وقت التشغيل (خادم/بروكسي/سكربتات).
 *
 * مصدرها الوحيد هو `specs.ts` — نفس القيم الافتراضية حرفيًا (54 إعدادًا).
 * الملف عديم التبعيات عمدًا حتى يستورده `src/proxy.ts` (بدون قاعدة بيانات)
 * ومسار `/api/v1/control/runtime` معًا.
 */

export const DEFAULT_POLICY_VALUES = {
  /** security_backup.apiRateLimitPerMin */
  apiRateLimitPerMin: 240,
  /** security_backup.autoBackupFrequency */
  autoBackupFrequency: 'daily' as 'hourly' | 'daily' | 'weekly',
  /** security_backup.encryptBackupsAes256 */
  encryptBackupsAes256: true,
  /** media.syncImagesOffline */
  syncImagesOffline: true,
} as const;

/** الفاصل الزمني بين اللقطات الكاملة (مللي ثانية) مقابل تكرار النسخ في المحرك. */
export const BACKUP_FREQUENCY_MS: Record<'hourly' | 'daily' | 'weekly', number> = {
  hourly: 60 * 60 * 1000,
  daily: 24 * 60 * 60 * 1000,
  weekly: 7 * 24 * 60 * 60 * 1000,
};
