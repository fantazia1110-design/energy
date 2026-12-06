/**
 * Phase 0.1 — Rate Limiting لتسجيل الدخول: في الذاكرة، لخادم محلي واحد (Electron عملية واحدة).
 * مناسب لـ desktop/local — ليس حلًا لبيئة متعددة العمليات/الخوادم (سيُستبدل لاحقًا بـ Redis إن لزم).
 *
 * الحد المعتمد:
 *   5 محاولات لكل (IP + Email معياري) / 30 ثانية
 *   10 محاولات لكل (IP وحده) / 30 ثانية
 *   تجاوز الحد → 429 (ليس حظرًا دائمًا) حتى نهاية النافذة
 */

export const LOGIN_LIMIT_PER_IP_EMAIL = 5;
export const LOGIN_LIMIT_PER_IP = 10;
export const LOGIN_WINDOW_MS = 30_000;

interface Bucket {
  count: number;
  windowStart: number;
}

const ipEmailBuckets = new Map<string, Bucket>();
const ipBuckets = new Map<string, Bucket>();

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function getBucket(map: Map<string, Bucket>, key: string, now: number): Bucket {
  const existing = map.get(key);
  if (!existing || now - existing.windowStart >= LOGIN_WINDOW_MS) {
    const fresh: Bucket = { count: 0, windowStart: now };
    map.set(key, fresh);
    return fresh;
  }
  return existing;
}

export interface RateLimitCheck {
  allowed: boolean;
  retryAfterSeconds: number | null;
  used: number;
  limit: number;
}

export function checkLoginAllowed(ip: string, email: string, now = Date.now()): RateLimitCheck {
  const normalized = normalizeEmail(email);
  const perEmail = getBucket(ipEmailBuckets, `${ip}:${normalized}`, now);
  const perIp = getBucket(ipBuckets, ip, now);
  const overEmail = perEmail.count >= LOGIN_LIMIT_PER_IP_EMAIL;
  const overIp = perIp.count >= LOGIN_LIMIT_PER_IP;
  if (overEmail || overIp) {
    const windowEnd = Math.max(perEmail.windowStart, perIp.windowStart) + LOGIN_WINDOW_MS;
    const retry = Math.max(1, Math.ceil((windowEnd - now) / 1000));
    return {
      allowed: false,
      retryAfterSeconds: retry,
      used: overEmail ? perEmail.count : perIp.count,
      limit: overEmail ? LOGIN_LIMIT_PER_IP_EMAIL : LOGIN_LIMIT_PER_IP,
    };
  }
  return { allowed: true, retryAfterSeconds: null, used: Math.max(perEmail.count, perIp.count), limit: LOGIN_LIMIT_PER_IP_EMAIL };
}

export function recordLoginAttempt(ip: string, email: string, now = Date.now()): void {
  const normalized = normalizeEmail(email);
  getBucket(ipEmailBuckets, `${ip}:${normalized}`, now).count++;
  getBucket(ipBuckets, ip, now).count++;
}

/** يقصّ السجلات المنتهية كل دقيقة حتى لا تنمو الذاكرة بلا حدود */
setInterval(() => {
  const now = Date.now();
  for (const [key, b] of ipEmailBuckets.entries()) {
    if (now - b.windowStart >= LOGIN_WINDOW_MS && b.count === 0) ipEmailBuckets.delete(key);
    else if (now - b.windowStart >= LOGIN_WINDOW_MS) ipEmailBuckets.delete(key);
  }
  for (const [key, b] of ipBuckets.entries()) {
    if (now - b.windowStart >= LOGIN_WINDOW_MS) ipBuckets.delete(key);
  }
}, 60_000);
