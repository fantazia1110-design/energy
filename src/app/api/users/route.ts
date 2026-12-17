import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import { hashPassword } from '@/lib/password';
import { isPermission, ROLE_PRESETS } from '@/lib/permissions';
import { requireUserPermission } from '@/lib/user-admin-guard';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';

export const dynamic = 'force-dynamic';

const PUBLIC_COLUMNS = {
  id: users.id,
  email: users.email,
  name: users.name,
  phone: users.phone,
  role: users.role,
  permissions: users.permissions,
  isActive: users.isActive,
  lastLogin: users.lastLogin,
  createdAt: users.createdAt,
};

export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/users', async (req, database, identity) => {
    if (identity) {
      // Strict organization scope; never include unowned users or password hashes.
      const rows = await database.select(PUBLIC_COLUMNS).from(users).where(eq(users.organizationId, identity.organizationId));
      return NextResponse.json({ success: true, data: rows });
    }
    const auth = await requireUserPermission(req, 'users:view');
    if (!auth.ok) return auth.response;
    const rows = await database.select(PUBLIC_COLUMNS).from(users).where(eq(users.organizationId, auth.user.organizationId));
    return NextResponse.json({ success: true, data: rows });
  }, db);
}

export async function POST(request: NextRequest) {
  const auth = await requireUserPermission(request, 'users:create', { mutation: true });
  if (!auth.ok) return auth.response;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  const role = typeof body?.role === 'string' && body.role in ROLE_PRESETS ? body.role : 'user';
  if (!name || !/^[^@\s]+@[^@\s]+$/.test(email)) {
    return NextResponse.json({ success: false, error: 'الاسم والبريد الإلكتروني مطلوبان' }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ success: false, error: 'كلمة السر 8 أحرف على الأقل' }, { status: 400 });
  }
  // مدير نظام جديد لا ينشئه إلا مدير نظام
  if (role === 'admin' && auth.user.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'إنشاء مدير نظام لمدير النظام فقط' }, { status: 403 });
  }
  const extra = Array.isArray(body?.permissions) ? body.permissions.filter(isPermission) : [];
  const [dup] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (dup) return NextResponse.json({ success: false, error: 'البريد مستخدم بالفعل' }, { status: 409 });
  const [created] = await db
    .insert(users)
    .values({
      email,
      name: { ar: name },
      phone: typeof body?.phone === 'string' && body.phone.trim() ? body.phone.trim() : null,
      role: role as (typeof users.$inferInsert)['role'],
      permissions: extra,
      passwordHash: await hashPassword(password),
      organizationId: auth.user.organizationId,
      isActive: true,
    })
    .returning(PUBLIC_COLUMNS);
  return NextResponse.json({ success: true, data: created });
}
