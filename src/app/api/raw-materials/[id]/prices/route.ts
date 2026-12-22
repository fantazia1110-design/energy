import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { rawMaterials, rawMaterialPrices, suppliers } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { requestedSection, sectionGuardFails } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

// سجل أسعار مادة خام محددة
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const [guardRow] = await db.select({ section: rawMaterials.section }).from(rawMaterials).where(eq(rawMaterials.id, id)).limit(1);
    if (!guardRow || sectionGuardFails(guardRow.section, requestedSection(_request))) {
      return NextResponse.json({ success: false, error: 'المادة الخام غير موجودة' }, { status: 404 });
    }

    const rows = await db
      .select({
        id: rawMaterialPrices.id,
        price: rawMaterialPrices.price,
        effectiveDate: rawMaterialPrices.effectiveDate,
        supplierId: rawMaterialPrices.supplierId,
        supplierName: suppliers.name,
        notes: rawMaterialPrices.notes,
        createdAt: rawMaterialPrices.createdAt,
      })
      .from(rawMaterialPrices)
      .leftJoin(suppliers, eq(rawMaterialPrices.supplierId, suppliers.id))
      .where(eq(rawMaterialPrices.rawMaterialId, id))
      .orderBy(desc(rawMaterialPrices.effectiveDate));

    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching raw material prices:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب سجل الأسعار' },
      { status: 500 }
    );
  }
}

// إضافة سعر جديد وتحديث السعر الحالي للمادة
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const price = Number(body.price);
    const supplierId = body.supplierId || null;

    if (!Number.isFinite(price) || price <= 0) {
      return NextResponse.json(
        { success: false, error: 'السعر يجب أن يكون رقماً أكبر من صفر' },
        { status: 400 }
      );
    }

    const [material] = await db
      .select({ id: rawMaterials.id, section: rawMaterials.section })
      .from(rawMaterials)
      .where(eq(rawMaterials.id, id));

    if (!material || sectionGuardFails(material.section, requestedSection(request))) {
      return NextResponse.json(
        { success: false, error: 'المادة الخام غير موجودة' },
        { status: 404 }
      );
    }

    const effectiveDate = body.effectiveDate ? new Date(body.effectiveDate) : new Date();
    if (Number.isNaN(effectiveDate.getTime())) {
      return NextResponse.json(
        { success: false, error: 'تاريخ السعر غير صالح' },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(rawMaterialPrices)
      .values({
        id: uuidv4(),
        rawMaterialId: id,
        price: String(price),
        effectiveDate,
        supplierId,
        notes: body.notes || null,
      })
      .returning();

    await db
      .update(rawMaterials)
      .set({ currentPrice: String(price), updatedAt: new Date() })
      .where(eq(rawMaterials.id, id));

    return NextResponse.json({
      success: true,
      data: created,
      message: 'تم إضافة السعر بنجاح',
    });
  } catch (error) {
    console.error('Error adding raw material price:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إضافة السعر' },
      { status: 500 }
    );
  }
}
