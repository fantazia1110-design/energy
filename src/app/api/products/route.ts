import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import { isolatedTenantMutation } from '@/lib/isolated-tenant-mutation';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { moveStock } from '@/lib/inventory-service';
import { toFixed } from '@/lib/decimal';
import { openingUnitCost } from '@/lib/costing-integrity';
import { products, categories, warehouses, formulas, units } from '@/db/schema';
import { alias } from 'drizzle-orm/pg-core';
import { eq, desc, sql, and, ilike, or, isNull, type SQL } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { parseSectionValue } from '@/lib/api-section';
import { BarcodeError, syncPrimaryBarcodeValue } from '@/lib/barcode-service';

export const dynamic = 'force-dynamic';

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  if ((error as { code?: unknown }).code === '23505') return true;
  const cause = (error as { cause?: unknown }).cause;
  return Boolean(cause && typeof cause === 'object' && (cause as { code?: unknown }).code === '23505');
}

// الحصول على قائمة المنتجات مع دعم الفلترة حسب القسم
export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/products', readList, db);
}

async function readList(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get('search');
    const section = parseSectionValue(searchParams.get('section'));
    const lowStock = searchParams.get('lowStock');
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(500, Math.max(1, parseInt(searchParams.get('limit') || '100', 10) || 100));
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [eq(products.isActive, true)];
    if (identity) conditions.push(or(eq(products.organizationId, identity.organizationId), isNull(products.organizationId))!);
    if (section) conditions.push(eq(products.section, section));
    if (search) {
      const searchCondition = or(
        ilike(sql`${products.name}->>'ar'`, `%${search}%`),
        ilike(sql`${products.name}->>'en'`, `%${search}%`),
        ilike(products.code, `%${search}%`),
        ilike(products.sku, `%${search}%`)
      );
      if (searchCondition) conditions.push(searchCondition);
    }
    if (lowStock === 'true') conditions.push(sql`${products.currentQuantity} <= ${products.minStock}`);
    const whereClause = and(...conditions);

    const packageUnits = alias(units, 'package_units');
    const productsList = await database.select({
      id: products.id,
      code: products.code,
      sku: products.sku,
      section: products.section,
      name: products.name,
      categoryId: identity ? categories.id : products.categoryId,
      description: products.description,
      packageSize: products.packageSize,
      packageUnitId: identity ? packageUnits.id : products.packageUnitId,
      formulaId: identity ? formulas.id : products.formulaId,
      productType: products.productType,
      barcode: products.barcode,
      unitId: identity ? units.id : products.unitId,
      purchasePrice: products.purchasePrice,
      productionCost: products.productionCost,
      avgCost: products.avgCost,
      wholesalePrice: products.wholesalePrice,
      retailPrice: products.retailPrice,
      currentQuantity: products.currentQuantity,
      reservedQuantity: products.reservedQuantity,
      minStock: products.minStock,
      emoji: products.emoji,
      images: identity ? sql<null>`null::jsonb` : products.images,
      isActive: products.isActive,
      createdAt: products.createdAt,
      categoryName: categories.name,
      warehouseId: identity ? warehouses.id : products.warehouseId,
      warehouseName: warehouses.name,
    })
    .from(products)
    .leftJoin(categories, identity ? and(eq(products.categoryId, categories.id), or(eq(categories.organizationId, identity.organizationId), isNull(categories.organizationId))) : eq(products.categoryId, categories.id))
    .leftJoin(warehouses, identity ? and(eq(products.warehouseId, warehouses.id), or(eq(warehouses.organizationId, identity.organizationId), isNull(warehouses.organizationId))) : eq(products.warehouseId, warehouses.id))
    .leftJoin(formulas, identity ? and(eq(products.formulaId, formulas.id), or(eq(formulas.organizationId, identity.organizationId), isNull(formulas.organizationId))) : eq(products.formulaId, formulas.id))
    .leftJoin(units, identity ? and(eq(products.unitId, units.id), or(eq(units.organizationId, identity.organizationId), isNull(units.organizationId))) : eq(products.unitId, units.id))
    .leftJoin(packageUnits, identity ? and(eq(products.packageUnitId, packageUnits.id), or(eq(packageUnits.organizationId, identity.organizationId), isNull(packageUnits.organizationId))) : eq(products.packageUnitId, packageUnits.id))
    .where(whereClause)
    .orderBy(desc(products.createdAt), desc(products.id))
    .limit(limit)
    .offset(offset);

    const countResult = await database.select({ count: sql<number>`count(*)` })
      .from(products)
      .where(whereClause);

    const total = Number(countResult[0]?.count || 0);

    return NextResponse.json({
      success: true,
      data: productsList,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب المنتجات' },
      { status: 500 }
    );
  }
}

// إضافة منتج جديد
export async function POST(request: NextRequest) {
  return isolatedTenantMutation(request, '/api/products', null, createOne, db);
}

async function createOne(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const body = await request.json();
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
    } = body;
    const section = parseSectionValue(body.section);

    if (!name || !name.ar) {
      return NextResponse.json(
        { success: false, error: 'اسم المنتج مطلوب' },
        { status: 400 }
      );
    }

    if (!section) {
      return NextResponse.json(
        { success: false, error: 'القسم مطلوب (detergents أو cosmetics أو perfumes)' },
        { status: 400 }
      );
    }

    const now = new Date();
    const newProduct = await database.transaction(async (tx) => {
      const [created] = await tx.insert(products).values({
        ...(identity && { organizationId: identity.organizationId }),
        id: uuidv4(),
        section,
        code: code || `PRD-${Date.now()}`,
        sku,
        name,
        categoryId: categoryId || null,
        formulaId: formulaId || null,
        formulaVersionId: formulaVersionId || null,
        productType: productType === 'purchased' ? 'purchased' : 'manufactured',
        barcode: barcode?.trim() || null,
        unitId: unitId || null,
        packageUnitId: packageUnitId || null,
        packagingId: packagingId || null,
        description,
        packageSize: packageSize || null,
        purchasePrice: purchasePrice || '0',
        productionCost: productionCost || '0',
        avgCost: toFixed(openingUnitCost({ explicitCost: body.avgCost, currentPrice: productionCost || purchasePrice }), 6),
        wholesalePrice: wholesalePrice || '0',
        retailPrice: retailPrice || '0',
        currentQuantity: '0',
        reservedQuantity: '0',
        minStock: minStock || '0',
        warehouseId: typeof body.warehouseId === 'string' && body.warehouseId.trim() ? body.warehouseId.trim() : null,
        density: density || null,
        expiryDate: expiryDate ? new Date(expiryDate) : null,
        emoji: emoji || null,
        images: images || [],
        isActive: true,
        createdAt: now,
        updatedAt: now,
      }).returning();

      // الرصيد الافتتاحي يمر عبر moveStock حتى يُسجَّل حركة وينسب للمستودع المختار
      const initialQty = parseFloat(currentQuantity || '0') || 0;
      if (initialQty > 0) {
        await moveStock(tx, {
          itemType: 'product',
          itemId: created.id,
          delta: initialQty,
          movementType: 'manual_add',
          referenceType: 'product',
          referenceId: created.id,
          warehouseId: created.warehouseId || null,
          strictWarehouse: Boolean(identity),
          organizationId: identity?.organizationId ?? body.organizationId ?? null,
          notes: 'رصيد افتتاحي للمنتج',
        });
      }

      // مزامنة الباركود الرئيسي مع product_barcodes داخل نفس المعاملة
      if (barcode?.trim()) {
        await syncPrimaryBarcodeValue(tx, created.id, barcode.trim());
      }
      return created;
    });

    return NextResponse.json({
      success: true,
      data: newProduct,
      message: 'تم إضافة المنتج بنجاح',
    });
  } catch (error) {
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
    console.error('Error creating product:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إضافة المنتج' },
      { status: 500 }
    );
  }
}
