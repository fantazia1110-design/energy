import { NextRequest, NextResponse } from 'next/server';
import { and, eq, isNotNull, sql } from 'drizzle-orm';
import { db } from '@/db';
import { organizations, users } from '@/db/schema';
import { hashPassword } from '@/lib/password';
import { createSession, SESSION_REMEMBER_TTL_MS } from '@/lib/session';
import { checkLoginOrigin, serializeSessionCookie } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/** هل البرنامج بحاجة لإنشاء أول مدير؟ (لا يوجد أي مستخدم فعّال بكلمة سر) */
async function needsSetup(): Promise<boolean> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(users)
    .where(and(eq(users.isActive, true), isNotNull(users.passwordHash)));
  return (row?.n ?? 0) === 0;
}

export async function GET() {
  return NextResponse.json({ success: true, data: { needsSetup: await needsSetup() } });
}

/**
 * إنشاء أول مدير — يعمل مرة واحدة فقط: لو فيه مستخدم فعّال بكلمة سر يرفض.
 * لا يلمس أي مستخدم موجود.
 */
export async function POST(req: NextRequest) {
  if (!checkLoginOrigin(req.headers)) {
    return NextResponse.json({ success: false, error: 'طلب غير مصرح' }, { status: 403 });
  }
  let body: { name?: string; email?: string; password?: string; organizationName?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: 'بيانات غير صحيحة' }, { status: 400 });
  }
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const orgName = typeof body.organizationName === 'string' ? body.organizationName.trim() : '';
  if (!name || !/^[^@\s]+@[^@\s]+$/.test(email)) {
    return NextResponse.json({ success: false, error: 'الاسم والبريد الإلكتروني مطلوبان' }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ success: false, error: 'كلمة السر 8 أحرف على الأقل' }, { status: 400 });
  }

  const passwordHash = await hashPassword(password);
  try {
    const created = await db.transaction(async (tx) => {
      // قفل استشاري لمنع سباق إنشاء مديرين في نفس اللحظة
      await tx.execute(sql`select pg_advisory_xact_lock(7340211)`);
      const [row] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(users)
        .where(and(eq(users.isActive, true), isNotNull(users.passwordHash)));
      if ((row?.n ?? 0) > 0) return null;

      let [org] = await tx.select({ id: organizations.id }).from(organizations).limit(1);
      if (!org) {
        [org] = await tx
          .insert(organizations)
          .values({ name: { ar: orgName || 'برافو' } })
          .returning({ id: organizations.id });
      }
      // لو البريد موجود بدون كلمة سر (مستخدم غير فعّال) نحدّثه بدل ما نفشل
      const [existing] = await tx.select({ id: users.id }).from(users).where(eq(users.email, email));
      if (existing) {
        await tx
          .update(users)
          .set({ passwordHash, isActive: true, role: 'admin', organizationId: org.id, name: { ar: name } })
          .where(eq(users.id, existing.id));
        return { userId: existing.id, organizationId: org.id };
      }
      const [user] = await tx
        .insert(users)
        .values({ email, passwordHash, name: { ar: name }, role: 'admin', organizationId: org.id, isActive: true })
        .returning({ id: users.id });
      return { userId: user.id, organizationId: org.id };
    });
    if (!created) {
      return NextResponse.json({ success: false, error: 'تم إنشاء مدير بالفعل — سجّل الدخول' }, { status: 409 });
    }
    const { rawToken } = await createSession(created.userId, created.organizationId, {
      ip: req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1',
      userAgent: req.headers.get('user-agent') || undefined,
      remember: true,
    });
    const res = NextResponse.json({ success: true, data: { userId: created.userId, role: 'admin' } });
    res.headers.set('Set-Cookie', serializeSessionCookie(rawToken, req.headers, SESSION_REMEMBER_TTL_MS / 1000));
    return res;
  } catch (error) {
    console.error('Error creating first admin:', error);
    return NextResponse.json({ success: false, error: 'تعذر إنشاء المدير' }, { status: 500 });
  }
}
