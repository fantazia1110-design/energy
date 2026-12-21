import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import { loadCustomRolePermissions } from '@/lib/custom-role';
import { checkMutationOriginAndCsrf, getSessionFromRequest } from '@/lib/auth';
import { hasPermission, type Permission } from '@/lib/permissions';
import type { SessionRecord } from '@/lib/session';

export interface AuthedUser {
  session: SessionRecord;
  userId: string;
  role: string;
  permissions: unknown;
  organizationId: string;
}

/**
 * حارس إدارة المستخدمين: جلسة صالحة + صلاحية، وللتعديل Origin/CSRF.
 * يُطبَّق دائماً على مسارات المستخدمين (مسارات جديدة، لا تتأثر بمفتاح enforce).
 */
export async function requireUserPermission(
  request: NextRequest,
  permission: Permission,
  opts: { mutation?: boolean } = {},
): Promise<{ ok: true; user: AuthedUser } | { ok: false; response: NextResponse }> {
  const session = await getSessionFromRequest(request.headers);
  if (!session) {
    return { ok: false, response: NextResponse.json({ success: false, error: 'غير مصرح — سجّل الدخول' }, { status: 401 }) };
  }
  if (opts.mutation && !checkMutationOriginAndCsrf(request.headers, session)) {
    return { ok: false, response: NextResponse.json({ success: false, error: 'طلب مرفوض — Origin/CSRF غير صالح' }, { status: 403 }) };
  }
  const [row] = await db
    .select({
      role: users.role,
      roleKey: users.roleKey,
      permissions: users.permissions,
      organizationId: users.organizationId,
    })
    .from(users)
    .where(eq(users.id, session.userId));
  if (!row || !row.organizationId) {
    return { ok: false, response: NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 }) };
  }
  /* الدور المخصص يحلّ محل الجاهز (لا يُضاف فوقه) */
  const custom = await loadCustomRolePermissions(db, row.roleKey, row.organizationId);
  if (!hasPermission(row.role, row.permissions, permission, custom)) {
    return { ok: false, response: NextResponse.json({ success: false, error: 'ليست لديك صلاحية لهذا الإجراء' }, { status: 403 }) };
  }
  return {
    ok: true,
    user: { session, userId: session.userId, role: row.role, permissions: row.permissions, organizationId: row.organizationId },
  };
}
