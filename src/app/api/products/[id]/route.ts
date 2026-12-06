import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { products, categories, formulas } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { BarcodeError, syncPrimaryBarcodeValue } from '@/lib/barcode-service';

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
  try {
    const { id } = await params;

    const [product] = await db
      .select({
        id: products.id,
        code: products.code,
        sku: products.sku,
        section: products.section,
        name: products.name,
        categoryId: products.categoryId,
        formulaId: products.formulaId,
        description: products.description,
        packageSize: products.packageSize,
        packageUnitId: products.packageUnitId,
        packagingId: products.packagingId,
        productType: products.productType,
        barcode: products.barcode,
        unitId: products.unitId,
        purchasePrice: products.purchasePrice,
        productionCost: products.productionCost,
        wholesalePrice: products.wholesalePrice,
        retailPrice: products.retailPrice,
        currentQuantity: products.currentQuantity,
        reservedQuantity: products.reservedQuantity,
        warehouseId: products.warehouseId,
        minStock: products.minStock,
        images: products.images,
        isActive: products.isActive,
        createdAt: products.createdAt,
        updatedAt: products.updatedAt,
        categoryName: categories.name,
        formulaName: formulas.name,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .leftJoin(formulas, eq(products.formulaId, formulas.id))
      .where(eq(products.id, id));

    if (!product) {
      return NextResponse.json(
        { success: false, error: 'المنتج غير موجود' },
        { status: 404 }
      );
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
  try {
    const { id } = await params;
    const body = await request.json();

    const [existing] = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.id, id));

    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'المنتج غير موجود' },
        { status: 404 }
      );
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

    const updated = await db.transaction(async (tx) => {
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
          ...(currentQuantity !== undefined && { currentQuantity: String(currentQuantity) }),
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

      // مزامنة الباركود الرئيسي مع product_barcodes داخل نفس المعاملة
      if (barcode !== undefined) {
        await syncPrimaryBarcodeValue(tx, id, barcode?.trim() || null, {
          clearWhenEmpty: true,
        });
      }
      return row;
    });

    return NextResponse.json({
      success: true,
      data: updated,
      message: 'تم تحديث المنتج بنجاح',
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
  try {
    const { id } = await params;

    const [updated] = await db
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
