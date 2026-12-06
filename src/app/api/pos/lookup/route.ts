import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { products } from '@/db/schema';
import { and, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { parseSectionValue } from '@/lib/api-section';
import { dec, sub, toFixed, gt } from '@/lib/decimal';

export const dynamic = 'force-dynamic';

/**
 * بحث نقاط البيع: بالباركود (مطابقة تامة) أو بالاسم/الكود/SKU.
 * يعيد السعر والرصيد المتاح فقط للمنتجات النشطة.
 */
export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const barcode = params.get('barcode')?.trim();
    const search = params.get('search')?.trim();
    const section = parseSectionValue(params.get('section'));

    if (!barcode && !search) {
      return NextResponse.json(
        { success: false, error: 'أدخل الباركود أو نص البحث' },
        { status: 400 }
      );
    }

    const conditions: SQL[] = [eq(products.isActive, true)];
    if (section) conditions.push(eq(products.section, section));

    if (barcode) {
      const barcodeCondition = or(
        eq(products.barcode, barcode),
        sql`exists (
          select 1 from product_barcodes pb
          where pb.product_id = ${products.id} and pb.barcode = ${barcode}
        )`
      );
      if (barcodeCondition) conditions.push(barcodeCondition);
    } else if (search) {
      const condition = or(
        ilike(sql`${products.name}->>'ar'`, `%${search}%`),
        ilike(sql`${products.name}->>'en'`, `%${search}%`),
        ilike(products.code, `%${search}%`),
        ilike(products.sku, `%${search}%`),
        ilike(products.barcode, `%${search}%`),
        sql`exists (
          select 1 from product_barcodes pb
          where pb.product_id = ${products.id} and pb.barcode ilike ${`%${search}%`}
        )`
      );
      if (condition) conditions.push(condition);
    }

    const rows = await db
      .select({
        id: products.id,
        code: products.code,
        sku: products.sku,
        barcode: products.barcode,
        section: products.section,
        name: products.name,
        productType: products.productType,
        packageSize: products.packageSize,
        packageUnitId: products.packageUnitId,
        unitId: products.unitId,
        retailPrice: products.retailPrice,
        wholesalePrice: products.wholesalePrice,
        productionCost: products.productionCost,
        purchasePrice: products.purchasePrice,
        currentQuantity: products.currentQuantity,
        reservedQuantity: products.reservedQuantity,
        emoji: products.emoji,
        images: products.images,
      })
      .from(products)
      .where(and(...conditions))
      .limit(barcode ? 1 : 30);

    return NextResponse.json({
      success: true,
      data: rows.map((row) => {
        const available = sub(dec(row.currentQuantity), dec(row.reservedQuantity));
        return {
          ...row,
          availableQuantity: toFixed(gt(available, 0) ? available : 0n, 4),
        };
      }),
    });
  } catch (error) {
    console.error('Error in POS lookup:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء البحث في نقاط البيع' },
      { status: 500 }
    );
  }
}
