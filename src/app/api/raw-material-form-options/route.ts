import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { categories, suppliers, units } from '@/db/schema';
import { orderUnitsBySettings } from '@/lib/unit-order';
import { and, eq, isNull, or, type SQL } from 'drizzle-orm';
import { parseSectionValue } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

// خيارات نموذج إضافة مادة خام: تصنيفات وموردون ووحدات قياس حقيقية من قاعدة البيانات
export async function GET(request: NextRequest) {
  try {
    const section = parseSectionValue(request.nextUrl.searchParams.get('section'));

    const supplierConditions: SQL[] = [];
    if (section) supplierConditions.push(eq(suppliers.section, section));

    const categoryConditions: SQL[] = [eq(categories.type, 'raw_material'), eq(categories.isActive, true)];
    if (section) {
      /* التصنيفات المشتركة (section IS NULL) لازم تظهر مع أي قسم.
         لو فلترنا بـ eq(section) بس رجع 0 نتيجة، والفورم وقع على
         البيانات التجريبية (id = '1')، والإدخال كان بيرجع 500
         لأن العمود uuid. */
      categoryConditions.push(
        or(eq(categories.section, section), isNull(categories.section))!
      );
    }

    const [categoryRows, supplierRows, unitRows] = await Promise.all([
      db
        .select({ id: categories.id, name: categories.name, color: categories.color })
        .from(categories)
        .where(and(...categoryConditions)),
      db
        .select({ id: suppliers.id, name: suppliers.name })
        .from(suppliers)
        .where(supplierConditions.length > 0 ? and(...supplierConditions) : undefined),
      db.select({ id: units.id, name: units.name, symbol: units.symbol }).from(units),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        categories: categoryRows.map((c) => ({ id: c.id, name: c.name.ar, color: c.color || undefined })),
        suppliers: supplierRows.map((s) => ({ id: s.id, name: s.name.ar })),
        units: orderUnitsBySettings(unitRows).map((u) => ({ id: u.id, name: u.name.ar, symbol: u.symbol })),
      },
    });
  } catch (error) {
    console.error('Error fetching raw material form options:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب خيارات النموذج' },
      { status: 500 }
    );
  }
}
