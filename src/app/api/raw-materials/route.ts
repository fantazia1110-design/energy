import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import { isolatedTenantMutation } from '@/lib/isolated-tenant-mutation';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { rawMaterials, rawMaterialPrices, categories, suppliers, units, warehouses } from '@/db/schema';
import { eq, desc, ilike, or, and, sql, isNull, type SQL } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { parseSectionValue } from '@/lib/api-section';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';
import { moveStock } from '@/lib/inventory-service';
import { toFixed } from '@/lib/decimal';
import { openingUnitCost } from '@/lib/costing-integrity';

// هذه الواجهة تحتاج قاعدة بيانات وقت التشغيل ولا يمكن توليدها مسبقاً وقت البناء
export const dynamic = 'force-dynamic';

// الحصول على قائمة المواد الخام مع دعم الفلترة حسب القسم والبحث
export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/raw-materials', readList, db);
}

async function readList(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get('search');
    const categoryId = searchParams.get('category');
    const supplierId = searchParams.get('supplier');
    const lowStock = searchParams.get('lowStock');
    const section = parseSectionValue(searchParams.get('section'));
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(500, Math.max(1, parseInt(searchParams.get('limit') || '500', 10) || 500));
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [eq(rawMaterials.isActive, true)];
    if (identity) conditions.push(or(eq(rawMaterials.organizationId, identity.organizationId), isNull(rawMaterials.organizationId))!);
    if (section) conditions.push(eq(rawMaterials.section, section));
    if (search) {
      const searchCondition = or(
        ilike(sql`${rawMaterials.name}->>'ar'`, `%${search}%`),
        ilike(sql`${rawMaterials.name}->>'en'`, `%${search}%`),
        ilike(rawMaterials.code, `%${search}%`)
      );
      if (searchCondition) conditions.push(searchCondition);
    }
    if (categoryId) {
      conditions.push(eq(rawMaterials.categoryId, categoryId));
      if (identity) conditions.push(sql`exists (select 1 from ${categories} where ${categories.id} = ${rawMaterials.categoryId} and (${categories.organizationId} = ${identity.organizationId} or ${categories.organizationId} is null))`);
    }
    if (supplierId) {
      conditions.push(eq(rawMaterials.supplierId, supplierId));
      if (identity) conditions.push(sql`exists (select 1 from ${suppliers} where ${suppliers.id} = ${rawMaterials.supplierId} and (${suppliers.organizationId} = ${identity.organizationId} or ${suppliers.organizationId} is null))`);
    }
    if (lowStock === 'true') conditions.push(sql`${rawMaterials.currentQuantity} <= ${rawMaterials.minStock}`);

    const whereClause = and(...conditions);

    const materials = await database.select({
      id: rawMaterials.id,
      code: rawMaterials.code,
      section: rawMaterials.section,
      name: rawMaterials.name,
      scientificName: rawMaterials.scientificName,
      inciName: rawMaterials.inciName,
      function: rawMaterials.function,
      description: rawMaterials.description,
      usages: rawMaterials.usages,
      categoryId: identity ? categories.id : rawMaterials.categoryId,
      supplierId: identity ? suppliers.id : rawMaterials.supplierId,
      unitId: identity ? units.id : rawMaterials.unitId,
      currentPrice: rawMaterials.currentPrice,
      avgCost: rawMaterials.avgCost,
      currentQuantity: rawMaterials.currentQuantity,
      reservedQuantity: rawMaterials.reservedQuantity,
      minStock: rawMaterials.minStock,
      maxStock: rawMaterials.maxStock,
      storageConditions: rawMaterials.storageConditions,
      safetyInstructions: rawMaterials.safetyInstructions,
      warnings: rawMaterials.warnings,
      emoji: rawMaterials.emoji,
      images: identity ? sql<null>`null::jsonb` : rawMaterials.images,
      documents: identity ? sql<null>`null::jsonb` : rawMaterials.documents,
      substitutes: identity ? sql<null>`null::jsonb` : rawMaterials.substitutes,
      isActive: rawMaterials.isActive,
      sortOrder: rawMaterials.sortOrder,
      createdAt: rawMaterials.createdAt,
      categoryName: categories.name,
      categoryColor: categories.color,
      supplierName: suppliers.name,
      unitSymbol: units.symbol,
      unitName: units.name,
      unitType: units.type,
      warehouseId: identity ? warehouses.id : rawMaterials.warehouseId,
      warehouseName: warehouses.name,
    })
    .from(rawMaterials)
    .leftJoin(categories, identity ? and(eq(rawMaterials.categoryId, categories.id), or(eq(categories.organizationId, identity.organizationId), isNull(categories.organizationId))) : eq(rawMaterials.categoryId, categories.id))
    .leftJoin(suppliers, identity ? and(eq(rawMaterials.supplierId, suppliers.id), or(eq(suppliers.organizationId, identity.organizationId), isNull(suppliers.organizationId))) : eq(rawMaterials.supplierId, suppliers.id))
    .leftJoin(units, identity ? and(eq(rawMaterials.unitId, units.id), or(eq(units.organizationId, identity.organizationId), isNull(units.organizationId))) : eq(rawMaterials.unitId, units.id))
    .leftJoin(warehouses, identity ? and(eq(rawMaterials.warehouseId, warehouses.id), or(eq(warehouses.organizationId, identity.organizationId), isNull(warehouses.organizationId))) : eq(rawMaterials.warehouseId, warehouses.id))
    .where(whereClause)
    // مواد المنظفات مرتبة حسب رقم الكود؛ تبقى الأقسام الأخرى على ترتيب الاسترداد المحفوظ.
    .orderBy(
      sql`case when ${rawMaterials.section} = 'detergents' then regexp_replace(${rawMaterials.code}, '\\d+', '', 'g') end asc nulls last`,
      sql`case when ${rawMaterials.section} = 'detergents' then nullif(regexp_replace(${rawMaterials.code}, '\\D', '', 'g'), '')::numeric end asc nulls last`,
      sql`case when ${rawMaterials.section} <> 'detergents' then ${rawMaterials.sortOrder} end asc nulls last`,
      desc(rawMaterials.createdAt),
      desc(rawMaterials.id)
    )
    .limit(limit)
    .offset(offset);

    // حساب العدد الإجمالي بنفس شروط الفلترة
    const countResult = await database.select({ count: sql<number>`count(*)` })
      .from(rawMaterials)
      .where(whereClause);

    const total = Number(countResult[0]?.count || 0);

    return NextResponse.json({
      success: true,
      data: materials,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching raw materials:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب المواد الخام' },
      { status: 500 }
    );
  }
}

// إضافة مادة خام جديدة
export async function POST(request: NextRequest) {
  return isolatedTenantMutation(request, '/api/raw-materials', null, createOne, db);
}

async function createOne(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const body = await request.json();

    const {
      code,
      name,
      scientificName,
      inciName,
      categoryId,
      supplierId,
      unitId,
      function: materialFunction,
      description,
      usages,
      currentPrice,
      currentQuantity,
      minStock,
      maxStock,
      storageConditions,
      safetyInstructions,
      warnings,
      emoji,
      images,
      documents,
      substitutes,
      sortOrder,
    } = body;

    const section = parseSectionValue(body.section);

    // التحقق من البيانات المطلوبة
    if (!name || !name.ar) {
      return NextResponse.json(
        { success: false, error: 'اسم المادة الخام مطلوب' },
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
    const dupConditions: SQL[] = [eq(rawMaterials.isActive, true), eq(rawMaterials.section, section)];
    if (code) dupConditions.push(eq(rawMaterials.code, code));
    if (name?.ar) dupConditions.push(ilike(sql`${rawMaterials.name}->>'ar'`, name.ar.trim()));

    const existingByCode = code
      ? await database.select({ id: rawMaterials.id, code: rawMaterials.code, name: rawMaterials.name })
          .from(rawMaterials)
          .where(and(eq(rawMaterials.isActive, true), eq(rawMaterials.section, section), eq(rawMaterials.code, code)))
          .limit(1)
      : [];

    const existingByName = name?.ar
      ? await database.select({ id: rawMaterials.id, code: rawMaterials.code, name: rawMaterials.name })
          .from(rawMaterials)
          .where(and(eq(rawMaterials.isActive, true), eq(rawMaterials.section, section), ilike(sql`${rawMaterials.name}->>'ar'`, name.ar.trim())))
          .limit(1)
      : [];

    if (existingByCode.length > 0) {
      return NextResponse.json(
        { success: false, error: `الكود «${code}» موجود مسبقاً — استخدم كوداً غير مكرر.` },
        { status: 409 }
      );
    }

    if (existingByName.length > 0) {
      const exName = (existingByName[0].name as { ar?: string })?.ar || '';
      return NextResponse.json(
        { success: false, error: `المادة «${exName}» موجودة مسبقاً بنفس الاسم في هذا القسم.` },
        { status: 409 }
      );
    }

    const materialId = uuidv4();
    const now = new Date();

    /* الأعمدة دي uuid، والـdropdown بيبعت أحياناً "1" من بيانات
       تجريبية أو من قيمة قديمة. من غير ده Postgres بيرفض
       invalid input syntax for type uuid: "1" ويرجع 500. */
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const asUuid = (v: unknown): string | null => {
      const s = typeof v === 'string' ? v.trim() : '';
      return UUID_RE.test(s) ? s : null;
    };
    const safeCategoryId = asUuid(categoryId);
    const safeSupplierId = asUuid(supplierId);
    const safeUnitId = asUuid(unitId);
    if (categoryId && !safeCategoryId) {
      console.warn('raw-materials POST: categoryId غير صالح، اتخزن null →', categoryId);
    }

    // IDs اللي مش uuid بتتخزن null بدل ما تكسر الطلب كله
    const [newMaterial] = await database.transaction(async (tx) => {
      const [created] = await tx.insert(rawMaterials).values({
        ...(identity && { organizationId: identity.organizationId }),
        id: materialId,
        code: code || `RM-${Date.now()}`,
        section,
        name,
        scientificName,
        inciName,
        categoryId: safeCategoryId,
        supplierId: safeSupplierId,
        unitId: safeUnitId,
        function: materialFunction,
        description,
        usages,
        currentPrice: currentPrice || '0',
        // Opening stock carries a cost (explicit avgCost, else current price)
        // so the first purchase average is not diluted by zero-cost quantity.
        avgCost: toFixed(openingUnitCost({ explicitCost: body.avgCost, currentPrice }), 6),
        currentQuantity: '0',
        reservedQuantity: '0',
        minStock: minStock || '0',
        maxStock,
        warehouseId: asUuid(body.warehouseId),
        storageConditions,
        safetyInstructions,
        warnings,
        emoji: emoji || null,
        images: images || [],
        documents: documents || [],
        substitutes: substitutes || [],
        isActive: true,
        sortOrder: typeof sortOrder === 'number' ? sortOrder : null,
        createdAt: now,
        updatedAt: now,
      }).returning();

      // الرصيد الافتتاحي يمر عبر moveStock حتى يُسجَّل حركة وينسب للمستودع المختار
      const initialQty = parseFloat(currentQuantity || '0') || 0;
      if (initialQty > 0) {
        await moveStock(tx, {
          itemType: 'raw_material',
          itemId: materialId,
          delta: initialQty,
          movementType: 'manual_add',
          referenceType: 'raw_material',
          referenceId: materialId,
          warehouseId: asUuid(body.warehouseId),
          strictWarehouse: Boolean(identity),
          organizationId: identity?.organizationId ?? body.organizationId ?? null,
          notes: 'رصيد افتتاحي للمادة الخام',
        });
      }

      // إذا تم تحديد سعر، نضيفه لسجل الأسعار
      if (currentPrice && parseFloat(currentPrice) > 0) {
        await tx.insert(rawMaterialPrices).values({
          id: uuidv4(),
          rawMaterialId: materialId,
          price: currentPrice,
          effectiveDate: now,
          supplierId: supplierId || null,
          createdAt: now,
        });
      }

      if (!identity) await recordAudit(tx, {
        action: 'create',
        entityType: 'raw_material',
        entityId: materialId,
        newData: { code: created.code, name: created.name, section, currentQuantity: created.currentQuantity },
        ...requestAuditContext(request),
      });
      return [created];
    });

    return NextResponse.json({
      success: true,
      data: newMaterial,
      message: 'تم إضافة المادة الخام بنجاح',
    });
  } catch (error) {
    console.error('Error creating raw material:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إضافة المادة الخام' },
      { status: 500 }
    );
  }
}
