import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import { isolatedTenantMutation } from '@/lib/isolated-tenant-mutation';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { suppliers, rawMaterials } from '@/db/schema';
import { eq, desc, sql, and, ilike, or, isNull } from 'drizzle-orm';
import { requestedSection, invalidSectionParam, sectionGuardFails, isSectionMove, SECTION_MOVE_ERROR } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

// جلب مورد محدد
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return isolatedTenantRead(request, '/api/suppliers', (req, database, identity) => readDetail(req, { params }, database, identity), db);
}

async function readDetail(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  database: NodePgDatabase,
  identity: Readonly<TenantIdentity> | null
) {
  try {
    const { id } = await params;

    const [supplier] = await database.select()
      .from(suppliers)
      .where(and(eq(suppliers.id, id), identity ? or(eq(suppliers.organizationId, identity.organizationId), isNull(suppliers.organizationId)) : undefined));

    if (!supplier || sectionGuardFails(supplier.section, requestedSection(request))) {
      return NextResponse.json(
        { success: false, error: 'المورد غير موجود' },
        { status: 404 }
      );
    }

    // عدد المواد الخام المرتبطة + قيمتها
    const [matStats] = await database.select({
      cnt: sql<number>`count(*)`,
      totalValue: sql<number>`coalesce(sum(${rawMaterials.currentPrice} * ${rawMaterials.currentQuantity}), 0)`,
    })
      .from(rawMaterials)
      .where(and(eq(rawMaterials.supplierId, id), identity ? or(eq(rawMaterials.organizationId, identity.organizationId), isNull(rawMaterials.organizationId)) : undefined));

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
  const { id } = await params;
  return isolatedTenantMutation(request, '/api/suppliers', id, (req, database) => updateOne(req, { params }, database), db);
}

async function updateOne(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  database: NodePgDatabase
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { code, name, contactPerson, phone, email, address, notes, balance, isActive, supplierType, emoji, image } = body;

    const [existing] = await database.select()
      .from(suppliers)
      .where(eq(suppliers.id, id));

    if (!existing || sectionGuardFails(existing.section, requestedSection(request))) {
      return NextResponse.json(
        { success: false, error: 'المورد غير موجود' },
        { status: 404 }
      );
    }
    if (isSectionMove(existing.section, body.section)) {
      return NextResponse.json({ success: false, error: SECTION_MOVE_ERROR }, { status: 400 });
    }

    // رصيد المورد لا يُعدَّل مباشرة — يتغير فقط بالاستلام والدفعات (حركة وقيد).
    // نفس القيمة الحالية مقبولة (استيراد/حفظ نموذج يعيد إرسالها) ولا تُكتب.
    if (balance !== undefined && Number(balance) !== Number(existing.balance)) {
      return NextResponse.json(
        { success: false, error: 'رصيد المورد لا يُعدَّل مباشرة — استخدم استلام مشتريات أو دفعة مورد' },
        { status: 409 }
      );
    }

    // التحقق من عدم تكرار الكود أو الاسم في نفس القسم (باستثناء المورد نفسه)
    const section = existing.section;
    if (code) {
      const dupCode = await database.select({ id: suppliers.id })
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
      const dupName = await database.select({ id: suppliers.id, name: suppliers.name })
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
    const [updated] = await database.update(suppliers)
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
  const { id } = await params;
  return isolatedTenantMutation(request, '/api/suppliers', id, (req, database) => deleteOne(req, { params }, database), db);
}

async function deleteOne(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  database: NodePgDatabase
) {
  try {
    const { id } = await params;

    const [existing] = await database.select()
      .from(suppliers)
      .where(eq(suppliers.id, id));

    if (!existing || sectionGuardFails(existing.section, requestedSection(request))) {
      return NextResponse.json(
        { success: false, error: 'المورد غير موجود' },
        { status: 404 }
      );
    }

    await database.update(suppliers)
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
