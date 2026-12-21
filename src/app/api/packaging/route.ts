import { CONTAINER_PACKAGING_TYPES, isContainerPackagingType } from '@/lib/packaging-types';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { packagingItems, units, warehouses } from '@/db/schema';
import { eq, desc, sql, and, ilike, or, inArray, isNull, type SQL } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { dec, gt, toFixed } from '@/lib/decimal';
import { openingUnitCost } from '@/lib/costing-integrity';
import { moveStock, InventoryError } from '@/lib/inventory-service';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';

export const dynamic = 'force-dynamic';

/** الأبعاد تُخزَّن jsonb — تقبل نصًا حرًا أو كائنًا */
function normalizeDimensions(value: unknown): Record<string, unknown> | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') {
    const t = value.trim();
    return t ? { text: t } : null;
  }
  if (typeof value === 'object') return value as Record<string, unknown>;
  return null;
}

function localized(value: unknown): { ar: string; en?: string } | null {
  if (typeof value === 'string' && value.trim()) return { ar: value.trim() };
  if (value && typeof value === 'object') {
    const v = value as { ar?: string; en?: string };
    if (v.ar?.trim()) return { ar: v.ar.trim(), en: v.en };
  }
  return null;
}

export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/packaging', readList, db);
}

async function readList(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get('search');
    const category = searchParams.get('category');
    const lowStock = searchParams.get('lowStock');
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(500, Math.max(1, parseInt(searchParams.get('limit') || '100')));
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [eq(packagingItems.isActive, true), inArray(packagingItems.type,[...CONTAINER_PACKAGING_TYPES])];
    if (identity) conditions.push(or(eq(packagingItems.organizationId, identity.organizationId), isNull(packagingItems.organizationId))!);
    if (category) conditions.push(eq(packagingItems.category, category));
    if (search) {
      const searchCondition = or(
        ilike(sql`${packagingItems.name}->>'ar'`, `%${search}%`),
        ilike(sql`${packagingItems.name}->>'en'`, `%${search}%`),
        ilike(packagingItems.code, `%${search}%`),
        ilike(packagingItems.barcode, `%${search}%`)
      );
      if (searchCondition) conditions.push(searchCondition);
    }
    if (lowStock === 'true') {
      conditions.push(sql`${packagingItems.currentQuantity} <= ${packagingItems.minStock}`);
    }
    const whereClause = and(...conditions);

    const list = await database
      .select({
        id: packagingItems.id,
        code: packagingItems.code,
        name: packagingItems.name,
        type: packagingItems.type,
        category: packagingItems.category,
        material: packagingItems.material,
        dimensions: packagingItems.dimensions,
        capacity: packagingItems.capacity,
        capacityUnitId: identity ? units.id : packagingItems.capacityUnitId,
        capacityUnitSymbol: units.symbol,
        currentPrice: packagingItems.currentPrice,
        avgCost: packagingItems.avgCost,
        currentQuantity: packagingItems.currentQuantity,
        reservedQuantity: packagingItems.reservedQuantity,
        minStock: packagingItems.minStock,
        maxStock: packagingItems.maxStock,
        barcode: packagingItems.barcode,
        isPrintable: packagingItems.isPrintable,
        printStatus: packagingItems.printStatus,
        notes: packagingItems.notes,
        // File ownership has not been migrated to tenant-scoped storage yet.
        images: identity ? sql<null>`null::jsonb` : packagingItems.images,
        createdAt: packagingItems.createdAt,
        warehouseId: identity ? warehouses.id : packagingItems.warehouseId,
        warehouseName: warehouses.name,
      })
      .from(packagingItems)
      .leftJoin(units, identity ? and(eq(packagingItems.capacityUnitId, units.id), or(eq(units.organizationId, identity.organizationId), isNull(units.organizationId))) : eq(packagingItems.capacityUnitId, units.id))
      .leftJoin(warehouses, identity ? and(eq(packagingItems.warehouseId, warehouses.id), or(eq(warehouses.organizationId, identity.organizationId), isNull(warehouses.organizationId))) : eq(packagingItems.warehouseId, warehouses.id))
      .where(whereClause)
      .orderBy(desc(packagingItems.createdAt))
      .limit(limit)
      .offset(offset);

    const countResult = await database
      .select({ count: sql<number>`count(*)` })
      .from(packagingItems)
      .where(whereClause);
    const total = Number(countResult[0]?.count || 0);

    return NextResponse.json({
      success: true,
      data: list,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('Error fetching packaging items:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب أصناف التعبئة' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if(!isContainerPackagingType(body.type))return NextResponse.json({success:false,error:'اختر نوع عبوة مثل زجاجة أو كيس أو برميل؛ الأغطية والملصقات ليست عبوات.'},{status:400});
    const name = localized(body.name);
    if (!name) {
      return NextResponse.json({ success: false, error: 'اسم صنف التعبئة مطلوب' }, { status: 400 });
    }

    const initialQuantity = dec(body.currentQuantity ?? '0');
    if (initialQuantity < 0n) {
      return NextResponse.json({ success: false, error: 'الكمية الابتدائية لا يمكن أن تكون سالبة' }, { status: 400 });
    }

    const id = uuidv4();
    const now = new Date();

    const created = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(packagingItems)
        .values({
          id,
          organizationId: body.organizationId || null,
          code: body.code?.trim() || `PKG-${Date.now()}`,
          name,
          type: body.type || null,
          category: body.category || null,
          material: body.material || null,
          dimensions: normalizeDimensions(body.dimensions),
          capacity: body.capacity ? toFixed(dec(body.capacity), 4) : null,
          capacityUnitId: body.capacityUnitId || null,
          currentPrice: toFixed(dec(body.currentPrice ?? '0'), 4),
          avgCost: toFixed(openingUnitCost({ explicitCost: body.avgCost, currentPrice: body.currentPrice }), 6),
          currentQuantity: '0',
          warehouseId: typeof body.warehouseId === 'string' && body.warehouseId.trim() ? body.warehouseId.trim() : null,
          reservedQuantity: '0',
          minStock: toFixed(dec(body.minStock ?? '0'), 4),
          maxStock: body.maxStock ? toFixed(dec(body.maxStock), 4) : null,
          supplierId: body.supplierId || null,
          isSterile: Boolean(body.isSterile),
          isPrintable: Boolean(body.isPrintable),
          printStatus: body.printStatus || 'pending',
          notes: body.notes || null,
          barcode: body.barcode?.trim() || null,
          images: body.images || [],
          isActive: true,
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      if (gt(initialQuantity, 0)) {
        await moveStock(tx, {
          itemType: 'packaging',
          itemId: id,
          delta: initialQuantity,
          movementType: 'manual_add',
          referenceType: 'packaging_item',
          referenceId: id,
          warehouseId: typeof body.warehouseId === 'string' && body.warehouseId.trim() ? body.warehouseId.trim() : null,
          organizationId: body.organizationId || null,
          notes: 'رصيد افتتاحي لصنف التعبئة',
        });
      }

      await recordAudit(tx, {
        userId: body.createdBy ?? null,
        organizationId: body.organizationId ?? null,
        action: 'create',
        entityType: 'packaging',
        entityId: id,
        newData: { code: row.code, name: row.name, currentQuantity: row.currentQuantity },
        ...requestAuditContext(request),
      });

      return row;
    });

    return NextResponse.json({
      success: true,
      data: created,
      message: 'تم إضافة صنف التعبئة بنجاح',
    });
  } catch (error) {
    if (error instanceof InventoryError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('Error creating packaging item:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إضافة صنف التعبئة' },
      { status: 500 }
    );
  }
}
