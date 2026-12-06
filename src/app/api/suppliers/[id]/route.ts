import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { suppliers, rawMaterials } from '@/db/schema';
import { eq, desc, sql, and, ilike } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

// جلب مورد محدد
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const [supplier] = await db.select()
      .from(suppliers)
      .where(eq(suppliers.id, id));

    if (!supplier) {
      return NextResponse.json(
        { success: false, error: 'المورد غير موجود' },
        { status: 404 }
      );
    }

    // عدد المواد الخام المرتبطة + قيمتها
    const [matStats] = await db.select({
      cnt: sql<number>`count(*)`,
      totalValue: sql<number>`coalesce(sum(${rawMaterials.currentPrice} * ${rawMaterials.currentQuantity}), 0)`,
    })
      .from(rawMaterials)
      .where(eq(rawMaterials.supplierId, id));

    return NextResponse.json({
      success: true,
      data: {
        ...supplier,
        materialsCount: Number(matStats?.cnt || 0),
        totalMaterialsValue: Number(matStats?.totalValue || 0),
      },
    });
  } catch (error) {
    console.error('Error fetching supplier:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب المورد' },
      { status: 500 }
    );
  }
}

// تحديث مورد
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { code, name, contactPerson, phone, email, address, notes, balance, isActive, supplierType, emoji, image } = body;

    const [existing] = await db.select()
      .from(suppliers)
      .where(eq(suppliers.id, id));

    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'المورد غير موجود' },
        { status: 404 }
      );
    }

    // التحقق من عدم تكرار الكود أو الاسم في نفس القسم (باستثناء المورد نفسه)
    const section = existing.section;
    if (code) {
      const dupCode = await db.select({ id: suppliers.id })
        .from(suppliers)
        .where(and(eq(suppliers.isActive, true), eq(suppliers.section, section!), eq(suppliers.code, code), sql`${suppliers.id} != ${id}`))
        .limit(1);
      if (dupCode.length > 0) {
        return NextResponse.json(
          { success: false, error: `الكود «${code}» موجود مسبقاً على مورد آخر — استخدم كوداً غير مكرر.` },
          { status: 409 }
        );
      }
    }
    if (name?.ar) {
      const dupName = await db.select({ id: suppliers.id, name: suppliers.name })
        .from(suppliers)
        .where(and(eq(suppliers.isActive, true), eq(suppliers.section, section!), ilike(sql`${suppliers.name}->>'ar'`, name.ar.trim()), sql`${suppliers.id} != ${id}`))
        .limit(1);
      if (dupName.length > 0) {
        const exName = (dupName[0].name as { ar?: string })?.ar || '';
        return NextResponse.json(
          { success: false, error: `المورد «${exName}» موجود مسبقاً بنفس الاسم في هذا القسم.` },
          { status: 409 }
        );
      }
    }

    const now = new Date();
    const [updated] = await db.update(suppliers)
      .set({
        ...(code !== undefined && { code }),
        ...(name !== undefined && { name }),
        ...(contactPerson !== undefined && { contactPerson }),
        ...(phone !== undefined && { phone }),
        ...(email !== undefined && { email }),
        ...(address !== undefined && { address }),
        ...(notes !== undefined && { notes }),
        ...(emoji !== undefined && { emoji: emoji || null }),
        ...(image !== undefined && { images: image ? [image] : [] }),
        ...(supplierType !== undefined && { supplierType }),
        ...(balance !== undefined && { balance: String(balance) }),
        ...(isActive !== undefined && { isActive }),
        updatedAt: now,
      })
      .where(eq(suppliers.id, id))
      .returning();

    return NextResponse.json({
      success: true,
      data: updated,
      message: 'تم تحديث المورد بنجاح',
    });
  } catch (error) {
    console.error('Error updating supplier:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تحديث المورد' },
      { status: 500 }
    );
  }
}

// حذف مورد (soft delete)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const [existing] = await db.select()
      .from(suppliers)
      .where(eq(suppliers.id, id));

    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'المورد غير موجود' },
        { status: 404 }
      );
    }

    await db.update(suppliers)
      .set({
        isActive: false,
        updatedAt: new Date(),
      })
      .where(eq(suppliers.id, id));

    return NextResponse.json({
      success: true,
      message: 'تم حذف المورد بنجاح',
    });
  } catch (error) {
    console.error('Error deleting supplier:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء حذف المورد' },
      { status: 500 }
    );
  }
}
