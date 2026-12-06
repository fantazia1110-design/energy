import { NextRequest, NextResponse } from 'next/server';
import { and, gt, inArray, lt, sql } from 'drizzle-orm';
import { db } from '@/db';
import { invoices, packaging, products, rawMaterials } from '@/db/schema';
import { getSessionFromRequest } from '@/lib/auth';
import { getLocalizedName } from '@/lib/localization';

export const dynamic = 'force-dynamic';

export interface BellNotification {
  id: string;
  kind: 'low_stock' | 'overdue_debt';
  title: string;
  body: string;
  href: string;
}

const LIMIT = 15;

/** إشعارات محسوبة لحظياً: مخزون تحت الحد الأدنى + فواتير متأخرة السداد. */
export async function GET(request: NextRequest) {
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
