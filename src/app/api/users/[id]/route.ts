import { NextRequest, NextResponse } from 'next/server';
import { and, eq, ne, sql } from 'drizzle-orm';
import { db } from '@/db';
import { users, userSessions } from '@/db/schema';
import { hashPassword } from '@/lib/password';
import { isPermission, ROLE_PRESETS } from '@/lib/permissions';
import { requireUserPermission } from '@/lib/user-admin-guard';

export const dynamic = 'force-dynamic';

/** عدد مديري النظام الفعّالين بخلاف المستخدم المعطى (حماية: لا يُترك النظام بلا مدير) */
async function otherActiveAdmins(organizationId: string, exceptId: string): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(users)
    .where(
      and(
        eq(users.organizationId, organizationId),
        eq(users.role, 'admin'),
        eq(users.isActive, true),
        sql`${users.passwordHash} is not null`,
        ne(users.id, exceptId),
      ),
    );
  return row?.n ?? 0;
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUserPermission(request, 'users:edit', { mutation: true });
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ success: false, error: 'بيانات غير صحيحة' }, { status: 400 });

  const [target] = await db
    .select()
    .from(users)
    .where(and(eq(users.id, id), eq(users.organizationId, auth.user.organizationId)));
  if (!target) return NextResponse.json({ success: false, error: 'المستخدم غير موجود' }, { status: 404 });

  const isSelf = target.id === auth.user.userId;
  const set: Partial<typeof users.$inferInsert> = { updatedAt: new Date() };

  if (typeof body.name === 'string' && body.name.trim()) set.name = { ar: body.name.trim() };
  if (typeof body.phone === 'string') set.phone = body.phone.trim() || null;

  if (typeof body.role === 'string' && body.role !== target.role) {
    if (!(body.role in ROLE_PRESETS)) {
      return NextResponse.json({ success: false, error: 'دور غير معروف' }, { status: 400 });
    }
    if ((body.role === 'admin' || target.role === 'admin') && auth.user.role !== 'admin') {
      return NextResponse.json({ success: false, error: 'تغيير دور مدير النظام لمدير النظام فقط' }, { status: 403 });
    }
    if (target.role === 'admin' && (isSelf || (await otherActiveAdmins(target.organizationId!, target.id)) === 0)) {
      return NextResponse.json({ success: false, error: 'لا يمكن تخفيض آخر مدير نظام أو تخفيض نفسك' }, { status: 409 });
    }
    set.role = body.role as (typeof users.$inferInsert)['role'];
  }

  if (typeof body.isActive === 'boolean' && body.isActive !== target.isActive) {
    if (!body.isActive && target.role === 'admin' && (isSelf || (await otherActiveAdmins(target.organizationId!, target.id)) === 0)) {
      return NextResponse.json({ success: false, error: 'لا يمكن تعطيل آخر مدير نظام أو تعطيل نفسك' }, { status: 409 });
    }
    if (!body.isActive && isSelf) {
      return NextResponse.json({ success: false, error: 'لا يمكنك تعطيل حسابك' }, { status: 409 });
    }
    set.isActive = body.isActive;
  }

  if (Array.isArray(body.permissions)) set.permissions = body.permissions.filter(isPermission);

  if (typeof body.password === 'string' && body.password) {
    if (body.password.length < 8) {
      return NextResponse.json({ success: false, error: 'كلمة السر 8 أحرف على الأقل' }, { status: 400 });
    }
    set.passwordHash = await hashPassword(body.password);
  }

  const [updated] = await db.update(users).set(set).where(eq(users.id, id)).returning({
    id: users.id,
    email: users.email,
    name: users.name,
    phone: users.phone,
    role: users.role,
    permissions: users.permissions,
    isActive: users.isActive,
  });

  // تغيير كلمة السر أو التعطيل ينهي جلسات هذا المستخدم الأخرى (ما عدا جلسة المدير الحالي لنفسه)
  if (set.passwordHash || set.isActive === false) {
    await db
      .update(userSessions)
      .set({ revokedAt: new Date() })
      .where(
        and(eq(userSessions.userId, id), sql`${userSessions.revokedAt} is null`, ne(userSessions.id, auth.user.session.id)),
      );
  }
  return NextResponse.json({ success: true, data: updated });
}
