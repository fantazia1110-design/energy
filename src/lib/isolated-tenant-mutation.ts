import 'server-only';
import { NextRequest, NextResponse } from 'next/server';
import { and, eq, isNull, or } from 'drizzle-orm';
import { createHash } from 'node:crypto';
import { claim, complete, IdempotencyConflictError, isValidKey } from '@/lib/idempotency';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { auditLogs, users, customers, suppliers, products, rawMaterials, categories, units, warehouses, formulas, packaging } from '@/db/schema';
import { checkLoginOrigin } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';
import { loadCustomRolePermissions } from '@/lib/custom-role';
import { requirementFor } from '@/lib/permission-routes';
import { pilotDependencies } from '@/lib/tenant-pilot-server';
import { withTenantDrizzle, type TenantIdentity } from '@/saas/tenant-drizzle.mjs';

const headers = { 'Cache-Control': 'private, no-store', Vary: 'Authorization' };
const fail = (status: number) => NextResponse.json({ success: false }, { status, headers });
class RejectedResponse extends Error {
  constructor(readonly response: NextResponse) { super('REQUEST_REJECTED'); }
}

/** Explicitly migrated writes only; an error response rolls the transaction back. */
export async function isolatedTenantMutation(
  request: NextRequest,
  path: '/api/customers' | '/api/suppliers' | '/api/raw-materials' | '/api/products' | '/api/formulas' | '/api/invoices' | '/api/expenses' | '/api/warehouses' | '/api/warehouse-sections' | '/api/price-lists' | '/api/purchase-orders' | '/api/goods-receipts' | '/api/purchase-returns' | '/api/cheques' | '/api/eta/documents',
  entityId: string | null,
  handler: (request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) => Promise<NextResponse>,
  legacyDatabase: NodePgDatabase,
): Promise<NextResponse> {
  if (process.env.BRAVO_TENANT_ROUTING_REQUIRED !== '1') return handler(request, legacyDatabase, null);
  if (process.env.BRAVO_SAAS_MODE !== '1' || process.env.BRAVO_TENANT_PILOT_API !== '1') return fail(503);
  if (!['POST', 'PUT', 'DELETE'].includes(request.method) || !checkLoginOrigin(request.headers) || request.headers.get('x-bravo-tenant-request') !== '1') return fail(403);
  const token = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.get('authorization') ?? '')?.[1];
  if (!token) return fail(401);
  const requirement = requirementFor(path, request.method);
  if (!requirement) return fail(403);
  let keyedBody: unknown;
  const keyedScope = request.method === 'POST' && path === '/api/expenses' ? 'expense.create'
    : request.method === 'POST' && path === '/api/purchase-orders' ? 'purchase_order.create'
    : request.method === 'POST' && path === '/api/goods-receipts' ? 'goods_receipt.create' : null;
  const keyedRequest = keyedScope ? request.headers.get('idempotency-key') : null;
  if (keyedScope) {
    if (!isValidKey(keyedRequest)) return fail(400);
    try { keyedBody = await request.clone().json(); } catch { return fail(400); }
    if (!keyedBody || typeof keyedBody !== 'object' || Array.isArray(keyedBody)) return fail(400);
  }
  try {
    const result = await withTenantDrizzle(pilotDependencies(), token, async (database, identity) => {
      const [user] = await database.select({ role: users.role, roleKey: users.roleKey, permissions: users.permissions, active: users.isActive })
        .from(users).where(and(eq(users.id, identity.userId), eq(users.organizationId, identity.organizationId))).limit(1);
      const custom = user ? await loadCustomRolePermissions(database, user.roleKey, identity.organizationId) : undefined;
      if (!user || !user.active || !requirement.anyOf.some((permission) => hasPermission(user.role, user.permissions, permission, custom))) return { allowed: false as const };
      const response = await database.transaction(async (tx) => {
        // Lock and check target ownership before invoking legacy update/delete handlers.
        // Null ownership is retained only for compatibility with old tenant data.
        let targetSection: string | null = null;
        if (entityId && ['PUT', 'DELETE'].includes(request.method)) {
          const table = path === '/api/customers' ? customers : path === '/api/suppliers' ? suppliers
            : path === '/api/products' ? products : path === '/api/raw-materials' ? rawMaterials : path === '/api/formulas' ? formulas : null;
          if (table) {
            const [target] = await tx.select({ id: table.id, section: table.section }).from(table)
              .where(and(eq(table.id, entityId), or(eq(table.organizationId, identity.organizationId), isNull(table.organizationId))))
              .for('update').limit(1);
            if (!target) throw new RejectedResponse(fail(404));
            targetSection = target.section;
          }
        }
        if (path === '/api/suppliers' && request.method === 'PUT') {
          let body: unknown;
          try { body = await request.clone().json(); } catch { throw new RejectedResponse(fail(400)); }
          if (!body || typeof body !== 'object' || Array.isArray(body)) throw new RejectedResponse(fail(400));
          if ('balance' in body) throw new RejectedResponse(NextResponse.json({ success: false, error: 'تعديل رصيد المورد مباشرة غير متاح في وضع العزل' }, { status: 409 }));
        }
        if ((path === '/api/raw-materials' || path === '/api/products') && ['POST', 'PUT'].includes(request.method)) {
          let input: Record<string, unknown>;
          try {
            const body: unknown = await request.clone().json();
            if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('invalid body');
            input = body as Record<string, unknown>;
          } catch { throw new RejectedResponse(fail(400)); }
          // A version has no organization column; keep it closed until its parent/version
          // association can be validated consistently on create and update.
          if (input.formulaVersionId) throw new RejectedResponse(fail(409));
          if (request.method === 'POST' && input.currentQuantity != null && input.currentQuantity !== '') {
            const quantity = String(input.currentQuantity);
            if (!/^\d{1,10}(?:\.\d{1,4})?$/.test(quantity)) throw new RejectedResponse(fail(400));
            if (Number(quantity) > 0 && !input.warehouseId) throw new RejectedResponse(fail(400));
          }
          const checks = path === '/api/raw-materials'
            ? [['categoryId', categories], ['supplierId', suppliers], ['unitId', units], ['warehouseId', warehouses]] as const
            : [['categoryId', categories], ['formulaId', formulas], ['unitId', units], ['packageUnitId', units], ['packagingId', packaging], ['warehouseId', warehouses]] as const;
          const section = request.method === 'POST' ? input.section : targetSection;
          for (const [field, table] of checks) {
            const value = input[field];
            if (value === undefined || value === null || value === '') continue;
            if (typeof value !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) throw new RejectedResponse(fail(400));
            const sectionCondition = 'section' in table && typeof section === 'string'
              ? or(eq(table.section, section), isNull(table.section)) : undefined;
            const activeCondition = 'isActive' in table ? eq(table.isActive, true) : undefined;
            const [ref] = await tx.select({ id: table.id }).from(table)
              .where(and(eq(table.id, value), or(eq(table.organizationId, identity.organizationId), isNull(table.organizationId)), sectionCondition, activeCondition))
              .for('share').limit(1);
            if (!ref) throw new RejectedResponse(fail(404));
          }
        }
        if (path === '/api/formulas' && ['POST', 'PUT'].includes(request.method)) {
          let input: Record<string, unknown>;
          try {
            const body: unknown = await request.clone().json();
            if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('invalid body');
            input = body as Record<string, unknown>;
          } catch { throw new RejectedResponse(fail(400)); }
          const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
          const isUuid = (id: unknown): id is string => typeof id === 'string' && uuid.test(id);
          const numeric = (v: unknown) => /^\d{1,9}(?:\.\d{1,6})?$/.test(String(v));
          if (!['detergents', 'cosmetics', 'perfumes'].includes(String(input.section)) ||
            (request.method === 'PUT' && targetSection && input.section !== targetSection) ||
            !isUuid(input.batchUnitId) || !numeric(input.baseBatchSize) ||
            !Array.isArray(input.ingredients) || input.ingredients.length === 0 || input.ingredients.length > 500 ||
            (input.steps !== undefined && (!Array.isArray(input.steps) || input.steps.length > 500))) throw new RejectedResponse(fail(400));
          const ingredients = input.ingredients as Array<Record<string, unknown>>;
          if (ingredients.some(item => !item || typeof item !== 'object' || Array.isArray(item) ||
            !isUuid(item.rawMaterialId || item.materialId) || !numeric(item.percentage) || (item.unitId && !isUuid(item.unitId)))) throw new RejectedResponse(fail(400));
          const unitIds = [...new Set([input.batchUnitId, ...ingredients.map(item => item.unitId).filter(Boolean)])].sort();
          for (const id of unitIds) {
            if (!isUuid(id)) throw new RejectedResponse(fail(400));
            const [unit] = await tx.select({ id: units.id }).from(units)
              .where(and(eq(units.id, id), or(eq(units.organizationId, identity.organizationId), isNull(units.organizationId)))).for('share').limit(1);
            if (!unit) throw new RejectedResponse(fail(400));
          }
          for (const id of [...new Set(ingredients.map(item => String(item.rawMaterialId || item.materialId)))].sort()) {
            const [material] = await tx.select({ id: rawMaterials.id }).from(rawMaterials)
              .where(and(eq(rawMaterials.id, id), eq(rawMaterials.isActive, true),
                or(eq(rawMaterials.organizationId, identity.organizationId), isNull(rawMaterials.organizationId)),
                or(eq(rawMaterials.section, String(input.section)), isNull(rawMaterials.section)))).for('share').limit(1);
            if (!material) throw new RejectedResponse(fail(400));
          }
          if (input.categoryId) {
            if (!isUuid(input.categoryId)) throw new RejectedResponse(fail(400));
            const [category] = await tx.select({ id: categories.id }).from(categories)
              .where(and(eq(categories.id, input.categoryId), eq(categories.type, 'formula'), eq(categories.isActive, true),
                or(eq(categories.organizationId, identity.organizationId), isNull(categories.organizationId)),
                or(eq(categories.section, String(input.section)), isNull(categories.section)))).for('share').limit(1);
            if (!category) throw new RejectedResponse(fail(400));
          }
        }
        if (keyedScope && keyedRequest) {
          const canonical = JSON.stringify({ userId: identity.userId, body: keyedBody }, (_key, value: unknown) =>
            value && typeof value === 'object' && !Array.isArray(value)
              ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b))) : value);
          const result = await claim(tx, { scope: keyedScope, key: keyedRequest, organizationId: identity.organizationId,
            requestHash: createHash('sha256').update(canonical).digest('hex') });
          if (!result.claimed) {
            if (result.status !== 'done' || !result.resultId) throw new Error('Request still pending');
            return NextResponse.json({ success: true, duplicated: true, data: { id: result.resultId } });
          }
        }
        const response = await handler(request, tx as unknown as NodePgDatabase, identity);
        if (!response.ok) throw new RejectedResponse(response);
        let id = entityId;
        if (request.method === 'POST') {
          const body = await response.clone().json() as { duplicated?: unknown; data?: { id?: unknown; invoiceId?: unknown } };
          const duplicated = path === '/api/invoices' && body.duplicated === true;
          const value = duplicated ? body.data?.invoiceId : body.data?.id;
          if (typeof value !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) throw new Error('Missing created record ID');
          if (duplicated) return response;
          id = value;
        }
        if (keyedScope && keyedRequest && id) await complete(tx, { scope: keyedScope, key: keyedRequest, resultId: id });
        await tx.insert(auditLogs).values({
          organizationId: identity.organizationId, userId: identity.userId,
          action: request.method === 'POST' ? path === '/api/invoices' ? 'sell' : path === '/api/goods-receipts' ? 'receive' : 'create' : request.method === 'PUT' ? 'update' : path === '/api/formulas' ? 'archive' : 'delete',
          entityType: ({ '/api/customers': 'customer', '/api/suppliers': 'supplier', '/api/raw-materials': 'raw_material', '/api/products': 'product', '/api/formulas': 'formula', '/api/invoices': 'invoice', '/api/expenses': 'expense', '/api/warehouses': 'warehouse', '/api/warehouse-sections': 'warehouse', '/api/price-lists': 'price_list', '/api/purchase-orders': 'purchase_order', '/api/goods-receipts': 'goods_receipt', '/api/purchase-returns': 'purchase_return', '/api/cheques': 'cheque', '/api/eta/documents': 'eta_document' } as const)[path], entityId: id,
        });
        return response;
      });
      return { allowed: true as const, response };
    });
    if (!result) return fail(401);
    if (!result.allowed) return fail(403);
    result.response.headers.set('Cache-Control', headers['Cache-Control']);
    result.response.headers.set('Vary', headers.Vary);
    return result.response;
  } catch (error) {
    if (error instanceof IdempotencyConflictError) return fail(409);
    if (error instanceof RejectedResponse) {
      error.response.headers.set('Cache-Control', headers['Cache-Control']);
      error.response.headers.set('Vary', headers.Vary);
      return error.response;
    }
    return fail(503);
  }
}
