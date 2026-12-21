import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import { isolatedTenantMutation } from '@/lib/isolated-tenant-mutation';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { suppliers, rawMaterials, categories } from '@/db/schema';
import { eq, desc, sql, and, ilike, or, isNull, type SQL } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { parseSectionValue } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

// الحصول على قائمة الموردين مع دعم الفلترة حسب القسم
export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/suppliers', readList, db);
}

async function readList(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get('search');
    const section = parseSectionValue(searchParams.get('section'));
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(500, Math.max(1, parseInt(searchParams.get('limit') || '100', 10) || 100));
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [];
    if (identity) conditions.push(or(eq(suppliers.organizationId, identity.organizationId), isNull(suppliers.organizationId))!);
    if (section) conditions.push(eq(suppliers.section, section));
    if (search) {
      const searchCondition = or(
        ilike(sql`${suppliers.name}->>'ar'`, `%${search}%`),
        ilike(sql`${suppliers.name}->>'en'`, `%${search}%`),
        ilike(suppliers.phone, `%${search}%`)
      );
      if (searchCondition) conditions.push(searchCondition);
    }
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    /* أعمدة صريحة كبقية القوائم (خامات/منتجات/إنتاج): select() الكامل كان
       يطلب suppliers.tax_number (هجرة 025) فيسقط تحميل الموردين في الرئيسية
       كلما تأخرت الهجرة عن النشر. الرقم الضريبي يرجع من تفاصيل المورد. */
    const suppliersList = await database.select({
      id: suppliers.id,
      organizationId: suppliers.organizationId,
      section: suppliers.section,
      code: suppliers.code,
      name: suppliers.name,
      contactPerson: suppliers.contactPerson,
      phone: suppliers.phone,
      email: suppliers.email,
      address: suppliers.address,
      taxNumber: sql<string | null>`null`,
      notes: suppliers.notes,
      emoji: suppliers.emoji,
      images: suppliers.images,
      supplierType: suppliers.supplierType,
      balance: suppliers.balance,
      isActive: suppliers.isActive,
      createdAt: suppliers.createdAt,
      updatedAt: suppliers.updatedAt,
    })
      .from(suppliers)
      .where(whereClause)
      .orderBy(desc(suppliers.createdAt))
      .limit(limit)
      .offset(offset);

    const supplierIds = suppliersList.map(s => s.id);

    let materialsCounts: { supplierId: string | null; cnt: number; totalValue: number }[] = [];

    if (supplierIds.length > 0) {
      materialsCounts = await database.select({
        supplierId: rawMaterials.supplierId,
        cnt: sql<number>`count(*)`,
        totalValue: sql<number>`coalesce(sum(${rawMaterials.currentPrice} * ${rawMaterials.currentQuantity}), 0)`,
      })
        .from(rawMaterials)
        .where(and(
          eq(rawMaterials.isActive, true),
          identity ? or(eq(rawMaterials.organizationId, identity.organizationId), isNull(rawMaterials.organizationId)) : undefined,
          sql`${rawMaterials.supplierId} IN ${supplierIds}`
        ))
        .groupBy(rawMaterials.supplierId);
    }

    const matsCountBySupplier: Record<string, { count: number; totalValue: number }> = {};
    materialsCounts.forEach(r => { matsCountBySupplier[r.supplierId!] = { count: Number(r.cnt), totalValue: Number(r.totalValue) }; });

    const enriched = suppliersList.map(s => ({
      ...s,
      materialsCount: matsCountBySupplier[s.id]?.count || 0,
      totalMaterialsValue: matsCountBySupplier[s.id]?.totalValue || 0,
    }));

    const countResult = await database.select({ count: sql<number>`count(*)` })
      .from(suppliers)
      .where(whereClause);

    const total = Number(countResult[0]?.count || 0);

    return NextResponse.json({
      success: true,
      data: enriched,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('Error fetching suppliers:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب الموردين' },
      { status: 500 }
    );
  }
}

// إضافة مورد جديد
export async function POST(request: NextRequest) {
  return isolatedTenantMutation(request, '/api/suppliers', null, createOne, db);
}

async function createOne(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const body = await request.json();
    const { code, name, contactPerson, phone, email, address, notes, emoji, image, supplierType } = body;
    const section = parseSectionValue(body.section);

    if (!name || !name.ar) {
      return NextResponse.json(
        { success: false, error: 'اسم المورد مطلوب' },
        { status: 400 }
      );
    }

    if (!section) {
      return NextResponse.json(
        { success: false, error: 'القسم مطلوب (detergents أو cosmetics أو perfumes)' },
        { status: 400 }
      );
    }

    // التحقق من عدم تكرار الكود أو الاسم داخل نفس القسم
    if (code) {
      const dupCode = await database.select({ id: suppliers.id })
        .from(suppliers)
        .where(and(eq(suppliers.isActive, true), eq(suppliers.section, section), eq(suppliers.code, code)))
        .limit(1);
      if (dupCode.length > 0) {
        return NextResponse.json(
          { success: false, error: `الكود «${code}» موجود مسبقاً — استخدم كوداً غير مكرر.` },
          { status: 409 }
        );
      }
    }
    if (name?.ar) {
      const dupName = await database.select({ id: suppliers.id, name: suppliers.name })
        .from(suppliers)
        .where(and(eq(suppliers.isActive, true), eq(suppliers.section, section), ilike(sql`${suppliers.name}->>'ar'`, name.ar.trim())))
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
    const [newSupplier] = await database.insert(suppliers).values({
      ...(identity && { organizationId: identity.organizationId }),
      id: uuidv4(),
      section,
      code: code || `SUP-${Date.now()}`,
      name,
      contactPerson,
      phone,
      email,
      address,
      notes,
      emoji: emoji || null,
      images: image ? [image] : [],
      supplierType: supplierType || 'raw_materials',
      balance: '0',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    }).returning();

    return NextResponse.json({
      success: true,
      data: newSupplier,
      message: 'تم إضافة المورد بنجاح',
    });
  } catch (error) {
    console.error('Error creating supplier:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إضافة المورد' },
      { status: 500 }
    );
  }
}
