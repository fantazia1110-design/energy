import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { inventoryMovements, products, rawMaterials } from '@/db/schema';
import { moveStock, InventoryError, type MoveStockParams } from '@/lib/inventory-service';
import { toNumber } from '@/lib/decimal';
import { eq, desc, and, type SQL } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

export const dynamic = 'force-dynamic';

const ADD_TYPES = new Set(['purchase', 'manual_add', 'return']);
const SUBTRACT_TYPES = new Set([
  'sale',
  'damaged',
  'expired',
  'transfer',
  'production_consumption',
]);

// جلب حركات المخزون
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const itemType = searchParams.get('itemType');
    const itemId = searchParams.get('itemId');
    const limit = Math.min(parseInt(searchParams.get('limit') || '200', 10) || 200, 500);

    const conditions: SQL[] = [];
    if (itemType) conditions.push(eq(inventoryMovements.itemType, itemType));
    if (itemId) conditions.push(eq(inventoryMovements.itemId, itemId));

    const rows = await db
      .select({
        id: inventoryMovements.id,
        itemType: inventoryMovements.itemType,
        itemId: inventoryMovements.itemId,
        movementType: inventoryMovements.movementType,
        quantity: inventoryMovements.quantity,
        quantityBefore: inventoryMovements.quantityBefore,
        quantityAfter: inventoryMovements.quantityAfter,
        notes: inventoryMovements.notes,
        referenceType: inventoryMovements.referenceType,
        referenceId: inventoryMovements.referenceId,
        createdAt: inventoryMovements.createdAt,
        productName: products.name,
        rawMaterialName: rawMaterials.name,
      })
      .from(inventoryMovements)
      .leftJoin(products, eq(inventoryMovements.itemId, products.id))
      .leftJoin(rawMaterials, eq(inventoryMovements.itemId, rawMaterials.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(inventoryMovements.createdAt))
      .limit(limit);

    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching inventory movements:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب حركات المخزون' },
      { status: 500 }
    );
  }
}

// إضافة حركة مخزون وتحديث رصيد المنتج أو المادة الخام
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const itemType = String(body.itemType || '');
    const itemId = String(body.itemId || '');
    const movementType = String(body.movementType || '');
    const quantity = Number(body.quantity);

    if (!['product', 'raw_material'].includes(itemType)) {
      return NextResponse.json(
        { success: false, error: 'نوع العنصر يجب أن يكون product أو raw_material' },
        { status: 400 }
      );
    }
    if (!itemId) {
      return NextResponse.json(
        { success: false, error: 'العنصر مطلوب' },
        { status: 400 }
      );
    }
    if (!Number.isFinite(quantity) || quantity === 0) {
      return NextResponse.json(
        { success: false, error: 'الكمية مطلوبة ويجب ألا تكون صفراً' },
        { status: 400 }
      );
    }
    if (
      !ADD_TYPES.has(movementType) &&
      !SUBTRACT_TYPES.has(movementType) &&
      movementType !== 'adjustment'
    ) {
      return NextResponse.json(
        { success: false, error: 'نوع الحركة غير صالح' },
        { status: 400 }
      );
    }

    const result = await db.transaction(async (tx) => {
      // moveStock يقفل الصف ويرفض السالب ويسجّل الحركة ويُنسبها للمستودع المختار
      // (سابقًا: تحديث مباشر بلا warehouse_stocks ولا warehouse_id على الحركة).
      try {
        const snap = await moveStock(tx, {
          itemType: itemType as 'product' | 'raw_material',
          itemId,
          delta: SUBTRACT_TYPES.has(movementType) ? -Math.abs(quantity) : quantity,
          movementType: movementType as MoveStockParams['movementType'],
          referenceType: 'manual',
          warehouseId: typeof body.warehouseId === 'string' && body.warehouseId.trim() ? body.warehouseId.trim() : null,
          notes: body.notes,
        });
        const after = toNumber(snap.current);
        const before = after - (SUBTRACT_TYPES.has(movementType) ? -Math.abs(quantity) : quantity);
        return { before, after };
      } catch (e) {
        if (e instanceof InventoryError) {
          const msg = e.message || '';
          if (msg.includes('غير موجود')) throw new Error('NOT_FOUND');
          if (msg.includes('غير كافٍ')) throw new Error('NEGATIVE_STOCK');
          throw new Error(`INVENTORY:${msg}`);
        }
        throw e;
      }
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: 'تم تسجيل حركة المخزون',
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_FOUND') {
      return NextResponse.json(
        { success: false, error: 'العنصر غير موجود' },
        { status: 404 }
      );
    }
    if (error instanceof Error && error.message === 'NEGATIVE_STOCK') {
      return NextResponse.json(
        { success: false, error: 'الكمية المتاحة لا تكفي لهذه الحركة' },
        { status: 400 }
      );
    }
    if (error instanceof Error && error.message.startsWith('INVENTORY:')) {
      return NextResponse.json(
        { success: false, error: error.message.slice('INVENTORY:'.length) },
        { status: 400 }
      );
    }
    console.error('Error creating inventory movement:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تسجيل حركة المخزون' },
      { status: 500 }
    );
  }
}
