import { NextRequest, NextResponse } from 'next/server';
import { and, eq, gt, inArray, lt, sql } from 'drizzle-orm';
import { db } from '@/db';
import { invoices, packaging, products, rawMaterials, users } from '@/db/schema';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import { hasPermission } from '@/lib/permissions';
import { loadCustomRolePermissions } from '@/lib/custom-role';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { getSessionFromRequest } from '@/lib/auth';
import { getLocalizedName } from '@/lib/localization';

export const dynamic = 'force-dynamic';

interface BellNotification {
  id: string;
  kind: 'low_stock' | 'overdue_debt';
  title: string;
  body: string;
  href: string;
}

const LIMIT = 15;

/** إشعارات محسوبة لحظياً: مخزون تحت الحد الأدنى + فواتير متأخرة السداد. */
export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/notifications', async (req, database, identity) => {
    if (identity) return isolatedNotifications(database, identity);
    return legacyNotifications(req);
  }, db);
}

async function isolatedNotifications(database: NodePgDatabase, identity: Readonly<TenantIdentity>) {
  const [user] = await database.select({ role: users.role, roleKey: users.roleKey, permissions: users.permissions, active: users.isActive })
    .from(users).where(and(eq(users.id, identity.userId), eq(users.organizationId, identity.organizationId))).limit(1);
  if (!user?.active) return NextResponse.json({ success: false }, { status: 403 });
  const custom = await loadCustomRolePermissions(database, user.roleKey, identity.organizationId);
  const can = (permission: 'raw_materials:view' | 'products:view' | 'sales:view') => hasPermission(user.role, user.permissions, permission, custom);
  const stockQuery = (table: typeof rawMaterials | typeof packaging | typeof products) => database
    .select({ id: table.id, name: table.name, qty: table.currentQuantity, min: table.minStock })
    .from(table).where(and(eq(table.organizationId, identity.organizationId), gt(table.minStock, '0'),
      sql`${table.currentQuantity} <= ${table.minStock}`)).limit(LIMIT);
  const [raw, pack, prod, overdue] = await Promise.all([
    can('raw_materials:view') ? stockQuery(rawMaterials) : [],
    can('products:view') ? stockQuery(packaging) : [],
    can('products:view') ? stockQuery(products) : [],
    can('sales:view') ? database.select({ id: invoices.id, number: invoices.invoiceNumber, remaining: invoices.remainingAmount })
      .from(invoices).where(and(eq(invoices.organizationId, identity.organizationId),
        inArray(invoices.status, ['confirmed', 'partially_paid']), lt(invoices.dueDate, new Date()),
        gt(invoices.remainingAmount, '0'))).limit(LIMIT) : [],
  ]);
  const items: BellNotification[] = [];
  const addStock = (rows: typeof raw, label: string, href: string, prefix: string) => {
    for (const r of rows) items.push({ id: `${prefix}:${r.id}`, kind: 'low_stock',
      title: `مخزون منخفض: ${getLocalizedName(r.name)}`,
      body: `${label} — المتاح ${Number(r.qty ?? 0)} والحد الأدنى ${Number(r.min ?? 0)}`, href });
  };
  addStock(raw, 'مادة خام', '/raw-materials', 'rm');
  addStock(pack, 'عبوة', '/packaging', 'pk');
  addStock(prod, 'منتج', '/products', 'pr');
  for (const d of overdue) items.push({ id: `inv:${d.id}`, kind: 'overdue_debt',
    title: `دين متأخر: فاتورة ${d.number}`, body: `المتبقي ${Number(d.remaining ?? 0)}`, href: '/debts' });
  return NextResponse.json({ success: true, data: items });
}

async function legacyNotifications(request: NextRequest) {
  const session = await getSessionFromRequest(request.headers);
  if (!session) return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });

  const stockQuery = (table: typeof rawMaterials | typeof packaging | typeof products) =>
    db
      .select({ id: table.id, name: table.name, qty: table.currentQuantity, min: table.minStock })
      .from(table)
      .where(and(gt(table.minStock, '0'), sql`${table.currentQuantity} <= ${table.minStock}`))
      .limit(LIMIT);

  const [raw, pack, prod, overdue] = await Promise.all([
    stockQuery(rawMaterials),
    stockQuery(packaging),
    stockQuery(products),
    db
      .select({ id: invoices.id, number: invoices.invoiceNumber, remaining: invoices.remainingAmount, due: invoices.dueDate })
      .from(invoices)
      .where(
        and(
          inArray(invoices.status, ['confirmed', 'partially_paid']),
          lt(invoices.dueDate, new Date()),
          gt(invoices.remainingAmount, '0'),
        ),
      )
      .limit(LIMIT),
  ]);

  const items: BellNotification[] = [];
  const addStock = (rows: typeof raw, label: string, href: string, prefix: string) => {
    for (const r of rows) {
      items.push({
        id: `${prefix}:${r.id}`,
        kind: 'low_stock',
        title: `مخزون منخفض: ${getLocalizedName(r.name)}`,
        body: `${label} — المتاح ${Number(r.qty ?? 0)} والحد الأدنى ${Number(r.min ?? 0)}`,
        href,
      });
    }
  };
  addStock(raw, 'مادة خام', '/raw-materials', 'rm');
  addStock(pack, 'عبوة', '/packaging', 'pk');
  addStock(prod, 'منتج', '/products', 'pr');
  for (const d of overdue) {
    items.push({
      id: `inv:${d.id}`,
      kind: 'overdue_debt',
      title: `دين متأخر: فاتورة ${d.number}`,
      body: `المتبقي ${Number(d.remaining ?? 0)}`,
      href: '/debts',
    });
  }
  return NextResponse.json({ success: true, data: items });
}
