import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { parseSectionValue } from '@/lib/api-section';
import {
  createPurchaseOrder,
  listPurchaseOrders,
  PurchaseError,
  type CreatePurchaseOrderParams,
} from '@/lib/purchasing-service';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const data = await listPurchaseOrders(db, {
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
  try {
    const body = await request.json();
    const params: CreatePurchaseOrderParams = {
      supplierId: body.supplierId,
      section: parseSectionValue(body.section),
      orderDate: body.orderDate,
      expectedDate: body.expectedDate,
      discountAmount: body.discountAmount,
      taxAmount: body.taxAmount,
      notes: body.notes,
      poNumber: body.poNumber,
      organizationId: body.organizationId,
      createdBy: body.createdBy,
      // Phase 1d: تثبيت عملة الأمر (اختيارية — الافتراضي من isDefault).
      currencyCode: body.currencyCode,
      lines: Array.isArray(body.lines) ? body.lines : [],
    };

    const po = await db.transaction(async (tx) => {
      const created = await createPurchaseOrder(tx, params);
      await recordAudit(tx, {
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
