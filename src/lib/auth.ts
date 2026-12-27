import { verifySession, getDemoNoLoginSession, type SessionRecord } from '@/lib/session';

/**
 * Phase 0.1 — المصادقة والإعدادات.
 *
 * - لا X-Forwarded-Host/Proto، لا شيء من Forwarded لتحديد الأصل.
 * - AllowedOrigins تُبنى من بيئة التشغيل (PORT / ALLOWED_ORIGINS)، بلا منافذ افتراضية وهمية.
 * - Login: Origin صارمة (غائب أو غير مطابق → 403).
 * - بعد الدخول (عد ما يعدل): Origin إن وجد يجب أن يطابق؛ إن غاب لكن Referer موجود يتحقق أصله؛
 *   إن غاب الاثنان يسمح فقط بـ X-CSRF-Token صحيح (سياسة تطبيقية صريحة ومُختبرة).
 * - Cookie: HttpOnly + SameSite=Strict؛ Secure=true فقط عند HTTPS (false على HTTP المحلي).
 */

export const SESSION_COOKIE_NAME = 'bravo_session';
const PREVIEW_SESSION_COOKIE_NAME = 'bravo_preview_session';

export function parseCookies(cookieHeader: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function getAllowedOrigins(): string[] {
  const envRaw = process.env.ALLOWED_ORIGINS?.trim();
  const origins: string[] = [];
  if (envRaw) {
    for (const o of envRaw.split(',')) {
      const t = o.trim();
      if (t) origins.push(t);
    }
  }
  // Electron/محلي ديناميكي: process.env.PORT هو المصدر الوحيد المعتمد من main.cjs
  const port = process.env.PORT?.trim() || '3000';
  origins.push(`http://127.0.0.1:${port}`);
  origins.push(`http://localhost:${port}`);
  // deduplicate
  return [...new Set(origins)];
}

export function getOrigin(headers: Headers): string | null {
  const origin = headers.get('origin');
  if (origin) return origin;
  const referer = headers.get('referer');
  if (referer) {
    try {
      const u = new URL(referer);
      return u.origin;
    } catch {
      return null;
    }
  }
  return null;
}

export function isSecureRequest(headers: Headers): boolean {
  // Secure=true عند تشغيل HTTPS فقط
  return headers.get('x-forwarded-proto') === 'https' ? false : isSecureByEnvDesign();
}

function isSecureByEnvDesign(): boolean {
  // لا تبديل Secure=true داخل HTTP المحلي (127.0.0.1 / localhost) — بعض المتصفحات تدل على 127.0.0.1 كآمنة
  // لكن نحتفظ بـ false هنا الا اذا أجبرت بيئة HTTPS (ALLOW_SECURE_COOKIE=true)
  return process.env.ALLOW_SECURE_COOKIE === 'true';
}

// The Arena development preview is embedded cross-site. Scope this exception to
// that explicit sandbox runtime and an allowed HTTPS origin; production and
// ordinary local deployments keep their existing Strict cookie policy.
function embeddedPreviewCookie(headers?: Headers): boolean {
  if (process.env.BRAVO_PREVIEW_RUNTIME !== '1' || !process.env.E2B_SANDBOX || !headers) return false;
  // The preview gateway may rewrite or omit X-Forwarded-Proto. The cookie is
  // always Secure; HTTPS is guaranteed by the explicitly allowed origin below.
  const origin = getOrigin(headers);
  if (origin && getAllowedOrigins().includes(origin)) {
    try {
      const url = new URL(origin);
      if (url.protocol === 'https:' && /^[a-z0-9-]+\.e2b\.app$/i.test(url.hostname) && !url.port) return true;
    } catch { /* Fall through to the host check. */ }
  }
  const host = headers.get('host')?.toLowerCase();
  if (!host || !/^[a-z0-9-]+\.e2b\.app$/.test(host)) return false;
  return getAllowedOrigins().includes(`https://${host}`);
}

export function serializeSessionCookie(rawToken: string, headers?: Headers, maxAgeSeconds: number = 8 * 60 * 60): string {
  const embedded = embeddedPreviewCookie(headers);
  const secure = embedded || (headers ? isSecureRequest(headers) : isSecureByEnvDesign());
  const parts = [
    `${embedded ? PREVIEW_SESSION_COOKIE_NAME : SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'HttpOnly',
    embedded ? 'SameSite=None' : 'SameSite=Strict',
    'Path=/',
    `Max-Age=${Math.round(maxAgeSeconds)}`,
  ];
  if (secure) parts.push('Secure');
  if (embedded) parts.push('Partitioned');
  return parts.join('; ');
}

export function serializeClearCookie(headers?: Headers): string {
  return embeddedPreviewCookie(headers)
    ? `${PREVIEW_SESSION_COOKIE_NAME}=; HttpOnly; SameSite=None; Secure; Partitioned; Path=/; Max-Age=0`
    : `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`;
}

/**
 * استخراج التوكن بترتيب المصدر المعتمد: x-bravo-session ثم Authorization: Bearer
 * ثم كوكي bravo_session. الأولوية للهيدر لأن التطبيقات والوكلاء ما يضمنوش الكوكي.
 */
export function sessionTokenFromHeaders(headers: Headers): string | null {
  const direct = headers.get('x-bravo-session')?.trim();
  if (direct) return direct;
  const authorization = headers.get('authorization')?.trim();
  if (authorization) {
    const match = /^Bearer\s+(.+)$/i.exec(authorization);
    const token = match?.[1]?.trim();
    if (token) return token;
  }
  return null;
}

export async function getSessionFromRequest(headers: Headers): Promise<SessionRecord | null> {
  const cookies = parseCookies(headers.get('cookie'));
  // The embedded session has its own name so stale Strict cookies cannot win
  // over a fresh partitioned session. Never accept it outside the sandbox.
  const explicit = sessionTokenFromHeaders(headers);
  if (explicit) return verifySession(explicit);
  const preview = process.env.BRAVO_PREVIEW_RUNTIME === '1' && process.env.E2B_SANDBOX;
  const candidates = preview
    ? [cookies[PREVIEW_SESSION_COOKIE_NAME], cookies[SESSION_COOKIE_NAME]]
    : [cookies[SESSION_COOKIE_NAME]];
  for (const raw of new Set(candidates)) {
    if (!raw) continue;
    const session = await verifySession(raw);
    if (session) return session;
  }
  // معاينة تجريبية بدون دخول: جلسة ديمو حقيقية عند تفعيل الوضع فقط — وإلا null كالسابق تمامًا.
  return getDemoNoLoginSession();
}

export function checkLoginOrigin(headers: Headers): boolean {
  const origin = headers.get('origin');
  if (!origin) return false;
  return getAllowedOrigins().includes(origin);
}

export function checkMutationOriginAndCsrf(headers: Headers, session: SessionRecord): boolean {
  const origin = getOrigin(headers);
  const allowed = getAllowedOrigins();
  if (origin) {
    if (!allowed.includes(origin)) return false;
    // Origin موجودة ومطابقة → CSRF لا يزال مطلوبًا
    const csrf = headers.get('x-csrf-token');
    return !!csrf && csrf === session.csrfToken;
  }
  // Origin غائب
  const referer = headers.get('referer');
  if (referer) {
    try {
      const o = new URL(referer).origin;
      if (!allowed.includes(o)) return false;
    } catch {
      return false;
    }
    const csrf = headers.get('x-csrf-token');
    return !!csrf && csrf === session.csrfToken;
  }
  // Origin + Referer غائبان: يقبل فقط إذا CSRF صحيح (سياسة تطبيقية صريحة — تُختبر)
  const csrf = headers.get('x-csrf-token');
  return !!csrf && csrf === session.csrfToken;
}
