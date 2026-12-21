import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import { isolatedTenantMutation } from '@/lib/isolated-tenant-mutation';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { parseSectionValue } from '@/lib/api-section';
import {
  createPurchaseOrder,
  validateTenantPurchaseOrder,
  listPurchaseOrders,
  PurchaseError,
  type CreatePurchaseOrderParams,
} from '@/lib/purchasing-service';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/purchase-orders', readList, db);
}

async function readList(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const sp = request.nextUrl.searchParams;
    const data = await listPurchaseOrders(database, {
      ...(identity && { organizationId: identity.organizationId }),
      supplierId: sp.get('supplier'),
      status: sp.get('status'),
      section: parseSectionValue(sp.get('section')),
      limit: sp.get('limit') ? Math.min(500, Math.max(1, parseInt(sp.get('limit') as string, 10) || 100)) : undefined,
    });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching purchase orders:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب أوامر الشراء' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  return isolatedTenantMutation(request, '/api/purchase-orders', null, createOne, db);
}

async function createOne(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const body = await request.json();
    const params: CreatePurchaseOrderParams = {
      supplierId: body.supplierId,
      section: parseSectionValue(body.section),
      orderDate: body.orderDate,
      expectedDate: body.expectedDate,
      discountAmount: body.discountAmount,
      taxAmount: body.taxAmount,
      shippingAmount: body.shippingAmount,
      customsAmount: body.customsAmount,
      notes: body.notes,
      poNumber: body.poNumber,
      organizationId: identity ? identity.organizationId : body.organizationId,
      createdBy: identity ? identity.userId : body.createdBy,
      // Phase 1d: تثبيت عملة الأمر (اختيارية — الافتراضي من isDefault).
      currencyCode: body.currencyCode,
      lines: Array.isArray(body.lines) ? body.lines : [],
    };

    const po = await database.transaction(async (tx) => {
      if (identity) await validateTenantPurchaseOrder(tx, params, identity.organizationId);
      const created = await createPurchaseOrder(tx, params);
      if (!identity) await recordAudit(tx, {
        userId: params.createdBy ?? null,
        organizationId: params.organizationId ?? null,
        action: 'create',
        entityType: 'purchase_order',
        entityId: created.id,
        newData: { poNumber: created.poNumber, total: created.total, supplierId: created.supplierId },
        ...requestAuditContext(request),
      });
      return created;
    });

    return NextResponse.json({ success: true, data: po, message: 'تم إنشاء أمر الشراء' });
  } catch (error) {
    if (error instanceof PurchaseError) {
      return NextResponse.json(
        { success: false, error: error.message, details: error.details },
        { status: error.status }
      );
    }
    console.error('Error creating purchase order:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إنشاء أمر الشراء' },
      { status: 500 }
    );
  }
}
