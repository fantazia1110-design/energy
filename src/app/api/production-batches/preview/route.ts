import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { dec, gt } from '@/lib/decimal';
import { previewBatchPlan, ProductionError, serializePlanResponse } from '@/lib/production-service';
import { InventoryError } from '@/lib/inventory-service';
import { UnitConversionError } from '@/lib/units-server';

export const dynamic = 'force-dynamic';

/**
 * معاينة خطة الإنتاج (تفكيك BOM + فحص التوفر + التكلفة + النواقص)
 * قبل إنشاء أمر التصنيع — لا تحفظ أي بيانات.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { productId, plannedQuantity, formulaVersionId, excludedPackagingIds, reservedPackagingIds } = body;

    if (!productId) {
      return NextResponse.json({ success: false, error: 'المنتج مطلوب' }, { status: 400 });
    }

    const qty = dec(plannedQuantity ?? '0');
    if (!gt(qty, 0)) {
      return NextResponse.json(
        { success: false, error: 'الكمية المخططة يجب أن تكون أكبر من صفر' },
        { status: 400 }
      );
    }

    const plan = await db.transaction(async (tx) =>
      previewBatchPlan(tx, {
        productId,
        plannedQuantity: qty,
        quantityUnitId:body.quantityUnitId || null,
          selectedPackagingId:body.selectedPackagingId || null,
          packagingWarehouseId:body.packagingWarehouseId || null,
          pieceSize:body.pieceSize,
          pieceUnitId:body.pieceUnitId,
        formulaVersionId: formulaVersionId || null,
        excludedPackagingIds: Array.isArray(excludedPackagingIds) ? excludedPackagingIds : [],
        reservedPackagingIds: Array.isArray(reservedPackagingIds) ? reservedPackagingIds : [],
      })
    );

    return NextResponse.json({ success: true, data: serializePlanResponse(plan) });
  } catch (error) {
    if (error instanceof ProductionError) {
      return NextResponse.json(
        { success: false, error: error.message, details: error.details },
        { status: error.status }
      );
    }
    if (error instanceof InventoryError || error instanceof UnitConversionError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('Error previewing production plan:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء حساب خطة الإنتاج' },
      { status: 500 }
    );
  }
}
