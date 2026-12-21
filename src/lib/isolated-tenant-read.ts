import 'server-only';
import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { users } from '@/db/schema';
import { hasPermission } from '@/lib/permissions';
import { loadCustomRolePermissions } from '@/lib/custom-role';
import { requirementFor } from '@/lib/permission-routes';
import { pilotDependencies } from '@/lib/tenant-pilot-server';
import { withTenantDrizzle, type TenantIdentity } from '@/saas/tenant-drizzle.mjs';

const headers = { 'Cache-Control': 'private, no-store', Vary: 'Authorization' };
const fail = (status: number) => NextResponse.json({ success: false }, { status, headers });

/** Isolated experimental reads: legacy mode remains unchanged; mutations are not enabled. */
export async function isolatedTenantRead(
  request: NextRequest,
  path: '/api/raw-materials' | '/api/products' | '/api/customers' | '/api/suppliers' | '/api/formulas' | '/api/invoices' | '/api/expenses' | '/api/production-batches' | '/api/packaging' | '/api/warehouses' | '/api/warehouse-sections' | '/api/price-lists' | '/api/categories' | '/api/units' | '/api/currencies' | '/api/purchase-orders' | '/api/goods-receipts' | '/api/purchase-returns' | '/api/cheques' | '/api/eta/documents' | '/api/audit-logs' | '/api/inventory/movements' | '/api/inventory/lots' | '/api/raw-material-form-options' | '/api/users' | '/api/notifications',
  handler: (request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) => Promise<NextResponse>,
  legacyDatabase: NodePgDatabase,
): Promise<NextResponse> {
  if (process.env.BRAVO_TENANT_ROUTING_REQUIRED !== '1') return handler(request, legacyDatabase, null);
  if (process.env.BRAVO_SAAS_MODE !== '1' || process.env.BRAVO_TENANT_PILOT_API !== '1') return fail(503);
  const token = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.get('authorization') ?? '')?.[1];
  if (!token) return fail(401);
  // Audit data is sensitive, unlike the public-to-authenticated reference lists.
  const requirement = path === '/api/audit-logs' ? { anyOf: ['settings:view' as const] }
    : path === '/api/users' ? { anyOf: ['users:view' as const] }
    : path === '/api/notifications' ? { anyOf: ['raw_materials:view' as const, 'products:view' as const, 'sales:view' as const] }
    : requirementFor(path, 'GET');
  // Only these reference-data routes intentionally require authentication alone.
  if (!requirement && !['/api/categories', '/api/units', '/api/currencies'].includes(path)) return fail(403);
  try {
    const result = await withTenantDrizzle(pilotDependencies(), token, async (database, identity) => {
      const [user] = await database.select({ role: users.role, roleKey: users.roleKey, permissions: users.permissions, active: users.isActive })
        .from(users).where(and(eq(users.id, identity.userId), eq(users.organizationId, identity.organizationId))).limit(1);
      const custom = user ? await loadCustomRolePermissions(database, user.roleKey, identity.organizationId) : undefined;
      if (!user || !user.active || (requirement && !requirement.anyOf.some((p) => hasPermission(user.role, user.permissions, p, custom)))) return { allowed: false as const };
      return { allowed: true as const, response: await handler(request, database, identity) };
    });
    if (!result) return fail(401);
    if (!result.allowed) return fail(403);
    result.response.headers.set('Cache-Control', headers['Cache-Control']);
    result.response.headers.set('Vary', headers.Vary);
    return result.response;
  } catch {
    return fail(503);
  }
}
