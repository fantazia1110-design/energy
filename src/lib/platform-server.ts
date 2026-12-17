import 'server-only';
import { Pool } from 'pg';
import { verifyPlatformSession } from '@/saas/platform-auth.mjs';
import { parseCookies } from '@/lib/auth';
import { localClientMode } from '@/saas/local-client-policy.mjs';

const globalCentral = globalThis as typeof globalThis & { __bravoCentralPool?: Pool };
export const PLATFORM_COOKIE = 'bravo_platform_session';

/** Platform APIs are opt-in and always separate from the tenant's DATABASE_URL. */
export function platformPool(): Pool {
  if (localClientMode() || process.env.BRAVO_SAAS_MODE !== '1' || process.env.BRAVO_PLATFORM_API !== '1') throw new Error('Platform API disabled');
  const url = process.env.CENTRAL_DATABASE_URL;
  if (!url) throw new Error('Central database not configured');
  if (!globalCentral.__bravoCentralPool) globalCentral.__bravoCentralPool = new Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 5000 });
  return globalCentral.__bravoCentralPool;
}

export async function platformSession(headers: Headers) {
  if (localClientMode()) throw new Error('Platform API disabled');
  const token = parseCookies(headers.get('cookie'))[PLATFORM_COOKIE];
  if (!token) return null;
  return verifyPlatformSession(platformPool(), token);
}

export function platformCookie(token: string, expiresAt: Date): string {
  const secure = process.env.BRAVO_PLATFORM_COOKIE_SECURE === '1' || process.env.NODE_ENV === 'production';
  return `${PLATFORM_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Expires=${expiresAt.toUTCString()}${secure ? '; Secure' : ''}`;
}

export function clearPlatformCookie(): string {
  const secure = process.env.BRAVO_PLATFORM_COOKIE_SECURE === '1' || process.env.NODE_ENV === 'production';
  return `${PLATFORM_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure ? '; Secure' : ''}`;
}
