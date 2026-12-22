import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import { isolatedTenantMutation } from '@/lib/isolated-tenant-mutation';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { organizations, purchaseOrders } from '@/db/schema';
import { eq } from 'drizzle-orm';
import {
  approvePurchaseOrder,
  cancelPurchaseOrder,
  getPurchaseOrder,
  transitionTenantPurchaseOrder,
  PurchaseError,
} from '@/lib/purchasing-service';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';
import { requestedSection, invalidSectionParam, sectionGuardFails, isSectionMove, SECTION_MOVE_ERROR } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return isolatedTenantRead(_request, '/api/purchase-orders', (req, database, identity) => readDetail(req, { params }, database, identity), db);
}

async function readDetail(_request: NextRequest, { params }: { params: Promise<{ id: string }> }, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const { id } = await params;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return NextResponse.json({ success: false }, { status: 400 });
    const data = await getPurchaseOrder(database, id, identity?.organizationId);
    if (sectionGuardFails((data as { section?: string | null }).section, requestedSection(_request))) {
      return NextResponse.json({ success: false, error: 'أمر الشراء غير موجود' }, { status: 404 });
    }
    /* بيانات الشركة — للمستند المشترك (يعرضها نفس شكل صفحة الطباعة) */
    const [org] = data.organizationId
      ? await database.select().from(organizations).where(eq(organizations.id, data.organizationId)).limit(1)
      : await database.select().from(organizations).where(identity ? eq(organizations.id, identity.organizationId) : undefined).limit(1);
    return NextResponse.json({
      success: true,
      data: {
        ...data,
        organization: org
          ? { id: org.id, name: org.name, address: org.address ?? null, phone: org.phone ?? null, email: org.email ?? null, taxNumber: org.taxNumber ?? null }
          : null,
      },
    });
  } catch (error) {
    if (error instanceof PurchaseError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error('Error fetching purchase order:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب أمر الشراء' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return NextResponse.json({ success: false }, { status: 400 });
  return isolatedTenantMutation(request, '/api/purchase-orders', id, (req, database, identity) => updateOne(req, id, database, identity), db);
}

async function updateOne(request: NextRequest, id: string, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const body = await request.json();
    const [existingPo] = await database.select({ section: purchaseOrders.section }).from(purchaseOrders).where(eq(purchaseOrders.id, id)).limit(1);
    if (!existingPo || sectionGuardFails(existingPo.section, requestedSection(request))) {
      return NextResponse.json({ success: false, error: 'أمر الشراء غير موجود' }, { status: 404 });
    }
    if (isSectionMove(existingPo.section, body.section)) {
      return NextResponse.json({ success: false, error: SECTION_MOVE_ERROR }, { status: 400 });
    }
    const action = body.action || (body.status === 'approved' ? 'approve' : body.status === 'cancelled' ? 'cancel' : null);
    if (identity) {
      if (action !== 'approve' && action !== 'cancel') return NextResponse.json({ success: false, error: 'عملية غير معروفة' }, { status: 400 });
      const result = await transitionTenantPurchaseOrder(database, id, identity.organizationId, action);
      return NextResponse.json({ success: true, data: result });
    }

    if (action === 'approve') {
      const result = await db.transaction(async (tx) => {
        const po = await approvePurchaseOrder(tx, id);
        await recordAudit(tx, {
          action: 'approve',
          entityType: 'purchase_order',
          entityId: id,
          newData: { status: po.status },
          ...requestAuditContext(request),
        });
        return po;
      });
      return NextResponse.json({ success: true, data: result, message: 'تم اعتماد أمر الشراء' });
    }

    if (action === 'cancel') {
      const result = await db.transaction(async (tx) => {
        const po = await cancelPurchaseOrder(tx, id);
        await recordAudit(tx, {
          action: 'cancel',
          entityType: 'purchase_order',
          entityId: id,
          newData: { status: po.status },
          ...requestAuditContext(request),
        });
        return po;
      });
      return NextResponse.json({ success: true, data: result, message: 'تم إلغاء أمر الشراء' });
    }

    return NextResponse.json({ success: false, error: 'عملية غير معروفة' }, { status: 400 });
  } catch (error) {
    if (error instanceof PurchaseError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error('Error updating purchase order:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تحديث أمر الشراء' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const [existingPo] = await db.select({ section: purchaseOrders.section }).from(purchaseOrders).where(eq(purchaseOrders.id, id)).limit(1);
    if (!existingPo || sectionGuardFails(existingPo.section, requestedSection(request))) {
      return NextResponse.json({ success: false, error: 'أمر الشراء غير موجود' }, { status: 404 });
    }
    const result = await db.transaction(async (tx) => {
      const po = await cancelPurchaseOrder(tx, id);
      await recordAudit(tx, {
        action: 'cancel',
        entityType: 'purchase_order',
        entityId: id,
        newData: { status: po.status },
        ...requestAuditContext(request),
      });
      return po;
    });
    return NextResponse.json({ success: true, data: result, message: 'تم إلغاء أمر الشراء' });
  } catch (error) {
    if (error instanceof PurchaseError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error('Error cancelling purchase order:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إلغاء أمر الشراء' },
      { status: 500 }
    );
  }
}
