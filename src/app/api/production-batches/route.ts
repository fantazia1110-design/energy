import { randomBytes } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { productionBatches, products, formulaVersions, formulas, units } from '@/db/schema';
import { eq, desc, sql, and, or, isNull, isNotNull, gte, lte, type SQL } from 'drizzle-orm';
import { parseSectionValue } from '@/lib/api-section';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';
import { createBatch, ProductionError, serializePlanResponse } from '@/lib/production-service';
import { InventoryError } from '@/lib/inventory-service';
import { UnitConversionError } from '@/lib/units-server';

export const dynamic = 'force-dynamic';

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  if ((error as { code?: unknown }).code === '23505') return true;
  const cause = (error as { cause?: unknown }).cause;
  return Boolean(cause && typeof cause === 'object' && (cause as { code?: unknown }).code === '23505');
}

function productionErrorResponse(error: unknown) {
  if (error instanceof ProductionError) {
    return NextResponse.json(
      { success: false, error: error.message, details: error.details },
      { status: error.status }
    );
  }
  if (error instanceof InventoryError || error instanceof UnitConversionError) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
  console.error('Error creating production batch:', error);
  return NextResponse.json(
    { success: false, error: 'حدث خطأ أثناء إنشاء طلبية التصنيع' },
    { status: 500 }
  );
}

// الحصول على قائمة دفعات التصنيع مع دعم الفلترة حسب القسم
export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/production-batches', readList, db);
}

async function readList(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status');
    const section = parseSectionValue(searchParams.get('section'));
    // قسم مكتوب وغير صالح لا يعني «كل الأقسام».
    if (searchParams.get('section') && !section) {
      return NextResponse.json({ success: false, error: 'القسم غير صالح' }, { status: 400 });
    }
    // فلتر التاريخ: from/to (أو dateFrom/dateTo) على تاريخ البدء المخطط،
    // وبدونه تاريخ الإنشاء — حتى لا تختفي دفعات بلا تاريخ مخطط من الفلتر.
    const fromRaw = searchParams.get('from') || searchParams.get('dateFrom');
    const toRaw = searchParams.get('to') || searchParams.get('dateTo');
    const fromDate = fromRaw ? new Date(fromRaw) : null;
    const toDate = toRaw ? new Date(toRaw) : null;
    if ((fromRaw && Number.isNaN(fromDate!.getTime())) || (toRaw && Number.isNaN(toDate!.getTime()))
      || (fromDate && toDate && fromDate > toDate)) {
      return NextResponse.json({ success: false, error: 'نطاق التاريخ غير صالح' }, { status: 400 });
    }
    if (toDate && /^\d{4}-\d{2}-\d{2}$/.test(toRaw!.trim())) toDate.setHours(23, 59, 59, 999);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(500, Math.max(1, parseInt(searchParams.get('limit') || '100', 10) || 100));
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [];
    if (identity) {
      conditions.push(or(eq(productionBatches.organizationId, identity.organizationId), isNull(productionBatches.organizationId))!);
      conditions.push(isNotNull(products.id));
      conditions.push(or(isNull(productionBatches.formulaVersionId), isNotNull(formulas.id))!);
    }
    if (section) conditions.push(eq(productionBatches.section, section));
    const batchDate = sql`coalesce(${productionBatches.plannedStartDate}, ${productionBatches.createdAt})`;
    if (fromDate) conditions.push(gte(batchDate, fromDate));
    if (toDate) conditions.push(lte(batchDate, toDate));
    if (status) conditions.push(sql`${productionBatches.status}::text = ${status}`);
    const wipStage = searchParams.get('wipStage');
    const qualityResult = searchParams.get('qualityResult');
    /* أعمدة WIP/الجودة (هجرة 024) قد لا توجد في قاعدة الإنتاج لأن
       مستخدمها ليس مالك الجدول فلا يقدر على ALTER — لا تُسقط القائمة
       والرئيسية كلها، بل اعرض القيم الافتراضية حتى تُضاف الأعمدة. */
    const wipCols = await database.execute(sql`
      select column_name from information_schema.columns
      where table_name = 'production_batches'
        and column_name in ('wip_stage','bulk_quantity','quality_result','coa_number','consumption_variance_cost')`);
    const present = new Set((wipCols.rows as Array<{column_name:string}>).map(r => r.column_name));
    const wipField = (col: string, field: unknown, fallback: string) =>
      present.has(col) ? field : sql.raw(fallback);
    if (wipStage && present.has('wip_stage') && ['bulk', 'filling', 'quality_check', 'finished'].includes(wipStage)) {
      conditions.push(eq(productionBatches.wipStage, wipStage));
    }
    if (qualityResult && present.has('quality_result') && ['passed', 'conditional', 'failed'].includes(qualityResult)) {
      conditions.push(eq(productionBatches.qualityResult, qualityResult));
    }
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const batchesList = await database.select({
      id: productionBatches.id,
      batchNumber: productionBatches.batchNumber,
      section: productionBatches.section,
      productId: identity ? products.id : productionBatches.productId,
      // Historical snapshots can embed unverified material data; do not expose them in the pilot.
      formulaSnapshot: identity ? sql<null>`null::jsonb` : productionBatches.formulaSnapshot,
      plannedQuantity: productionBatches.plannedQuantity,
      actualQuantity: productionBatches.actualQuantity,
      wastage: productionBatches.wastage,
      status: productionBatches.status,
      plannedStartDate: productionBatches.plannedStartDate,
      plannedEndDate: productionBatches.plannedEndDate,
      actualStartDate: productionBatches.actualStartDate,
      actualEndDate: productionBatches.actualEndDate,
      totalCost: productionBatches.totalCost,
      costPerUnit: productionBatches.costPerUnit,
      notes: productionBatches.notes,
      wipStage: wipField('wip_stage', productionBatches.wipStage, `'bulk'::varchar`) as typeof productionBatches.wipStage,
      bulkQuantity: wipField('bulk_quantity', productionBatches.bulkQuantity, `null::numeric`) as typeof productionBatches.bulkQuantity,
      qualityResult: wipField('quality_result', productionBatches.qualityResult, `null::varchar`) as typeof productionBatches.qualityResult,
      coaNumber: wipField('coa_number', productionBatches.coaNumber, `null::varchar`) as typeof productionBatches.coaNumber,
      consumptionVarianceCost: wipField('consumption_variance_cost', productionBatches.consumptionVarianceCost, `null::numeric`) as typeof productionBatches.consumptionVarianceCost,
      createdAt: productionBatches.createdAt,
      productName: products.name,
      productCode: products.code,
      formulaVersion: formulaVersions.version,
      unitSymbol: units.symbol,
    })
    .from(productionBatches)
    .leftJoin(products, identity ? and(eq(productionBatches.productId, products.id), or(eq(products.organizationId, identity.organizationId), isNull(products.organizationId))) : eq(productionBatches.productId, products.id))
    .leftJoin(formulaVersions, eq(productionBatches.formulaVersionId, formulaVersions.id))
    .leftJoin(formulas, identity ? and(eq(formulaVersions.formulaId, formulas.id), or(eq(formulas.organizationId, identity.organizationId), isNull(formulas.organizationId))) : eq(formulaVersions.formulaId, formulas.id))
    .leftJoin(units, identity ? and(eq(productionBatches.unitId, units.id), or(eq(units.organizationId, identity.organizationId), isNull(units.organizationId))) : eq(productionBatches.unitId, units.id))
    .where(whereClause)
    .orderBy(desc(productionBatches.createdAt), desc(productionBatches.id))
    .limit(limit)
    .offset(offset);

    const countResult = await database.select({ count: sql<number>`count(*)` })
      .from(productionBatches)
      .leftJoin(products, identity ? and(eq(productionBatches.productId, products.id), or(eq(products.organizationId, identity.organizationId), isNull(products.organizationId))) : eq(productionBatches.productId, products.id))
      .leftJoin(formulaVersions, eq(productionBatches.formulaVersionId, formulaVersions.id))
      .leftJoin(formulas, identity ? and(eq(formulaVersions.formulaId, formulas.id), or(eq(formulas.organizationId, identity.organizationId), isNull(formulas.organizationId))) : eq(formulaVersions.formulaId, formulas.id))
      .where(whereClause);

    const total = Number(countResult[0]?.count || 0);

    return NextResponse.json({
      success: true,
      data: batchesList,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('Error fetching production batches:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب دفعات التصنيع' },
      { status: 500 }
    );
  }
}

// إنشاء طلبية تصنيع جديدة
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      productId,
      plannedQuantity,
      plannedStartDate,
      plannedEndDate,
      notes,
      formulaVersionId,
      excludedPackagingIds,
      reservedPackagingIds,
      consumptionWarehouseId,
      outputWarehouseId,
    } = body;
    const section = parseSectionValue(body.section);

    if (!productId || !plannedQuantity || parseFloat(plannedQuantity) <= 0) {
      return NextResponse.json(
        { success: false, error: 'المنتج والكمية المخططة مطلوبان' },
        { status: 400 }
      );
    }

    if (!section) {
      return NextResponse.json(
        { success: false, error: 'القسم مطلوب (detergents أو cosmetics أو perfumes)' },
        { status: 400 }
      );
    }

    // التحقق من وجود المنتج
    const [product] = await db.select().from(products).where(eq(products.id, productId));
    if (!product || (product.section && product.section !== section)) {
      return NextResponse.json(
        { success: false, error: 'المنتج غير موجود في هذا القسم' },
        { status: 404 }
      );
    }

    const now = new Date();
    const year = now.getFullYear();
    const prefixMap: Record<string, string> = { detergents: 'DET', cosmetics: 'COS', perfumes: 'PRF' };
    const prefix = prefixMap[section] || 'BAT';

    // لا يوجد unique constraint على batch_number في المخطط الحالي (ولا يمكن تعديل
    // الـ schema من هنا). نمنع التصادم بقفل معاملة Postgres advisory يحيط بالعدّ
    // والإدراج معاً، ولو وُجد قيد unique في قاعدة منشورة نضيف لاحقة عشوائية ونعيد المحاولة.
    const lockKey = `production-batch-${prefix}-${year}`;
    let attempt = 0;
    for (;;) {
      try {
        const result = await db.transaction(async (tx) => {
          await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${lockKey})::bigint)`);
          const countResult = await tx.select({ count: sql<number>`count(*)` }).from(productionBatches);
          const suffix = attempt === 0 ? '' : `-${randomBytes(3).toString('hex').toUpperCase()}`;
          const batchNumber = `${prefix}-${year}-${String(Number(countResult[0]?.count || 0) + 1).padStart(3, '0')}${suffix}`;

          const created = await createBatch(tx, {
            section,
            productId,
            plannedQuantity,
            quantityUnitId:body.quantityUnitId || null,
          selectedPackagingId:body.selectedPackagingId || null,
          packagingWarehouseId:body.packagingWarehouseId || null,
          pieceSize:body.pieceSize,
          pieceUnitId:body.pieceUnitId,
            operatingCosts:body.operatingCosts,
            formulaVersionId: formulaVersionId || product.formulaVersionId || null,
            excludedPackagingIds: Array.isArray(excludedPackagingIds) ? excludedPackagingIds : [],
            reservedPackagingIds: Array.isArray(reservedPackagingIds) ? reservedPackagingIds : [],
            plannedStartDate: plannedStartDate ? new Date(plannedStartDate) : null,
            plannedEndDate: plannedEndDate ? new Date(plannedEndDate) : null,
            notes: notes || null,
            batchNumber,
            createdBy: null,
            consumptionWarehouseId: consumptionWarehouseId || null,
            outputWarehouseId: outputWarehouseId || null,
          });
          await recordAudit(tx, {
            action: 'create',
            entityType: 'production_batch',
            entityId: created.batch.id,
            newData: {
              batchNumber: created.batch.batchNumber,
              productId,
              plannedQuantity,
              status: created.status,
            },
            ...requestAuditContext(request),
          });
          return created;
        });

        return NextResponse.json({
          success: true,
          data: result.batch,
          plan: serializePlanResponse(result.plan),
          status: result.status,
          message:
            result.status === 'shortage'
              ? 'تم إنشاء أمر التصنيع — توجد نواقص في المخزون'
              : 'تم إنشاء أمر التصنيع وهو جاهز للبدء',
        });
      } catch (error) {
        if (attempt++ < 2 && isUniqueViolation(error)) continue;
        return productionErrorResponse(error);
      }
    }
  } catch (error) {
    return productionErrorResponse(error);
  }
}
