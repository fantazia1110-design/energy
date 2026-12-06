import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { parseSectionValue } from '@/lib/api-section';
import {
  listGoodsReceipts,
  receiveGoods,
  PurchaseError,
  type ReceiveGoodsParams,
} from '@/lib/purchasing-service';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const data = await listGoodsReceipts(db, {
      supplierId: sp.get('supplier'),
      poId: sp.get('po'),
      section: parseSectionValue(sp.get('section')),
      limit: sp.get('limit') ? Math.min(500, Math.max(1, parseInt(sp.get('limit') as string, 10) || 100)) : undefined,
    });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching goods receipts:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب إذونات الاستلام' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const params: ReceiveGoodsParams = {
      supplierId: body.supplierId,
      poId: body.poId,
      section: parseSectionValue(body.section),
      receiptDate: body.receiptDate,
      isCredit: Boolean(body.isCredit),
      notes: body.notes,
      organizationId: body.organizationId,
      createdBy: body.createdBy,
      warehouseId: body.warehouseId || null,
      lines: Array.isArray(body.lines) ? body.lines : [],
    };

    const result = await db.transaction(async (tx) => {
      const received = await receiveGoods(tx, params);
      await recordAudit(tx, {
        userId: params.createdBy ?? null,
        organizationId: params.organizationId ?? null,
        action: 'receive',
        entityType: 'goods_receipt',
        entityId: received.receipt.id,
        newData: {
          grnNumber: received.receipt.grnNumber,
          poId: received.receipt.poId,
          total: received.receipt.total,
          isCredit: received.receipt.isCredit,
        },
        ...requestAuditContext(request),
      });
      return received;
    });

    return NextResponse.json({
      success: true,
      data: result.receipt,
      total: result.total.toString(),
      message: 'تم تسجيل الاستلام وتحديث المخزون',
    });
  } catch (error) {
    if (error instanceof PurchaseError) {
      return NextResponse.json(
        { success: false, error: error.message, details: error.details },
        { status: error.status }
      );
    }
    console.error('Error receiving goods:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تسجيل الاستلام' },
      { status: 500 }
    );
  }
}
