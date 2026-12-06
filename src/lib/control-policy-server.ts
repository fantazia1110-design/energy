import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { settings } from '@/db/schema';

/**
 * BRAVO — قراءة سياسة التحكم المركزي من الخادم (settings['ui.policy']).
 *
 * تُستخدم في المسارات اللي لازم تحترم إعدادات المحرك عند التنفيذ على الخادم
 * (مدة الجلسة، سقف الأجهزة …). أي فشل قراءة ⇒ القيمة الافتراضية بهدوء.
 */

const POLICY_SETTING_KEY = 'ui.policy';

type PolicyShape = Record<string, Record<string, { value?: unknown; enabled?: boolean }> | undefined>;

export async function readServerPolicy(): Promise<PolicyShape | null> {
  try {
    const [row] = await db
      .select({ value: settings.value })
      .from(settings)
      .where(eq(settings.key, POLICY_SETTING_KEY))
      .limit(1);
    const value = row?.value;
    return value && typeof value === 'object' ? (value as PolicyShape) : null;
  } catch {
    return null;
  }
}

/** قراءة رقم من السياسة على الخادم مع fallback. */
export async function policyNumberOnServer(engine: string, key: string, fallback: number): Promise<number> {
  const policy = await readServerPolicy();
  const cell = policy?.[engine]?.[key];
  if (cell?.enabled === false) return fallback;
  const value = Number(cell?.value);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

/** قراءة قيمة منطقية من السياسة على الخادم مع fallback. */
export async function policyBoolOnServer(engine: string, key: string, fallback: boolean): Promise<boolean> {
  const policy = await readServerPolicy();
  const cell = policy?.[engine]?.[key];
  if (cell?.enabled === false) return fallback;
  return typeof cell?.value === 'boolean' ? cell.value : fallback;
}

/** مدة الجلسة بالساعات من محرك الأمان — الافتراضي 8 ساعات (مطابق للسلوك الحالي). */
export async function sessionTtlHoursOnServer(): Promise<number> {
  return policyNumberOnServer('security_backup', 'sessionTtlHours', 8);
}
