import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { settings } from '@/db/schema';

export const SECURITY_ENFORCE_KEY = 'security.enforce';
let cache: { at: number; value: boolean } | null = null;

/** هل فرض الصلاحيات مفعّل؟ الافتراضي مغلق. متغير البيئة BRAVO_ENFORCE_PERMISSIONS=1 يفرضه دائماً. */
export async function isEnforcementOn(): Promise<boolean> {
  if (process.env.BRAVO_ENFORCE_PERMISSIONS === '1') return true;
  if (cache && Date.now() - cache.at < 2000) return cache.value;
  const [row] = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, SECURITY_ENFORCE_KEY)).limit(1);
  const value = row?.value === true;
  cache = { at: Date.now(), value };
  return value;
}

export function resetEnforcementCache() {
  cache = null;
}
