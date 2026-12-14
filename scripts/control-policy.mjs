/**
 * ============================================================================
 * BRAVO Control Policy Reader (scripts) — قراءة «التحكم المركزي» من قاعدة البيانات
 * ----------------------------------------------------------------------------
 * سكربتات النسخ الاحتياطي تعمل خارج تطبيق Next، فما تقدرش تستورد ملفات TS.
 * هنا نقرأ نفس المفتاح `settings['ui.policy']` مباشرة عبر `pg` (موجود أصلًا في
 * المشروع)، وأي فشل (بلا DATABASE_URL / بلا قاعدة بيانات) ⇒ القيمة الافتراضية
 * المطابقة للمواصفة، بدون أي تعطيل للسكربت.
 *
 * القيم الافتراضية هنا مطابقة حرفيًا لـ`src/design/system/control/runtime-defaults.ts`
 * (اختبار البوابات يتحقق من التطابق).
 * ============================================================================
 */
import { existsSync } from 'node:fs';

export const CONTROL_DEFAULTS = {
  apiRateLimitPerMin: 240,
  autoBackupFrequency: 'daily',
  encryptBackupsAes256: true,
  syncImagesOffline: true,
};

/** الفاصل الزمني بين اللقطات مقابل تكرار النسخ في المحرك. */
export const BACKUP_FREQUENCY_MS = {
  hourly: 60 * 60 * 1000,
  daily: 24 * 60 * 60 * 1000,
  weekly: 7 * 24 * 60 * 60 * 1000,
};

let cached; // undefined = لم تُقرأ بعد، null = غير متاحة

/** يقرأ سياسة الواجهة من قاعدة البيانات مرة واحدة لكل تشغيل. */
export async function readControlPolicy() {
  if (cached !== undefined) return cached;
  const connectionString = String(process.env.DATABASE_URL || '').trim();
  if (!connectionString) {
    cached = null;
    return cached;
  }
  try {
    const { default: pg } = await import('pg');
    const client = new pg.Client({ connectionString });
    await client.connect();
    try {
      const res = await client.query("select value from settings where key = 'ui.policy' limit 1");
      const value = res.rows?.[0]?.value;
      cached = value && typeof value === 'object' ? value : null;
    } finally {
      await client.end();
    }
  } catch (error) {
    if (process.env.BRAVO_BACKUP_VERBOSE === '1') {
      console.warn('[control-policy] تعذر قراءة السياسة من قاعدة البيانات:', error?.message || error);
    }
    cached = null;
  }
  return cached;
}

function rawCell(policy, engine, key) {
  const cell = policy?.[engine]?.[key];
  if (cell?.enabled === false) return undefined;
  return cell?.value;
}

export async function controlNumber(engine, key, fallback, { min, max } = {}) {
  const policy = await readControlPolicy();
  const value = Number(rawCell(policy, engine, key));
  if (!Number.isFinite(value) || value <= 0) return fallback;
  if (typeof min === 'number' && value < min) return min;
  if (typeof max === 'number' && value > max) return max;
  return value;
}

export async function controlBool(engine, key, fallback) {
  const policy = await readControlPolicy();
  const value = rawCell(policy, engine, key);
  return typeof value === 'boolean' ? value : fallback;
}

export async function controlChoice(engine, key, allowed, fallback) {
  const policy = await readControlPolicy();
  const value = rawCell(policy, engine, key);
  return allowed.includes(value) ? value : fallback;
}

/** تكرار النسخ التلقائي بالمللي ثانية — من المحرك مع تجاوز صريح من البيئة. */
export async function backupIntervalMs({ envMs, envFrequency, fallbackMs } = {}) {
  if (Number.isFinite(envMs) && envMs > 0) return { ms: envMs, frequency: null, source: 'env:ms' };
  const frequency =
    (envFrequency && BACKUP_FREQUENCY_MS[envFrequency] && envFrequency) ||
    (await controlChoice('security_backup', 'autoBackupFrequency', Object.keys(BACKUP_FREQUENCY_MS), CONTROL_DEFAULTS.autoBackupFrequency));
  const ms = BACKUP_FREQUENCY_MS[frequency] || fallbackMs;
  return { ms, frequency, source: envFrequency ? 'env:frequency' : 'policy' };
}

/** هل التشفير مفعّل؟ تجاوز البيئة أولًا ثم المحرك ثم الافتراضي. */
export async function backupEncryptionEnabled() {
  const env = String(process.env.BRAVO_BACKUP_ENCRYPT || '').trim();
  if (env === '1' || env.toLowerCase() === 'true') return { enabled: true, source: 'env' };
  if (env === '0' || env.toLowerCase() === 'false') return { enabled: false, source: 'env' };
  const policy = await readControlPolicy();
  if (policy) {
    const value = await controlBool('security_backup', 'encryptBackupsAes256', CONTROL_DEFAULTS.encryptBackupsAes256);
    return { enabled: value, source: 'policy' };
  }
  /* بلا قاعدة بيانات ⇒ افتراضي المواصفة (مفعّل) — البLOBات القديمة غير المشفّرة تُقرأ عادي. */
  return { enabled: CONTROL_DEFAULTS.encryptBackupsAes256, source: 'default' };
}

/** مسار مفتاح التشفير: BRAVO_BACKUP_KEY_FILE أو BRAVO_BACKUP_KEY أو ملف داخل جذر النسخ. */
export function encryptionKeyFile() {
  const explicit = String(process.env.BRAVO_BACKUP_KEY_FILE || '').trim();
  if (explicit) return explicit;
  const root = String(process.env.BRAVO_BACKUP_ROOT || '').trim();
  if (root && existsSync(root)) return `${root.replace(/[\\/]+$/, '')}/config/backup.key`;
  return '';
}
