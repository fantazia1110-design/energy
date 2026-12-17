import { isContainerPackagingType } from '@/lib/packaging-types';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { packagingItems, units } from '@/db/schema';
import { eq, and, or, isNull, sql } from 'drizzle-orm';
import { dec, sub, toFixed } from '@/lib/decimal';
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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return isolatedTenantRead(request, '/api/packaging', (req, database, identity) => readDetail(req, { params }, database, identity), db);
}

async function readDetail(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  database: NodePgDatabase,
  identity: Readonly<TenantIdentity> | null,
) {
  try {
    const { id } = await params;
    const [row] = await database
      .select({
        id: packagingItems.id,
        code: packagingItems.code,
        name: packagingItems.name,
        type: packagingItems.type,
        category: packagingItems.category,
        material: packagingItems.material,
        capacity: packagingItems.capacity,
        capacityUnitId: identity ? units.id : packagingItems.capacityUnitId,
        capacityUnitSymbol: units.symbol,
        currentPrice: packagingItems.currentPrice,
        currentQuantity: packagingItems.currentQuantity,
        reservedQuantity: packagingItems.reservedQuantity,
        minStock: packagingItems.minStock,
        maxStock: packagingItems.maxStock,
        barcode: packagingItems.barcode,
        isSterile: packagingItems.isSterile,
        isPrintable: packagingItems.isPrintable,
        artworkFile: identity ? sql<null>`null::text` : packagingItems.artworkFile,
        printStatus: packagingItems.printStatus,
        notes: packagingItems.notes,
        images: identity ? sql<null>`null::jsonb` : packagingItems.images,
        isActive: packagingItems.isActive,
        createdAt: packagingItems.createdAt,
        updatedAt: packagingItems.updatedAt,
      })
      .from(packagingItems)
      .leftJoin(units, identity ? and(eq(packagingItems.capacityUnitId, units.id), or(eq(units.organizationId, identity.organizationId), isNull(units.organizationId))) : eq(packagingItems.capacityUnitId, units.id))
      .where(and(eq(packagingItems.id, id), identity ? or(eq(packagingItems.organizationId, identity.organizationId), isNull(packagingItems.organizationId)) : undefined));

    if (!row) {
      return NextResponse.json(
        { success: false, error: 'صنف التعبئة غير موجود' },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, data: row });
  } catch (error) {
    console.error('Error fetching packaging item:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب صنف التعبئة' },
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
    if(body.type!==undefined&&!isContainerPackagingType(body.type))return NextResponse.json({success:false,error:'نوع العبوة يجب أن يكون عبوة أو كيسًا أو برميلًا، وليس غطاء أو ملصقًا.'},{status:400});

    const updated = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(packagingItems)
        .where(eq(packagingItems.id, id))
        .for('update');
      if (!existing) return null;

      const name = body.name !== undefined ? localized(body.name) : undefined;
      if (body.name !== undefined && !name) {
        throw new InventoryError('اسم صنف التعبئة مطلوب');
      }

      const [row] = await tx
        .update(packagingItems)
        .set({
          ...(name && { name }),
          ...(body.code !== undefined && { code: body.code || null }),
          ...(body.warehouseId !== undefined && {
            warehouseId: typeof body.warehouseId === 'string' && body.warehouseId.trim() ? body.warehouseId.trim() : null,
          }),
          ...(body.type !== undefined && { type: body.type || null }),
          ...(body.category !== undefined && { category: body.category || null }),
          ...(body.material !== undefined && { material: body.material || null }),
          ...(body.dimensions !== undefined && { dimensions: normalizeDimensions(body.dimensions) }),
          ...(body.capacity !== undefined && {
            capacity: body.capacity ? toFixed(dec(body.capacity), 4) : null,
          }),
          ...(body.capacityUnitId !== undefined && { capacityUnitId: body.capacityUnitId || null }),
          ...(body.currentPrice !== undefined && { currentPrice: toFixed(dec(body.currentPrice), 4) }),
          ...(body.minStock !== undefined && { minStock: toFixed(dec(body.minStock), 4) }),
          ...(body.maxStock !== undefined && {
            maxStock: body.maxStock ? toFixed(dec(body.maxStock), 4) : null,
          }),
          ...(body.supplierId !== undefined && { supplierId: body.supplierId || null }),
          ...(body.isSterile !== undefined && { isSterile: Boolean(body.isSterile) }),
          ...(body.isPrintable !== undefined && { isPrintable: Boolean(body.isPrintable) }),
          ...(body.artworkFile !== undefined && { artworkFile: body.artworkFile || null }),
          ...(body.printStatus !== undefined && { printStatus: body.printStatus || null }),
          ...(body.notes !== undefined && { notes: body.notes || null }),
          ...(body.barcode !== undefined && { barcode: body.barcode?.trim() || null }),
          ...(body.images !== undefined && { images: body.images }),
          ...(body.isActive !== undefined && { isActive: Boolean(body.isActive) }),
          updatedAt: new Date(),
        })
        .where(eq(packagingItems.id, id))
        .returning();

      // أي تغيير في الكمية يتم عبر حركة مخزون مسجلة
      if (body.currentQuantity !== undefined) {
        const target = dec(body.currentQuantity);
        const delta = sub(target, dec(existing.currentQuantity));
        if (delta !== 0n) {
          await moveStock(tx, {
            itemType: 'packaging',
            itemId: id,
            delta,
            movementType: 'adjustment',
            referenceType: 'packaging_item',
            referenceId: id,
            organizationId: existing.organizationId,
            notes: body.stockNote || 'تسوية رصيد صنف التعبئة',
          });
        }
      }

      const [fresh] = await tx
        .select()
        .from(packagingItems)
        .where(eq(packagingItems.id, id));

      await recordAudit(tx, {
        userId: body.createdBy ?? null,
        organizationId: existing.organizationId ?? null,
        action: 'update',
        entityType: 'packaging',
        entityId: id,
        oldData: { currentPrice: existing.currentPrice, currentQuantity: existing.currentQuantity },
        newData: { currentPrice: (fresh || row).currentPrice, currentQuantity: (fresh || row).currentQuantity },
        ...requestAuditContext(request),
      });

      return fresh || row;
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'صنف التعبئة غير موجود' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: updated,
      message: 'تم تحديث صنف التعبئة',
    });
  } catch (error) {
    if (error instanceof InventoryError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('Error updating packaging item:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تحديث صنف التعبئة' },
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
    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(packagingItems)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(packagingItems.id, id))
        .returning({ id: packagingItems.id });
      if (row) {
        await recordAudit(tx, {
          action: 'delete',
          entityType: 'packaging',
          entityId: id,
          ...requestAuditContext(request),
        });
      }
      return row;
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'صنف التعبئة غير موجود' },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, message: 'تم حذف صنف التعبئة' });
  } catch (error) {
    console.error('Error deleting packaging item:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء حذف صنف التعبئة' },
      { status: 500 }
    );
  }
}
