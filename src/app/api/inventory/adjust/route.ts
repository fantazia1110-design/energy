import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { rawMaterials, packagingItems, products } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { moveStock, InventoryError } from '@/lib/inventory-service';
import { dec, gt, toFixed } from '@/lib/decimal';
import { movingAverageCost, openingUnitCost } from '@/lib/costing-integrity';

export const dynamic = 'force-dynamic';

const TABLES = {
  raw_material: rawMaterials,
  packaging: packagingItems,
  product: products,
} as const;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const itemType = body.itemType as 'raw_material' | 'product' | 'packaging';
    const itemId = body.itemId;
    if (!itemType || !TABLES[itemType] || !itemId) {
      return NextResponse.json({ success: false, error: 'itemType و itemId مطلوبان' }, { status: 400 });
    }
    const delta = dec(body.delta ?? body.quantity ?? '0');
    if (delta === 0n) {
      return NextResponse.json({ success: false, error: 'الكمية يجب أن تكون غير صفر' }, { status: 400 });
    }
    const movementType = body.movementType || (delta > 0n ? 'manual_add' : 'adjustment');
    const table = TABLES[itemType];
    const result = await db.transaction(async (tx) => {
      // Opening/manual additions carry a cost into the moving average:
      // explicit unitCost, else current price/production cost, else existing avg.
      const [item] = await tx.select().from(table).where(eq(table.id, itemId)).for('update').limit(1);
      if (!item) throw new InventoryError('الصنف غير موجود');
      const moved = await moveStock(tx, {
        itemType,
        itemId,
        delta,
        movementType,
        referenceType: body.referenceType || 'inventory_adjust',
        referenceId: body.referenceId || itemId,
        warehouseId: body.warehouseId || null,
        notes: body.notes || 'تسوية/إضافة رصيد',
        organizationId: body.organizationId || null,
        createdBy: body.createdBy || null,
      });
      if (gt(delta, 0)) {
        const price = (item as { currentPrice?: string; productionCost?: string; purchasePrice?: string }).currentPrice
          ?? (item as { productionCost?: string }).productionCost
          ?? (item as { purchasePrice?: string }).purchasePrice;
        const unitCost = openingUnitCost({
          explicitCost: body.unitCost ?? body.avgCost,
          currentPrice: price,
          existingAvg: item.avgCost,
        });
        const newAvg = movingAverageCost(dec(item.currentQuantity), dec(item.avgCost), delta, unitCost);
        await tx.update(table).set({ avgCost: toFixed(newAvg, 6), updatedAt: new Date() }).where(eq(table.id, itemId));
      }
      return moved;
    });
    return NextResponse.json({ success: true, data: result, message: 'تم تحديث الرصيد' });
  } catch (error) {
    if (error instanceof InventoryError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('Error adjusting inventory:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ أثناء تسوية الرصيد' }, { status: 500 });
  }
}
