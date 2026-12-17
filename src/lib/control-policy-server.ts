import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { settings } from '@/db/schema';
import type { DbExecutor } from '@/lib/server-db';

/**
 * BRAVO — قراءة سياسة التحكم المركزي من الخادم (settings['ui.policy']).
 *
 * تُستخدم في المسارات اللي لازم تحترم إعدادات المحرك عند التنفيذ على الخادم
 * (مدة الجلسة، سقف الأجهزة …). أي فشل قراءة ⇒ القيمة الافتراضية بهدوء.
 */

const POLICY_SETTING_KEY = 'ui.policy';

type PolicyShape = Record<string, Record<string, { value?: unknown; enabled?: boolean }> | undefined>;

export async function readServerPolicy(database: DbExecutor = db): Promise<PolicyShape | null> {
  try {
    const [row] = await database
      .select({ value: settings.value })
      .from(settings)
      .where(eq(settings.key, POLICY_SETTING_KEY))
      .limit(1);
    const value = row?.value;
    return value && typeof value === 'object' ? (value as PolicyShape) : null;
  } catch (error) {
    // Tenant mode must not silently substitute default policy on DB errors.
    if (process.env.BRAVO_TENANT_ROUTING_REQUIRED === '1') throw error;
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

/** خلية السياسة كما خزّنها المستخدم (بلا أي افتراضي). */
export async function readServerCell(
  engine: string,
  key: string,
  database?: DbExecutor,
): Promise<{ value?: unknown; enabled?: boolean } | undefined> {
  const policy = await readServerPolicy(database);
  return policy?.[engine]?.[key];
}

/**
 * قيمة منطقية **فقط لو المستخدم خزّنها فعلًا**؛ غير كده `undefined`
 * (يُترك السلوك الحالي كما هو — نفس فلسفة `isOverridden` في الواجهة).
 */
export async function policyBoolIfSet(engine: string, key: string, database?: DbExecutor): Promise<boolean | undefined> {
  const cell = await readServerCell(engine, key, database);
  if (!cell || cell.enabled === false) return undefined;
  return typeof cell.value === 'boolean' ? cell.value : undefined;
}

/** قيمة اختيارية من نوع محدَّد، أو `undefined` لو غير مخزّنة/غير مسموحة. */
export async function policyChoiceIfSet(
  engine: string,
  key: string,
  allowed: readonly string[],
  database?: DbExecutor,
): Promise<string | undefined> {
  const cell = await readServerCell(engine, key, database);
  if (!cell || cell.enabled === false) return undefined;
  return typeof cell.value === 'string' && allowed.includes(cell.value) ? cell.value : undefined;
}

/** مدة الجلسة بالساعات من محرك الأمان — الافتراضي 8 ساعات (مطابق للسلوك الحالي). */
export async function sessionTtlHoursOnServer(): Promise<number> {
  return policyNumberOnServer('security_backup', 'sessionTtlHours', 8);
}
