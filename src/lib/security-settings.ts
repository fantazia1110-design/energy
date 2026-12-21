import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { settings } from '@/db/schema';
import { localClientMode } from '@/saas/local-client-policy.mjs';

export const SECURITY_ENFORCE_KEY = 'security.enforce';
let cache: { at: number; value: boolean } | null = null;

/**
 * هل فرض الصلاحيات مفعّل؟ الافتراضي مفعّل (فشل مغلق) متى وُجدت قاعدة بيانات.
 * · `BRAVO_ENFORCE_PERMISSIONS=1` يفرضه دائمًا، و`=0` يوقفه صراحة (خارج SaaS/المحلي).
 * · إيقافه من الإعدادات يتطلب حفظ `security.enforce=false` صراحة؛ غياب الصف = مفعّل.
 * · بدون قاعدة بيانات (معاينة/تطوير) مفيش مستخدمين ولا جلسات أصلًا ⇒ الفرض
 *   مغلق بدل ما يرمي استثناء يخلّي `/api/auth/can` يرجّع 500 والبروكسي
 *   يحوّل **كل** صفحة إلى `/forbidden`.
 * · المدير (admin) يتجاوز كل الصلاحيات دائمًا، فالفرض لا يقفل حساب المدير.
 * · أي خطأ حقيقي في قراءة القاعدة يظل يظهر كخطأ (مش بنخفي أعطال الإنتاج).
 */
export async function isEnforcementOn(): Promise<boolean> {
  if (localClientMode() || process.env.BRAVO_SAAS_MODE === '1' || process.env.BRAVO_ENFORCE_PERMISSIONS === '1') return true;
  if (process.env.BRAVO_ENFORCE_PERMISSIONS === '0') return false;
  if (cache && Date.now() - cache.at < 2000) return cache.value;
  if (!process.env.DATABASE_URL) return false;
  const [row] = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, SECURITY_ENFORCE_KEY)).limit(1);
  const value = row?.value !== false;
  cache = { at: Date.now(), value };
  return value;
}
