import * as crypto from 'node:crypto';
import { eq, and, sql, desc, isNull } from 'drizzle-orm';
import { db } from '@/db';
import { userSessions, users, organizations } from '@/db/schema';
import { policyBoolOnServer, policyNumberOnServer, sessionTtlHoursOnServer } from '@/lib/control-policy-server';

/**
 * Phase 0.1 — الجلسات Server-side:
 * - الرمز الخام: 32 بايت عشوائي (crypto.randomBytes) — يُعرض في Cookie مرة واحدة.
 * - قاعدة البيانات: SHA-256 hex digest فقط.
 * - مدة 8 ساعات، تجديد عند أقل من 25% (= ساعتان) بتحديث شرطي ذرّي، نفس الرمز.
 * - last_seen_at: مرة كل 5 دقائق كحد أدنى (تحديث شرطي)، لا يُستخدم دليلًا وحده للصلاحية.
 */

export const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
/** «تذكرني» على الجهاز: 30 يوم */
export const SESSION_REMEMBER_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const SESSION_RENEW_THRESHOLD_MS = 25 / 100 * SESSION_TTL_MS; // 2 ساعات
export const SESSION_LAST_SEEN_MIN_MS = 5 * 60 * 1000;

export interface SessionRecord {
  id: string;
  userId: string;
  organizationId: string;
  csrfToken: string;
  expiresAt: Date;
  revokedAt: Date | null;
  lastSeenAt: Date;
}

export function generateRawSessionToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export function digestSessionToken(raw: string): string {
  return crypto.createHash('sha256').update(raw, 'utf8').digest('hex');
}

export async function createSession(
  userId: string,
  organizationId: string,
  opts?: { ip?: string; userAgent?: string; remember?: boolean }
): Promise<{ rawToken: string; sessionId: string; csrfToken: string; expiresAt: Date }> {
  const rawToken = generateRawSessionToken();
  const csrfToken = generateCsrfToken();
  /* مدة الجلسة من محرك الأمان (security_backup.sessionTtlHours) — الافتراضي 8 ساعات. */
  const ttlHours = await sessionTtlHoursOnServer();
  const ttlMs = Number.isFinite(ttlHours) && ttlHours > 0 ? ttlHours * 60 * 60 * 1000 : SESSION_TTL_MS;
  const expiresAt = new Date(Date.now() + (opts?.remember ? SESSION_REMEMBER_TTL_MS : ttlMs));
  const [row] = await db
    .insert(userSessions)
    .values({
      userId,
      organizationId,
      sessionToken: digestSessionToken(rawToken),
      csrfToken,
      ip: opts?.ip ?? null,
      userAgent: opts?.userAgent ?? null,
      expiresAt,
    })
    .returning({ id: userSessions.id });
  await enforceDeviceCap(userId);
  return { rawToken, sessionId: row.id, csrfToken, expiresAt };
}

/**
 * سقف الأجهزة/الجلسات النشطة لكل مستخدم من محرك الأمان:
 * security_backup.preventAccountSharing = مفتاح التفعيل،
 * security_backup.maxDevicesPerUser = العدد (افتراضي 2).
 * عند التجاوز نُبطل أقدم الجلسات (revokedAt) ولا نمنع الدخول الجديد.
 */
async function enforceDeviceCap(userId: string): Promise<void> {
  try {
    const prevent = await policyBoolOnServer('security_backup', 'preventAccountSharing', true);
    if (!prevent) return;
    const raw = await policyNumberOnServer('security_backup', 'maxDevicesPerUser', 2);
    const cap = Math.max(1, Math.round(raw));
    const rows = await db
      .select({ id: userSessions.id, createdAt: userSessions.createdAt })
      .from(userSessions)
      .where(and(eq(userSessions.userId, userId), isNull(userSessions.revokedAt)))
      .orderBy(desc(userSessions.createdAt));
    const extra = rows.slice(cap);
    for (const session of extra) {
      await db.update(userSessions).set({ revokedAt: new Date() }).where(eq(userSessions.id, session.id));
    }
  } catch {
    /* لا نُفشل تسجيل الدخول بسبب إعداد غير مقروء */
  }
}

/** ينضم لقاعدة المهمة الرئيسية: وجود الـuser/org + active */
async function checkUserActive(userId: string, organizationId: string): Promise<boolean> {
  const [u] = await db
    .select({ organizationId: users.organizationId, isActive: users.isActive })
    .from(users)
    .where(eq(users.id, userId));
  if (!u || !u.isActive) return false;
  if (u.organizationId !== organizationId) return false;
  const [o] = await db.select({ id: organizations.id }).from(organizations).where(eq(organizations.id, organizationId));
  return !!o;
}

export async function verifySession(rawToken: string): Promise<SessionRecord | null> {
  const digest = digestSessionToken(rawToken);
  const [s] = await db.select().from(userSessions).where(eq(userSessions.sessionToken, digest));
  if (!s) return null;
  if (s.revokedAt) return null;
  if (new Date(s.expiresAt) <= new Date()) return null;
  const ok = await checkUserActive(s.userId, s.organizationId);
  if (!ok) return null;
  const record: SessionRecord = {
    id: s.id,
    userId: s.userId,
    organizationId: s.organizationId,
    csrfToken: s.csrfToken,
    expiresAt: new Date(s.expiresAt),
    revokedAt: s.revokedAt ? new Date(s.revokedAt) : null,
    lastSeenAt: new Date(s.lastSeenAt),
  };
  // تحديث last_seen_at (مرة كل 5 دقائق) — شرطي ولا يُخدم كدليل وحيد
  if (Date.now() - record.lastSeenAt.getTime() >= SESSION_LAST_SEEN_MIN_MS) {
    await db
      .update(userSessions)
      .set({ lastSeenAt: new Date() })
      .where(
        and(
          eq(userSessions.id, record.id),
          sql`${userSessions.revokedAt} IS NULL`,
          sql`${userSessions.expiresAt} > now()`,
          sql`${userSessions.lastSeenAt} < now() - INTERVAL '5 minutes'`
        )
      );
  }
  // تجديد شرطي إذا بقي < 25% — لا قفل على كل طلب
  const remaining = record.expiresAt.getTime() - Date.now();
  if (remaining < SESSION_RENEW_THRESHOLD_MS && remaining > 0) {
    await renewSessionIfNeeded(record.id);
  }
  return record;
}

/**
 * تجديد غير تنافسي: UPDATE شرطي ذري.
 * يُنشئ نفس الفُتحة السارية الجديدة فقط عند الاقتراب من الانتهاء، ويمنع تمديدات متضاربة.
 */
export async function renewSessionIfNeeded(sessionId: string): Promise<boolean> {
  const now = new Date();
  const newExpires = new Date(now.getTime() + SESSION_TTL_MS);
  const updated = await db
    .update(userSessions)
    .set({ expiresAt: newExpires })
    .where(
      and(
        eq(userSessions.id, sessionId),
        sql`${userSessions.revokedAt} IS NULL`,
        sql`${userSessions.expiresAt} > now()`,
        sql`${userSessions.expiresAt} < now() + INTERVAL '2 hours'`
      )
    )
    .returning({ id: userSessions.id });
  return updated.length > 0;
}

export async function revokeSession(sessionId: string): Promise<void> {
  await db.update(userSessions).set({ revokedAt: new Date() }).where(eq(userSessions.id, sessionId));
}

/**
 * وضع المعاينة التجريبي بدون تسجيل دخول (BRAVO_DEMO_NO_LOGIN=1):
 * عند غياب جلسة صالحة يُنشئ جلسة حقيقية واحدة لمستخدم الديمو
 * (BRAVO_DEMO_EMAIL أو admin@bravo.local افتراضيًا) ويعيد استخدامها،
 * فتعمل القراءة والكتابة وفحص CSRF بنفس مسارات الجلسة العادية تمامًا.
 * مقيّد ببيئة معاينة E2B ومُغلق في أوضاع SaaS والتوجيه المعزول،
 * ويفشل مغلقًا (null) عندما لا يوجد مستخدم ديمو نشط مرتبط بمنظمة.
 */
let demoNoLoginSessionCache: Promise<SessionRecord | null> | null = null;

export function demoNoLoginEnabled(): boolean {
  return (
    process.env.BRAVO_DEMO_NO_LOGIN === '1' &&
    !!process.env.E2B_SANDBOX &&
    process.env.BRAVO_SAAS_MODE !== '1' &&
    process.env.BRAVO_TENANT_ROUTING_REQUIRED !== '1'
  );
}

export function getDemoNoLoginSession(): Promise<SessionRecord | null> {
  if (!demoNoLoginEnabled()) return Promise.resolve(null);
  if (!demoNoLoginSessionCache) {
    demoNoLoginSessionCache = (async (): Promise<SessionRecord | null> => {
      const email = (process.env.BRAVO_DEMO_EMAIL || 'admin@bravo.local').trim().toLowerCase();
      const [u] = await db
        .select({ id: users.id, organizationId: users.organizationId, isActive: users.isActive })
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
      if (!u || !u.isActive || !u.organizationId) return null;
      const { rawToken } = await createSession(u.id, u.organizationId, { userAgent: 'bravo-demo-no-login-preview' });
      return verifySession(rawToken);
    })().catch(() => null);
    // الفشل لا يُخزَّن — تتم إعادة المحاولة في الطلب التالي (مثلًا بعد زرع الديمو).
    void demoNoLoginSessionCache.then((s) => { if (!s) demoNoLoginSessionCache = null; });
  }
  return demoNoLoginSessionCache;
}
