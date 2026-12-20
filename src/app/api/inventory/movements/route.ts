import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { inventoryMovements, products, rawMaterials, warehouses } from '@/db/schema';
import { parseSectionValue } from '@/lib/api-section';
import { moveStock, InventoryError, type MoveStockParams } from '@/lib/inventory-service';
import { toNumber, dec, sub, lt } from '@/lib/decimal';
import { eq, desc, and, or, isNull, count, type SQL } from 'drizzle-orm';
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
  return isolatedTenantRead(request, '/api/inventory/movements', readMovements, db);
}

async function readMovements(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const itemType = searchParams.get('itemType');
    const itemId = searchParams.get('itemId');
    const rawLimit = searchParams.get('limit');
    const rawSection = searchParams.get('section');
    const section = parseSectionValue(rawSection);
    if (rawSection && !section) return NextResponse.json({ success: false, error: 'القسم غير صالح' }, { status: 400 });
    if (identity && ((itemId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(itemId)) ||
      (itemType && !['product', 'raw_material'].includes(itemType)) || (rawLimit && (!/^\d{1,3}$/.test(rawLimit) || Number(rawLimit) < 1)))) {
      return NextResponse.json({ success: false, error: 'مرشحات حركة المخزون غير صالحة' }, { status: 400 });
    }
    const limit = Math.min(parseInt(rawLimit || '500', 10) || 500, 500);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [];
    if (identity) {
      // Do not expose unowned movements or references to another organization.
      conditions.push(eq(inventoryMovements.organizationId, identity.organizationId));
      conditions.push(or(
        and(eq(inventoryMovements.itemType, 'product'), eq(products.id, inventoryMovements.itemId), or(eq(products.organizationId, identity.organizationId), isNull(products.organizationId))),
        and(eq(inventoryMovements.itemType, 'raw_material'), eq(rawMaterials.id, inventoryMovements.itemId), or(eq(rawMaterials.organizationId, identity.organizationId), isNull(rawMaterials.organizationId))),
      )!);
    }
    if (section) conditions.push(or(
      and(eq(inventoryMovements.itemType, 'product'), eq(products.section, section)),
      and(eq(inventoryMovements.itemType, 'raw_material'), eq(rawMaterials.section, section)),
    )!);
    if (itemType) conditions.push(eq(inventoryMovements.itemType, itemType));
    if (itemId) conditions.push(eq(inventoryMovements.itemId, itemId));

    const rows = await database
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
      .leftJoin(products, identity ? and(eq(inventoryMovements.itemId, products.id), eq(inventoryMovements.itemType, 'product'), or(eq(products.organizationId, identity.organizationId), isNull(products.organizationId))) : eq(inventoryMovements.itemId, products.id))
      .leftJoin(rawMaterials, identity ? and(eq(inventoryMovements.itemId, rawMaterials.id), eq(inventoryMovements.itemType, 'raw_material'), or(eq(rawMaterials.organizationId, identity.organizationId), isNull(rawMaterials.organizationId))) : eq(inventoryMovements.itemId, rawMaterials.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(inventoryMovements.createdAt))
      .limit(limit)
      .offset(offset);

    const [totalRow] = await database
      .select({ total: count() })
      .from(inventoryMovements)
      .leftJoin(products, identity ? and(eq(inventoryMovements.itemId, products.id), eq(inventoryMovements.itemType, 'product'), or(eq(products.organizationId, identity.organizationId), isNull(products.organizationId))) : eq(inventoryMovements.itemId, products.id))
      .leftJoin(rawMaterials, identity ? and(eq(inventoryMovements.itemId, rawMaterials.id), eq(inventoryMovements.itemType, 'raw_material'), or(eq(rawMaterials.organizationId, identity.organizationId), isNull(rawMaterials.organizationId))) : eq(inventoryMovements.itemId, rawMaterials.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined);
    const total = Number(totalRow?.total ?? rows.length);

    return NextResponse.json({ success: true, data: rows, pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } });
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
  if (process.env.BRAVO_TENANT_ROUTING_REQUIRED === '1') return NextResponse.json({ success: false, error: 'حركات المخزون اليدوية غير متاحة في وضع عزل الشركات' }, { status: 503 });
  try {
    const body = await request.json();
    const itemType = String(body.itemType || '');
    const itemId = String(body.itemId || '');
    const movementType = String(body.movementType || '');
    const quantity = Number(body.quantity);
    const section = parseSectionValue(body.section);
    const warehouseId = typeof body.warehouseId === 'string' ? body.warehouseId.trim() : '';
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if ((body.section != null && !section) || !uuid.test(itemId) || !uuid.test(warehouseId)) return NextResponse.json({ success: false, error: 'الصنف والمستودع والقسم يجب أن تكون صالحة' }, { status: 400 });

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
    if (!Number.isFinite(quantity) || quantity === 0 || !/^-?\d{1,10}(?:\.\d{1,4})?$/.test(String(body.quantity))) {
      return NextResponse.json(
        { success: false, error: 'الكمية مطلوبة ويجب ألا تكون صفراً' },
        { status: 400 }
      );
    }
    if (movementType !== 'adjustment' && quantity < 0) return NextResponse.json({ success: false, error: 'الكمية يجب أن تكون موجبة لهذا النوع من الحركات' }, { status: 400 });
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
      const table = itemType === 'product' ? products : rawMaterials;
      const [item] = await tx.select({section: table.section, isActive: table.isActive, currentQuantity: table.currentQuantity, reservedQuantity: table.reservedQuantity}).from(table).where(eq(table.id, itemId)).for('update').limit(1);
      if (!item || !item.isActive || (section && item.section !== section)) throw new Error('NOT_FOUND');
      const [warehouse] = await tx.select({section: warehouses.section, isActive: warehouses.isActive}).from(warehouses).where(eq(warehouses.id, warehouseId)).for('share').limit(1);
      if (!warehouse || !warehouse.isActive || (item.section && warehouse.section && item.section !== warehouse.section)) throw new Error('BAD_WAREHOUSE');
      const delta = SUBTRACT_TYPES.has(movementType) ? -quantity : quantity;
      if (delta < 0 && lt(sub(dec(item.currentQuantity), dec(item.reservedQuantity)), dec(-delta))) throw new Error('NEGATIVE_STOCK');
      // moveStock يقفل الصف ويرفض السالب ويسجّل الحركة ويُنسبها للمستودع المختار
      // (سابقًا: تحديث مباشر بلا warehouse_stocks ولا warehouse_id على الحركة).
      try {
        const snap = await moveStock(tx, {
          itemType: itemType as 'product' | 'raw_material',
          itemId,
          delta: SUBTRACT_TYPES.has(movementType) ? -Math.abs(quantity) : quantity,
          movementType: movementType as MoveStockParams['movementType'],
          referenceType: 'manual',
          warehouseId,
          strictWarehouse: true,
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
    if (error instanceof Error && error.message === 'BAD_WAREHOUSE') return NextResponse.json({ success: false, error: 'المستودع غير متاح أو لا يتبع قسم الصنف' }, { status: 400 });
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
