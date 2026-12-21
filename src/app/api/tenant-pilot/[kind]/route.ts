import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { users, rawMaterials, products } from '@/db/schema';
import { requirementFor } from '@/lib/permission-routes';
import { hasPermission } from '@/lib/permissions';
import { loadCustomRolePermissions } from '@/lib/custom-role';
import { pilotDependencies } from '@/lib/tenant-pilot-server';
import { withTenantDrizzle } from '@/saas/tenant-drizzle.mjs';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store', 'Vary': 'Authorization' };
const reply = (body: object, status: number) => NextResponse.json(body, { status, headers });

/**
 * Narrow read-only migration experiment, not the ERP API. Bearer tokens only:
 * no ambient cookies, no mutation, no tenant IDs or DB URLs from the client.
 * All other routes continue to use the existing single-company connection.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ kind: string }> }) {
  if (process.env.BRAVO_SAAS_MODE !== '1' || process.env.BRAVO_TENANT_PILOT_API !== '1') return reply({ success: false }, 404);
  const { kind } = await params;
  if (kind !== 'raw-materials' && kind !== 'products') return reply({ success: false }, 404);
  const section = request.nextUrl.searchParams.get('section');
  if (section !== 'detergents' && section !== 'cosmetics' && section !== 'perfumes') return reply({ success: false, error: 'قسم غير صالح' }, 400);
  const token = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.get('authorization') ?? '')?.[1];
  if (!token) return reply({ success: false }, 401);
  const requirement = requirementFor(`/api/${kind}`, 'GET');
  if (!requirement) return reply({ success: false }, 403);
  try {
    const result = await withTenantDrizzle(pilotDependencies(), token, async (db, identity) => {
      const [user] = await db.select({ role: users.role, roleKey: users.roleKey, permissions: users.permissions, isActive: users.isActive })
        .from(users).where(and(eq(users.id, identity.userId), eq(users.organizationId, identity.organizationId))).limit(1);
      const custom = user ? await loadCustomRolePermissions(db, user.roleKey, identity.organizationId) : undefined;
      if (!user || !user.isActive || !requirement.anyOf.some((p) => hasPermission(user.role, user.permissions, p, custom))) return { allowed: false as const };
      const table = kind === 'products' ? products : rawMaterials;
      const rows = await db.select({ id: table.id, code: table.code, name: table.name, section: table.section })
        .from(table).where(and(eq(table.section, section), eq(table.isActive, true))).orderBy(table.id).limit(100);
      return { allowed: true as const, rows };
    });
    if (!result) return reply({ success: false }, 401);
    if (!result.allowed) return reply({ success: false }, 403);
    return reply({ success: true, data: result.rows }, 200);
  } catch {
    // Never expose database URLs, credentials or query details.
    return reply({ success: false, error: 'تعذر تحميل البيانات' }, 503);
  }
}
