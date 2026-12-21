import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import { loadCustomRolePermissions } from '@/lib/custom-role';
import { checkMutationOriginAndCsrf, getSessionFromRequest } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';
import { isKnownApiFamily, requirementFor } from '@/lib/permission-routes';
import { isEnforcementOn } from '@/lib/security-settings';
import { localClientMode } from '@/saas/local-client-policy.mjs';

export const dynamic = 'force-dynamic';

/**
 * يسأله الـ proxy قبل كل صفحة/API: هل مسموح؟
 * الفرض مفعّل افتراضيًا؛ إيقافه يتطلب security.enforce=false صراحة.
 */
export async function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get('path') ?? '/';
  const method = request.nextUrl.searchParams.get('method') ?? 'GET';
  if (!(await isEnforcementOn())) return NextResponse.json({ allowed: true, enforced: false });
  const session = await getSessionFromRequest(request.headers);
  if (!session) return NextResponse.json({ allowed: false, status: 401, enforced: true });
  if ((localClientMode() || process.env.BRAVO_SAAS_MODE === '1') && path.startsWith('/api/')) {
    if (!isKnownApiFamily(path)) return NextResponse.json({ allowed: false, status: 403, enforced: true });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase()) && !checkMutationOriginAndCsrf(request.headers, session)) {
      return NextResponse.json({ allowed: false, status: 403, enforced: true });
    }
  }
  const need = requirementFor(path, method);
  if (!need) return NextResponse.json({ allowed: true, enforced: true });
  const [row] = await db.select({ role: users.role, roleKey: users.roleKey, permissions: users.permissions, isActive: users.isActive, organizationId: users.organizationId }).from(users).where(eq(users.id, session.userId));
  if (!row || !row.isActive) return NextResponse.json({ allowed: false, status: 401, enforced: true });
  const custom = await loadCustomRolePermissions(db, row.roleKey, row.organizationId);
  const ok = need.anyOf.some((p) => hasPermission(row.role, row.permissions, p, custom));
  return NextResponse.json({ allowed: ok, status: ok ? 200 : 403, enforced: true });
}
