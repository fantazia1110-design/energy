import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { productPackaging, packagingItems, products } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { dec, gt, toFixed } from '@/lib/decimal';
import { requestedSection, sectionGuardFails } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const [guardRow] = await db.select({ section: products.section }).from(products).where(eq(products.id, id)).limit(1);
    if (!guardRow || sectionGuardFails(guardRow.section, requestedSection(_request))) {
      return NextResponse.json({ success: false, error: 'المنتج غير موجود' }, { status: 404 });
    }
    const rows = await db
      .select({
        id: productPackaging.id,
        packagingItemId: productPackaging.packagingItemId,
        quantity: productPackaging.quantity,
        isDefault: productPackaging.isDefault,
        name: packagingItems.name,
        code: packagingItems.code,
        type: packagingItems.type,
        currentPrice: packagingItems.currentPrice,
        currentQuantity: packagingItems.currentQuantity,
        reservedQuantity: packagingItems.reservedQuantity,
        capacity: packagingItems.capacity,
        capacityUnitId: packagingItems.capacityUnitId,
        barcode: packagingItems.barcode,
      })
      .from(productPackaging)
      .innerJoin(packagingItems, eq(productPackaging.packagingItemId, packagingItems.id))
      .where(eq(productPackaging.productId, id));

    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching product packaging:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب تعبئة المنتج' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const packagingItemId = body.packagingItemId;
    if (!packagingItemId) {
      return NextResponse.json(
        { success: false, error: 'صنف التعبئة مطلوب' },
        { status: 400 }
      );
    }

    const quantity = dec(body.quantity ?? '1');
    if (!gt(quantity, 0)) {
      return NextResponse.json(
        { success: false, error: 'كمية التعبئة لكل وحدة منتج يجب أن تكون أكبر من صفر' },
        { status: 400 }
      );
    }

    const [product] = await db.select({ id: products.id, section: products.section }).from(products).where(eq(products.id, id));
    if (!product || sectionGuardFails(product.section, requestedSection(request))) {
      return NextResponse.json({ success: false, error: 'المنتج غير موجود' }, { status: 404 });
    }

    const [item] = await db
      .select({ id: packagingItems.id })
      .from(packagingItems)
      .where(eq(packagingItems.id, packagingItemId));
    if (!item) {
      return NextResponse.json(
        { success: false, error: 'صنف التعبئة غير موجود' },
        { status: 404 }
      );
    }

    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(productPackaging)
        .where(
          and(
            eq(productPackaging.productId, id),
            eq(productPackaging.packagingItemId, packagingItemId)
          )
        );

      if (body.isDefault) {
        await tx
          .update(productPackaging)
          .set({ isDefault: false })
          .where(eq(productPackaging.productId, id));
      }

      if (existing) {
        const [updated] = await tx
          .update(productPackaging)
          .set({
            quantity: toFixed(quantity, 4),
            isDefault: Boolean(body.isDefault),
          })
          .where(eq(productPackaging.id, existing.id))
          .returning();
        return updated;
      }

      const [created] = await tx
        .insert(productPackaging)
        .values({
          id: uuidv4(),
          productId: id,
          packagingItemId,
          quantity: toFixed(quantity, 4),
          isDefault: Boolean(body.isDefault),
        })
        .returning();
      return created;
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: 'تم ربط صنف التعبئة بالمنتج',
    });
  } catch (error) {
    console.error('Error linking product packaging:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء ربط تعبئة المنتج' },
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
    const [guardRow] = await db.select({ section: products.section }).from(products).where(eq(products.id, id)).limit(1);
    if (!guardRow || sectionGuardFails(guardRow.section, requestedSection(request))) {
      return NextResponse.json({ success: false, error: 'المنتج غير موجود' }, { status: 404 });
    }
    const packagingItemId =
      request.nextUrl.searchParams.get('packagingItemId') ||
      ((await request.json().catch(() => ({}))) as { packagingItemId?: string }).packagingItemId;

    if (!packagingItemId) {
      return NextResponse.json(
        { success: false, error: 'صنف التعبئة مطلوب' },
        { status: 400 }
      );
    }

    const deleted = await db
      .delete(productPackaging)
      .where(
        and(
          eq(productPackaging.productId, id),
          eq(productPackaging.packagingItemId, packagingItemId)
        )
      )
      .returning({ id: productPackaging.id });

    if (deleted.length === 0) {
      return NextResponse.json(
        { success: false, error: 'الربط غير موجود' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: 'تم فصل صنف التعبئة عن المنتج' });
  } catch (error) {
    console.error('Error unlinking product packaging:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء فصل تعبئة المنتج' },
      { status: 500 }
    );
  }
}
