import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { moveStock, InventoryError } from '@/lib/inventory-service';
import { dec } from '@/lib/decimal';
import { parseSectionValue } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const itemType = body.itemType as 'raw_material' | 'product' | 'packaging';
    const itemId = body.itemId;
    if (!itemType || !itemId) {
      return NextResponse.json({ success: false, error: 'itemType و itemId مطلوبان' }, { status: 400 });
    }
    const delta = dec(body.delta ?? body.quantity ?? '0');
    if (delta === 0n) {
      return NextResponse.json({ success: false, error: 'الكمية يجب أن تكون غير صفر' }, { status: 400 });
    }
    const movementType = body.movementType || (delta > 0n ? 'manual_add' : 'adjustment');
    const result = await db.transaction(async (tx) =>
      moveStock(tx, {
        itemType,
        itemId,
        delta,
        movementType,
        referenceType: body.referenceType || 'inventory_adjust',
        referenceId: body.referenceId || itemId,
        notes: body.notes || 'تسوية/إضافة رصيد',
        organizationId: body.organizationId || null,
        createdBy: body.createdBy || null,
      })
    );
    return NextResponse.json({ success: true, data: result, message: 'تم تحديث الرصيد' });
  } catch (error) {
    if (error instanceof InventoryError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('Error adjusting inventory:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ أثناء تسوية الرصيد' }, { status: 500 });
  }
}
