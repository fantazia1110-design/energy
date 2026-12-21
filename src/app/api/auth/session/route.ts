import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import { getSessionFromRequest } from '@/lib/auth';
import { effectivePermissions } from '@/lib/permissions';
import { loadCustomRolePermissions } from '@/lib/custom-role';
import { isEnforcementOn } from '@/lib/security-settings';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req.headers);
  if (!session) {
    return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });
  }
  const [u] = await db.select({ role: users.role, roleKey: users.roleKey, permissions: users.permissions, organizationId: users.organizationId }).from(users).where(eq(users.id, session.userId));
  const custom = await loadCustomRolePermissions(db, u?.roleKey, u?.organizationId);
  const role = u?.role ?? 'user';
  return NextResponse.json({
    success: true,
    data: {
      role,
      enforced: await isEnforcementOn(),
      permissions: role === 'admin' ? ['*'] : [...effectivePermissions(role, u?.permissions, custom)],
      sessionId: session.id,
      userId: session.userId,
      organizationId: session.organizationId,
      expiresAt: session.expiresAt.toISOString(),
    },
  });
}
