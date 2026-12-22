import { hasDirectRawStockUpdate } from '@/lib/raw-material-update-policy.mjs';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import { isolatedTenantMutation } from '@/lib/isolated-tenant-mutation';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { products, categories, formulas, units, warehouses, packaging } from '@/db/schema';
import { eq, and, or, isNull, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { BarcodeError, syncPrimaryBarcodeValue } from '@/lib/barcode-service';
import { dec, sub } from '@/lib/decimal';
import { moveStock, InventoryError } from '@/lib/inventory-service';
import { requestedSection, invalidSectionParam, sectionGuardFails, isSectionMove, SECTION_MOVE_ERROR } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  if ((error as { code?: unknown }).code === '23505') return true;
  const cause = (error as { cause?: unknown }).cause;
  return Boolean(cause && typeof cause === 'object' && (cause as { code?: unknown }).code === '23505');
}

// جلب منتج محدد
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return isolatedTenantRead(_request, '/api/products', (req, database, identity) => readDetail(req, { params }, database, identity), db);
}

async function readDetail(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  database: NodePgDatabase,
  identity: Readonly<TenantIdentity> | null
) {
  try {
    const { id } = await params;
    const packageUnits = alias(units, 'package_units');

    const [product] = await database
      .select({
        id: products.id,
        code: products.code,
        sku: products.sku,
        section: products.section,
        name: products.name,
        categoryId: identity ? categories.id : products.categoryId,
        formulaId: identity ? formulas.id : products.formulaId,
        description: products.description,
        packageSize: products.packageSize,
        packageUnitId: identity ? packageUnits.id : products.packageUnitId,
        packagingId: identity ? packaging.id : products.packagingId,
        productType: products.productType,
        barcode: products.barcode,
        unitId: identity ? units.id : products.unitId,
        purchasePrice: products.purchasePrice,
        productionCost: products.productionCost,
        wholesalePrice: products.wholesalePrice,
        retailPrice: products.retailPrice,
        currentQuantity: products.currentQuantity,
        reservedQuantity: products.reservedQuantity,
        warehouseId: identity ? warehouses.id : products.warehouseId,
        minStock: products.minStock,
        images: identity ? sql<null>`null::jsonb` : products.images,
        isActive: products.isActive,
        createdAt: products.createdAt,
        updatedAt: products.updatedAt,
        categoryName: categories.name,
        formulaName: formulas.name,
      })
      .from(products)
      .leftJoin(categories, identity ? and(eq(products.categoryId, categories.id), or(eq(categories.organizationId, identity.organizationId), isNull(categories.organizationId))) : eq(products.categoryId, categories.id))
      .leftJoin(formulas, identity ? and(eq(products.formulaId, formulas.id), or(eq(formulas.organizationId, identity.organizationId), isNull(formulas.organizationId))) : eq(products.formulaId, formulas.id))
      .leftJoin(units, identity ? and(eq(products.unitId, units.id), or(eq(units.organizationId, identity.organizationId), isNull(units.organizationId))) : eq(products.unitId, units.id))
      .leftJoin(packageUnits, identity ? and(eq(products.packageUnitId, packageUnits.id), or(eq(packageUnits.organizationId, identity.organizationId), isNull(packageUnits.organizationId))) : eq(products.packageUnitId, packageUnits.id))
      .leftJoin(packaging, identity ? and(eq(products.packagingId, packaging.id), or(eq(packaging.organizationId, identity.organizationId), isNull(packaging.organizationId))) : eq(products.packagingId, packaging.id))
      .leftJoin(warehouses, identity ? and(eq(products.warehouseId, warehouses.id), or(eq(warehouses.organizationId, identity.organizationId), isNull(warehouses.organizationId))) : eq(products.warehouseId, warehouses.id))
      .where(and(eq(products.id, id), identity ? or(eq(products.organizationId, identity.organizationId), isNull(products.organizationId)) : undefined));

    if (!product || sectionGuardFails(product.section, requestedSection(_request))) {
      return NextResponse.json(
        { success: false, error: 'المنتج غير موجود' },
        { status: 404 }
      );
    }
    if (invalidSectionParam(_request)) {
      return NextResponse.json({ success: false, error: 'القسم غير صالح' }, { status: 400 });
    }

    return NextResponse.json({ success: true, data: product });
  } catch (error) {
    console.error('Error fetching product:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب المنتج' },
      { status: 500 }
    );
  }
}

// تعديل منتج
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return isolatedTenantMutation(request, '/api/products', id, (req, database, identity) => updateOne(req, { params }, database, identity), db);
}

async function updateOne(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  database: NodePgDatabase,
  identity: Readonly<TenantIdentity> | null
) {
  try {
    const { id } = await params;
    const body = await request.json();
    // الكمية لا تُكتب مباشرة أبدًا: تغييرها يمر بحركة تسوية مسجلة (أسفل).
    // المحجوز/المستودع/وحدة التخزين لا تُعدَّل من هنا إطلاقًا.
    if (hasDirectRawStockUpdate({ ...body, currentQuantity: undefined })) {
      return NextResponse.json({ success: false, error: 'تعديل المحجوز أو المستودع أو وحدة التخزين مباشرة غير متاح؛ استخدم إجراءً مخصصًا' }, { status: 409 });
    }

    const [existing] = await database
      .select({ id: products.id, section: products.section, currentQuantity: products.currentQuantity, organizationId: products.organizationId })
      .from(products)
      .where(eq(products.id, id));

    if (!existing || sectionGuardFails(existing.section, requestedSection(request))) {
      return NextResponse.json(
        { success: false, error: 'المنتج غير موجود' },
        { status: 404 }
      );
    }
    if (isSectionMove(existing.section, body.section)) {
      return NextResponse.json({ success: false, error: SECTION_MOVE_ERROR }, { status: 400 });
    }

    const {
      code,
      sku,
      name,
      categoryId,
      formulaId,
      formulaVersionId,
      productType,
      barcode,
      unitId,
      packageUnitId,
      packagingId,
      description,
      packageSize,
      purchasePrice,
      productionCost,
      wholesalePrice,
      retailPrice,
      currentQuantity,
      minStock,
      density,
      expiryDate,
      emoji,
      images,
      isActive,
      warehouseId,
    } = body;

    if (name !== undefined && !name?.ar?.trim()) {
      return NextResponse.json(
        { success: false, error: 'اسم المنتج مطلوب' },
        { status: 400 }
      );
    }

    const updated = await database.transaction(async (tx) => {
      const [row] = await tx
        .update(products)
        .set({
          ...(code !== undefined && { code }),
          ...(sku !== undefined && { sku }),
          ...(name !== undefined && { name }),
          ...(categoryId !== undefined && { categoryId: categoryId || null }),
          ...(formulaId !== undefined && { formulaId: formulaId || null }),
          ...(formulaVersionId !== undefined && { formulaVersionId: formulaVersionId || null }),
          ...(productType !== undefined && {
            productType: productType === 'purchased' ? 'purchased' : 'manufactured',
          }),
          ...(barcode !== undefined && { barcode: barcode?.trim() || null }),
          ...(unitId !== undefined && { unitId: unitId || null }),
          ...(warehouseId !== undefined && {
            warehouseId: typeof warehouseId === 'string' && warehouseId.trim() ? warehouseId.trim() : null,
          }),
          ...(packageUnitId !== undefined && { packageUnitId: packageUnitId || null }),
          ...(packagingId !== undefined && { packagingId: packagingId || null }),
          ...(description !== undefined && { description }),
          ...(packageSize !== undefined && { packageSize: packageSize || null }),
          ...(purchasePrice !== undefined && { purchasePrice: String(purchasePrice) }),
          ...(productionCost !== undefined && { productionCost: String(productionCost) }),
          ...(wholesalePrice !== undefined && { wholesalePrice: String(wholesalePrice) }),
          ...(retailPrice !== undefined && { retailPrice: String(retailPrice) }),
          ...(minStock !== undefined && { minStock: String(minStock) }),
          ...(density !== undefined && { density: density || null }),
          ...(expiryDate !== undefined && { expiryDate: expiryDate ? new Date(expiryDate) : null }),
          ...(emoji !== undefined && { emoji: emoji || null }),
          ...(images !== undefined && { images }),
          ...(isActive !== undefined && { isActive }),
          updatedAt: new Date(),
        })
        .where(eq(products.id, id))
        .returning();

      // أي تغيير في الكمية يتم عبر حركة مخزون مسجلة، لا كتابة مباشرة
      if (currentQuantity !== undefined) {
        const target = dec(currentQuantity);
        if (target < 0n) throw new InventoryError('الكمية لا يمكن أن تكون سالبة');
        const delta = sub(target, dec(existing.currentQuantity));
        if (delta !== 0n) {
          await moveStock(tx, {
            itemType: 'product',
            itemId: id,
            delta,
            movementType: 'adjustment',
            referenceType: 'product',
            referenceId: id,
            organizationId: existing.organizationId,
            notes: typeof body.stockNote === 'string' && body.stockNote ? body.stockNote : 'تسوية رصيد منتج',
          });
        }
      }

      // مزامنة الباركود الرئيسي مع product_barcodes داخل نفس المعاملة
      if (barcode !== undefined) {
        await syncPrimaryBarcodeValue(tx, id, barcode?.trim() || null, {
          clearWhenEmpty: true,
        });
      }
      const [fresh] = await tx.select().from(products).where(eq(products.id, id));
      return fresh || row;
    });

    return NextResponse.json({
      success: true,
      data: updated,
      message: 'تم تحديث المنتج بنجاح',
    });
  } catch (error) {
    if (error instanceof InventoryError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    if (error instanceof BarcodeError) {
      return NextResponse.json(
        { success: false, error: error.message, details: error.details },
        { status: error.status }
      );
    }
    if (isUniqueViolation(error)) {
      return NextResponse.json(
        { success: false, error: 'هذا الباركود مسجّل مسبقاً' },
        { status: 409 }
      );
    }
    console.error('Error updating product:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تحديث المنتج' },
      { status: 500 }
    );
  }
}

// حذف منتج (حذف منطقي)
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return isolatedTenantMutation(_request, '/api/products', id, (req, database, identity) => deleteOne(req, { params }, database, identity), db);
}

async function deleteOne(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  database: NodePgDatabase,
  identity: Readonly<TenantIdentity> | null
) {
  try {
    const { id } = await params;
    const [existing] = await database.select({ section: products.section }).from(products).where(eq(products.id, id));
    if (!existing || sectionGuardFails(existing.section, requestedSection(_request))) {
      return NextResponse.json({ success: false, error: 'المنتج غير موجود' }, { status: 404 });
    }

    const [updated] = await database
      .update(products)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning({ id: products.id });

    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'المنتج غير موجود' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: 'تم حذف المنتج' });
  } catch (error) {
    console.error('Error deleting product:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء حذف المنتج' },
      { status: 500 }
    );
  }
}
