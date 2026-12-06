import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { organizations } from '@/db/schema';
import { eq } from 'drizzle-orm';
import {
  approvePurchaseOrder,
  cancelPurchaseOrder,
  getPurchaseOrder,
  PurchaseError,
} from '@/lib/purchasing-service';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const data = await getPurchaseOrder(db, id);
    /* بيانات الشركة — للمستند المشترك (يعرضها نفس شكل صفحة الطباعة) */
    const [org] = data.organizationId
      ? await db.select().from(organizations).where(eq(organizations.id, data.organizationId)).limit(1)
      : await db.select().from(organizations).limit(1);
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
  try {
    const { id } = await params;
    const body = await request.json();
    const action = body.action || (body.status === 'approved' ? 'approve' : body.status === 'cancelled' ? 'cancel' : null);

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
