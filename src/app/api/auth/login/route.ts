import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import { verifyPassword, SemaphoreFullError } from '@/lib/password';
import { createSession, SESSION_REMEMBER_TTL_MS } from '@/lib/session';
import { sessionTtlHoursOnServer } from '@/lib/control-policy-server';
import { checkLoginAllowed, recordLoginAttempt } from '@/lib/rate-limit';
import { checkLoginOrigin, serializeSessionCookie } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  // Login: حماية مستقلة — Origin صارمة (غائب أو غير مطابق → 403)، لا X-Forwarded-Host
  if (!checkLoginOrigin(req.headers)) {
    return NextResponse.json({ success: false, error: 'طلب غير مصرح' }, { status: 403 });
  }

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
  let body: { email?: string; password?: string; remember?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: 'بيانات الدخول غير صحيحة' }, { status: 401 });
  }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  // Rate limiting لا يُحسب إلا بعد فحص البريد التجاري
  if (!email) {
    return NextResponse.json({ success: false, error: 'بيانات الدخول غير صحيحة' }, { status: 401 });
  }
  const rl = checkLoginAllowed(ip, email);
  if (!rl.allowed) {
    return NextResponse.json(
      { success: false, error: 'تم تجاوز حد المحاولات' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const [user] = await db.select().from(users).where(eq(users.email, email));
  // لا تكشف هل البريد موجود أم لا
  const fail = () => NextResponse.json({ success: false, error: 'بيانات الدخول غير صحيحة' }, { status: 401 });
  if (!user || !user.isActive || !user.organizationId || !user.passwordHash) return fail();

  let ok = false;
  try {
    ok = await verifyPassword(password, user.passwordHash);
  } catch (err) {
    if (err instanceof SemaphoreFullError) {
      return NextResponse.json({ success: false, error: 'الخادم مشغول، حاول بعد لحظات' }, { status: 429, headers: { 'Retry-After': '2' } });
    }
    return fail();
  }
  if (!ok) {
    recordLoginAttempt(ip, email);
    return fail();
  }

  // لا نستخدم rate-limit-check إلا بعد وجود خادم: تمت المحاولة بتسجيلها (بدلًا من قبل بني عمومًا)
  const { rawToken } = await createSession(user.id, user.organizationId, {
    ip,
    userAgent: req.headers.get('user-agent') || undefined,
    remember: body.remember === true,
  });
  /* مدة الجلسة من محرك الأمان (security_backup.sessionTtlHours) — الافتراضي 8 ساعات. */
  const ttlHours = await sessionTtlHoursOnServer();
  const cookie = serializeSessionCookie(
    rawToken,
    req.headers,
    body.remember === true ? SESSION_REMEMBER_TTL_MS / 1000 : Math.round(ttlHours * 3600),
  );
  const res = NextResponse.json({
    success: true,
    data: { userId: user.id, organizationId: user.organizationId, role: user.role },
  });
  res.headers.set('Set-Cookie', cookie);
  return res;
}
