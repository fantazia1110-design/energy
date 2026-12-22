import {getSessionFromRequest,checkMutationOriginAndCsrf} from '@/lib/auth';
import {OPERATING_COST_FIELDS} from '@/lib/production-costs';
﻿import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { productionBatches, products, formulaVersions, formulas, warehouses } from '@/db/schema';
import { eq, and, or, isNull, isNotNull, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import {
  advanceWipStage,
  assertCoaNumberAvailable,
  cancelBatch,
  deleteUntouchedDraft,
  buildBatchPlan,
  completeBatch,
  computeProductionPlan,
  validateProductionPieceSpec,
  derivePlanStatus,
  pauseBatch,
  ProductionError,
  resumeBatch,
  serializePlan,
  serializePlanResponse,
  startBatch,
  type CompleteBatchParams,
} from '@/lib/production-service';
import { dec, toFixed, add, div } from '@/lib/decimal';
import { normalizeCoaNumber, normalizeQualityResult } from '@/lib/production-wip';
import { InventoryError } from '@/lib/inventory-service';
import { UnitConversionError } from '@/lib/units-server';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';
import { requestedSection, invalidSectionParam, sectionGuardFails, isSectionMove, SECTION_MOVE_ERROR } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

function errorResponse(error: unknown) {
  if (error instanceof ProductionError) {
    return NextResponse.json(
      { success: false, error: error.message, details: error.details },
      { status: error.status }
    );
  }
  if (error instanceof InventoryError) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
  if (error instanceof UnitConversionError) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
  console.error('Error handling production batch:', error);
  return NextResponse.json(
    { success: false, error: 'حدث خطأ أثناء معالجة دفعة التصنيع' },
    { status: 500 }
  );
}

// جلب دفعة تصنيع واحدة
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return isolatedTenantRead(request, '/api/production-batches', (req, database, identity) => readDetail(req, { params }, database, identity), db);
}

async function readDetail(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  database: NodePgDatabase,
  identity: Readonly<TenantIdentity> | null,
) {
  try {
    const { id } = await params;
    const consumptionWarehouse = alias(warehouses, 'consumption_warehouse');
    const outputWarehouse = alias(warehouses, 'output_warehouse');

    const [batch] = await database
      .select({
        id: productionBatches.id,
        batchNumber: productionBatches.batchNumber,
        section: productionBatches.section,
        productId: productionBatches.productId,
        formulaVersionId: productionBatches.formulaVersionId,
        plannedQuantity: productionBatches.plannedQuantity,
        actualQuantity: productionBatches.actualQuantity,
        wastage: productionBatches.wastage,
        wastageReason: productionBatches.wastageReason,
        status: productionBatches.status,
        reservationStatus: productionBatches.reservationStatus,
        // Historical snapshots may contain unverified cross-tenant material data.
        formulaSnapshot: identity ? sql<null>`null::jsonb` : productionBatches.formulaSnapshot,
        plannedStartDate: productionBatches.plannedStartDate,
        plannedEndDate: productionBatches.plannedEndDate,
        consumptionWarehouseId: identity ? consumptionWarehouse.id : productionBatches.consumptionWarehouseId,
        outputWarehouseId: identity ? outputWarehouse.id : productionBatches.outputWarehouseId,
        actualStartDate: productionBatches.actualStartDate,
        actualEndDate: productionBatches.actualEndDate,
        rawMaterialsCost: productionBatches.rawMaterialsCost,
        packagingCost: productionBatches.packagingCost,
        laborCost: productionBatches.laborCost,
        electricityCost: productionBatches.electricityCost,
        waterCost: productionBatches.waterCost,
        transportCost: productionBatches.transportCost,
        overheadCost: productionBatches.overheadCost,
        otherCosts: productionBatches.otherCosts,
        totalCost: productionBatches.totalCost,
        costPerUnit: productionBatches.costPerUnit,
        notes: productionBatches.notes,
        qualityNotes: productionBatches.qualityNotes,
        wipStage: productionBatches.wipStage,
        bulkQuantity: productionBatches.bulkQuantity,
        qualityResult: productionBatches.qualityResult,
        coaNumber: productionBatches.coaNumber,
        qualityCheckedBy: productionBatches.qualityCheckedBy,
        qualityCheckedAt: productionBatches.qualityCheckedAt,
        consumptionVarianceCost: productionBatches.consumptionVarianceCost,
        createdAt: productionBatches.createdAt,
        productName: products.name,
        productCode: products.code,
        productStock: products.currentQuantity,
      })
      .from(productionBatches)
      .leftJoin(products, identity ? and(eq(productionBatches.productId, products.id), or(eq(products.organizationId, identity.organizationId), isNull(products.organizationId))) : eq(productionBatches.productId, products.id))
      .leftJoin(formulaVersions, eq(productionBatches.formulaVersionId, formulaVersions.id))
      .leftJoin(formulas, identity ? and(eq(formulaVersions.formulaId, formulas.id), or(eq(formulas.organizationId, identity.organizationId), isNull(formulas.organizationId))) : eq(formulaVersions.formulaId, formulas.id))
      .leftJoin(consumptionWarehouse, identity ? and(eq(productionBatches.consumptionWarehouseId, consumptionWarehouse.id), or(eq(consumptionWarehouse.organizationId, identity.organizationId), isNull(consumptionWarehouse.organizationId))) : eq(productionBatches.consumptionWarehouseId, consumptionWarehouse.id))
      .leftJoin(outputWarehouse, identity ? and(eq(productionBatches.outputWarehouseId, outputWarehouse.id), or(eq(outputWarehouse.organizationId, identity.organizationId), isNull(outputWarehouse.organizationId))) : eq(productionBatches.outputWarehouseId, outputWarehouse.id))
      .where(and(eq(productionBatches.id, id), identity ? or(eq(productionBatches.organizationId, identity.organizationId), isNull(productionBatches.organizationId)) : undefined,
        identity ? isNotNull(products.id) : undefined,
        identity ? or(isNull(productionBatches.formulaVersionId), isNotNull(formulas.id)) : undefined));

    if (!batch || sectionGuardFails(batch.section, requestedSection(_request))) {
      return NextResponse.json(
        { success: false, error: 'دفعة التصنيع غير موجودة' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: batch });
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * تحديث / تشغيل دفعة التصنيع.
 * action: start | complete | cancel، أو status: in_progress | completed | cancelled.
 * الإكمال يستهلك المواد الخام والتعبئة مرة واحدة ويضيف المنتج النهائي داخل معاملة واحدة.
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const [guardRow] = await db.select({ section: productionBatches.section }).from(productionBatches).where(eq(productionBatches.id, id)).limit(1);
    if (!guardRow || sectionGuardFails(guardRow.section, requestedSection(request))) {
      return NextResponse.json({ success: false, error: 'دفعة التصنيع غير موجودة' }, { status: 404 });
    }
    if (isSectionMove(guardRow.section, body.section)) {
      return NextResponse.json({ success: false, error: SECTION_MOVE_ERROR }, { status: 400 });
    }

    const action: 'start' | 'complete' | 'cancel' | 'pause' | 'resume' | 'wip_stage' | 'update' =
      body.action === 'start' || body.status === 'in_progress'
        ? 'start'
        : body.action === 'complete' || body.status === 'completed'
          ? 'complete'
          : body.action === 'cancel' || body.status === 'cancelled'
            ? 'cancel'
            : body.action === 'pause'
              ? 'pause'
              : body.action === 'resume'
                ? 'resume'
                : body.action === 'wip_stage'
                  ? 'wip_stage'
                  : 'update';

    if (action === 'start') {
      const result = await db.transaction(async (tx) => {
        const declaration = body.packagingDeclaration;
        const started = await startBatch(tx, id, declaration?.confirmed === true ? {
          confirmed: true, note: typeof declaration.note === 'string' ? declaration.note.slice(0,2000) : '',
        } : undefined);
        await recordAudit(tx, {
          action: 'start',
          entityType: 'production_batch',
          entityId: id,
          newData: { status: 'in_progress', reservationStatus: 'reserved', packagingDeclaration: (started.batch?.formulaSnapshot as Record<string, unknown> | null)?.packagingDeclaration },
          ...requestAuditContext(request),
        });
        return started;
      });
      return NextResponse.json({
        success: true,
        data: result.batch,
        plan: serializePlanResponse(result.plan),
        message: result.alreadyReserved
          ? 'المواد محجوزة مسبقاً لهذه الدفعة'
          : 'تم بدء التصنيع وحجز المواد المطلوبة',
      });
    }

    if (action === 'wip_stage') {
      const result = await db.transaction(async (tx) => {
        const updated = await advanceWipStage(tx, id, String(body.wipStage ?? ''), {
          bulkQuantity: body.bulkQuantity,
        });
        await recordAudit(tx, {
          action: 'wip_stage',
          entityType: 'production_batch',
          entityId: id,
          newData: { wipStage: updated.wipStage, status: updated.status, bulkQuantity: updated.bulkQuantity },
          ...requestAuditContext(request),
        });
        return updated;
      });
      return NextResponse.json({
        success: true,
        data: result,
        message: 'تم نقل أمر التصنيع لمرحلة التشغيل التالية',
      });
    }

    if (action === 'complete') {
      if (body.actualConsumption !== undefined && (!Array.isArray(body.actualConsumption) || body.actualConsumption.length > 500)) {
        throw new ProductionError('الاستهلاك الفعلي غير صالح', { status: 422 });
      }
      const completeParams: CompleteBatchParams = {
        actualQuantity: body.actualQuantity,
        wastage: body.wastage,
        wastageReason: body.wastageReason,
        qualityNotes: body.qualityNotes,
        qualityResult: typeof body.qualityResult === 'string' ? body.qualityResult : undefined,
        coaNumber: typeof body.coaNumber === 'string' ? body.coaNumber : undefined,
        qualityCheckedBy: typeof body.qualityCheckedBy === 'string' ? body.qualityCheckedBy.slice(0, 120) : undefined,
        bulkQuantity: body.bulkQuantity,
        actualConsumption: Array.isArray(body.actualConsumption)
          ? body.actualConsumption.map((line: { kind?: unknown; id?: unknown; actualQuantity?: unknown }) => ({
              kind: line?.kind as 'raw_material' | 'packaging',
              id: String(line?.id ?? ''),
              actualQuantity: line?.actualQuantity as string,
            }))
          : undefined,
        laborCost: body.laborCost,
        electricityCost: body.electricityCost,
        waterCost: body.waterCost,
        transportCost: body.transportCost,
        overheadCost: body.overheadCost,
        otherCosts: body.otherCosts,
      };
      const result = await db.transaction(async (tx) => {
        const completed = await completeBatch(tx, id, completeParams);
        await recordAudit(tx, {
          action: 'complete',
          entityType: 'production_batch',
          entityId: id,
          newData: {
            status: 'completed',
            actualQuantity: completed.batch.actualQuantity,
            totalCost: completed.batch.totalCost,
            costPerUnit: completed.batch.costPerUnit,
            wipStage: completed.batch.wipStage,
            qualityResult: completed.batch.qualityResult,
            coaNumber: completed.batch.coaNumber,
            consumptionVarianceCost: completed.batch.consumptionVarianceCost,
          },
          ...requestAuditContext(request),
        });
        return completed;
      });
      return NextResponse.json({
        success: true,
        data: result.batch,
        plan: serializePlanResponse(result.plan),
        consumed: result.consumed,
        variance: result.variance,
        bulkYield: result.bulkYield,
        totalCost: toFixed(result.totalCost, 4),
        costPerUnit: toFixed(result.costPerUnit, 4),
        message: 'تم إكمال الدفعة واستهلاك المواد وإضافة المنتج للمخزون',
      });
    }

    if (action === 'cancel') {
      const result = await db.transaction(async (tx) => {
        const cancelled = await cancelBatch(tx, id);
        await recordAudit(tx, {
          action: 'cancel',
          entityType: 'production_batch',
          entityId: id,
          newData: { status: 'cancelled' },
          ...requestAuditContext(request),
        });
        return cancelled;
      });
      return NextResponse.json({
        success: true,
        data: result,
        message: 'تم إلغاء دفعة التصنيع وتحرير الحجوزات',
      });
    }

    if (action === 'pause') {
      const result = await db.transaction(async (tx) => {
        const paused = await pauseBatch(tx, id);
        await recordAudit(tx, {
          action: 'pause',
          entityType: 'production_batch',
          entityId: id,
          newData: { status: 'paused' },
          ...requestAuditContext(request),
        });
        return paused;
      });
      return NextResponse.json({
        success: true,
        data: result,
        message: 'تم إيقاف أمر التصنيع مؤقتاً',
      });
    }

    if (action === 'resume') {
      const result = await db.transaction(async (tx) => {
        const resumed = await resumeBatch(tx, id);
        await recordAudit(tx, {
          action: 'resume',
          entityType: 'production_batch',
          entityId: id,
          newData: { status: resumed.status, wipStage: resumed.wipStage },
          ...requestAuditContext(request),
        });
        return resumed;
      });
      return NextResponse.json({
        success: true,
        data: result,
        message: 'تم استئناف أمر التصنيع',
      });
    }

    // تعديل بيانات أساسية فقط — لا يسمح بتغيير الكمية بعد الحجز
    const [existing] = await db
      .select()
      .from(productionBatches)
      .where(eq(productionBatches.id, id));
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'دفعة التصنيع غير موجودة' },
        { status: 404 }
      );
    }

    if (
      body.plannedQuantity !== undefined &&
      existing.reservationStatus === 'reserved' &&
      Number(body.plannedQuantity) !== Number(existing.plannedQuantity)
    ) {
      return NextResponse.json(
        { success: false, error: 'لا يمكن تغيير كمية دفعة محجوزة. ألغِ الحجز أولاً.' },
        { status: 400 }
      );
    }

    /* بيانات الجودة والخلطة جزء من سجل الدفعة: لا تعديل بعد الإغلاق،
       ولا قيم غير صالحة تتحول صامتًا إلى null. */
    const closedBatch = ['completed', 'cancelled'].includes(existing.status);
    const qualityFieldsTouched = ['qualityNotes', 'qualityResult', 'coaNumber', 'qualityCheckedBy', 'bulkQuantity']
      .some((key) => body[key] !== undefined);
    if (closedBatch && qualityFieldsTouched) {
      return NextResponse.json(
        { success: false, error: 'لا يمكن تعديل بيانات الجودة أو الخلطة لأمر مغلق' },
        { status: 422 }
      );
    }
    let qualityResultPatch: string | null | undefined;
    if (body.qualityResult !== undefined) {
      qualityResultPatch = body.qualityResult === null || body.qualityResult === ''
        ? null
        : normalizeQualityResult(body.qualityResult);
      if (body.qualityResult && !qualityResultPatch) {
        return NextResponse.json({ success: false, error: 'نتيجة فحص الجودة غير صالحة' }, { status: 422 });
      }
    }
    let coaPatch: string | null | undefined;
    if (body.coaNumber !== undefined) {
      try {
        coaPatch = normalizeCoaNumber(body.coaNumber);
      } catch (error) {
        return NextResponse.json(
          { success: false, error: error instanceof Error ? error.message : 'رقم شهادة التحليل COA غير صالح' },
          { status: 422 }
        );
      }
    }
    let bulkPatch: string | null | undefined;
    if (body.bulkQuantity !== undefined) {
      if (body.bulkQuantity === null || body.bulkQuantity === '') bulkPatch = null;
      else if (!/^-?\d+(\.\d+)?$/.test(String(body.bulkQuantity).trim())) {
        return NextResponse.json({ success: false, error: 'كمية الخلطة غير صالحة' }, { status: 422 });
      } else {
        const bulk = dec(body.bulkQuantity);
        if (bulk < 0n) {
          return NextResponse.json({ success: false, error: 'كمية الخلطة لا يمكن أن تكون سالبة' }, { status: 422 });
        }
        bulkPatch = toFixed(bulk, 4);
      }
    }
    const qualityTouched = ['qualityNotes', 'qualityResult', 'coaNumber', 'qualityCheckedBy']
      .some((key) => body[key] !== undefined);

    const now = new Date();
    const [updated] = await db.transaction(async (tx) => {
      if (coaPatch) await assertCoaNumberAvailable(tx, id, existing.organizationId, coaPatch);
      /* حذف/إرجاع/حجز عبوة من الدفعة → نعيد حساب الخطة والتكلفة والحالة */
      let planPatch: Record<string, unknown> = {};
      const hasExcluded = Array.isArray(body.excludedPackagingIds);
      const hasReserved = Array.isArray(body.reservedPackagingIds);
      if ((body.packagingWarehouseId !== undefined || body.selectedPackagingId !== undefined || hasExcluded || hasReserved || body.quantityUnitId !== undefined || body.pieceSize !== undefined || body.pieceUnitId !== undefined || body.plannedQuantity !== undefined || body.formulaVersionId !== undefined) && (existing.reservationStatus === 'reserved' || ['in_progress','paused','quality_check','completed','cancelled'].includes(existing.status))) {
        throw new ProductionError('لا يمكن تغيير العبوات بعد بدء التنفيذ أو إغلاق الأمر');
      }
      if (body.packagingWarehouseId !== undefined || body.selectedPackagingId !== undefined || hasExcluded || hasReserved || body.plannedQuantity !== undefined || body.formulaVersionId !== undefined || body.pieceSize !== undefined || body.pieceUnitId !== undefined || body.quantityUnitId !== undefined) {
        const plannedQty =
          body.plannedQuantity !== undefined ? String(body.plannedQuantity) : existing.plannedQuantity;
        const snap = (existing.formulaSnapshot ?? null) as {
          selectedPackagingId?: string | null;
          packagingWarehouseId?: string | null;
          excludedPackagingIds?: unknown;
          reservedPackagingIds?: unknown;
          pieceSpec?:{size:string;unitId:string};
        } | null;
        const prevExcluded = Array.isArray(snap?.excludedPackagingIds)
          ? (snap.excludedPackagingIds as unknown[]).map((v) => String(v))
          : [];
        const prevReserved = Array.isArray(snap?.reservedPackagingIds)
          ? (snap.reservedPackagingIds as unknown[]).map((v) => String(v))
          : [];
        const nextExcluded = hasExcluded
          ? (body.excludedPackagingIds as unknown[]).map((v) => String(v))
          : prevExcluded;
        const nextReserved = (
          hasReserved ? (body.reservedPackagingIds as unknown[]) : prevReserved
        )
          .map((v) => String(v))
          .filter((v) => !nextExcluded.includes(v));

        const plan = await computeProductionPlan(tx, {
          productId: existing.productId,
          plannedQuantity: dec(plannedQty),
          quantityUnitId:body.quantityUnitId || null,
          pieceSize:body.pieceSize ?? snap?.pieceSpec?.size,
          pieceUnitId:body.pieceUnitId ?? snap?.pieceSpec?.unitId,
          formulaVersionId: body.formulaVersionId || existing.formulaVersionId,
          packagingWarehouseId:body.packagingWarehouseId !== undefined ? body.packagingWarehouseId || null : snap?.packagingWarehouseId,
          selectedPackagingId:body.selectedPackagingId !== undefined ? body.selectedPackagingId : snap?.selectedPackagingId,
          excludedPackagingIds: nextExcluded,
          reservedPackagingIds: nextReserved,
        });
        await validateProductionPieceSpec(tx,plan);
        planPatch = {
          plannedQuantity:toFixed(plan.plannedQuantity,4),
          formulaVersionId:plan.formulaVersionId,
          formulaSnapshot: serializePlan(plan),
          rawMaterialsCost: toFixed(plan.rawMaterialsCost, 4),
          packagingCost: toFixed(plan.packagingCost, 4),
          totalCost: toFixed(plan.totalCost, 4),
          /* لا نغيّر الحالة بعد بدء التصنيع أو إكماله */
          ...(['draft', 'planned', 'awaiting_stock', 'shortage', 'ready'].includes(existing.status)
            ? { status: derivePlanStatus(plan) }
            : {}),
        };
      }

      if(body.operatingCosts !== undefined || planPatch.totalCost !== undefined) {
        if(body.operatingCosts !== undefined && (!body.operatingCosts || typeof body.operatingCosts!=='object' || Array.isArray(body.operatingCosts))) throw new ProductionError('تكاليف التشغيل غير صالحة');
        if(['completed','cancelled'].includes(existing.status)) throw new ProductionError('لا يمكن تعديل تكلفة أمر مغلق');
        const costPlan=await buildBatchPlan(tx,id);
        let sum=add(dec(planPatch.rawMaterialsCost as string ?? toFixed(costPlan.rawMaterialsCost,4)),dec(planPatch.packagingCost as string ?? toFixed(costPlan.packagingCost,4)));
        for(const [key] of OPERATING_COST_FIELDS) {
          const value=dec(body.operatingCosts?.[key] ?? existing[key] ?? '0');
          if(value<0n) throw new ProductionError('تكاليف التشغيل لا يمكن أن تكون سالبة');
          planPatch[key]=toFixed(value,4);sum=add(sum,value);
        }
        planPatch.totalCost=toFixed(sum,4);
        planPatch.costPerUnit=toFixed(div(sum,dec(planPatch.plannedQuantity as string ?? existing.plannedQuantity)),4);
      }
      const [row] = await tx
        .update(productionBatches)
        .set({
          ...planPatch,
          ...(body.plannedQuantity !== undefined && {
            plannedQuantity: String(planPatch.plannedQuantity ?? body.plannedQuantity),
          }),
          ...(body.consumptionWarehouseId !== undefined &&
            ['draft', 'planned', 'awaiting_stock', 'shortage', 'ready'].includes(existing.status) && {
              consumptionWarehouseId: body.consumptionWarehouseId || null,
            }),
          ...(body.outputWarehouseId !== undefined &&
            ['draft', 'planned', 'awaiting_stock', 'shortage', 'ready'].includes(existing.status) && {
              outputWarehouseId: body.outputWarehouseId || null,
            }),
          ...(body.actualQuantity !== undefined && {
            actualQuantity: String(body.actualQuantity),
          }),
          ...(body.wastage !== undefined && { wastage: String(body.wastage) }),
          ...(body.wastageReason !== undefined && { wastageReason: body.wastageReason }),
          ...(body.plannedStartDate !== undefined && {
            plannedStartDate: body.plannedStartDate ? new Date(body.plannedStartDate) : null,
          }),
          ...(body.plannedEndDate !== undefined && {
            plannedEndDate: body.plannedEndDate ? new Date(body.plannedEndDate) : null,
          }),
          ...(body.notes !== undefined && { notes: body.notes }),
          ...(body.qualityNotes !== undefined && { qualityNotes: body.qualityNotes }),
          ...(qualityResultPatch !== undefined && { qualityResult: qualityResultPatch }),
          ...(coaPatch !== undefined && { coaNumber: coaPatch }),
          ...(body.qualityCheckedBy !== undefined && { qualityCheckedBy: typeof body.qualityCheckedBy === 'string' ? body.qualityCheckedBy.trim().slice(0, 120) || null : null }),
          ...(qualityTouched && { qualityCheckedAt: now }),
          ...(bulkPatch !== undefined && { bulkQuantity: bulkPatch }),
          updatedAt: now,
        })
        .where(eq(productionBatches.id, id))
        .returning();
      await recordAudit(tx, {
        action: 'update',
        entityType: 'production_batch',
        entityId: id,
        newData: { plannedQuantity: row.plannedQuantity, actualQuantity: row.actualQuantity, wipStage: row.wipStage, bulkQuantity: row.bulkQuantity, qualityResult: row.qualityResult, coaNumber: row.coaNumber },
        ...requestAuditContext(request),
      });
      return [row];
    });

    return NextResponse.json({
      success: true,
      data: updated,
      message: 'تم تحديث دفعة التصنيع',
    });
  } catch (error) {
    return errorResponse(error);
  }
}

// إلغاء دفعة التصنيع وتحرير حجوزاتها
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session=await getSessionFromRequest(request.headers);
    if(!session)return NextResponse.json({success:false,error:'سجّل الدخول لإلغاء أو حذف الطلبية'},{status:401});
    if(!checkMutationOriginAndCsrf(request.headers,session))return NextResponse.json({success:false,error:'طلب غير موثوق'},{status:403});
    const { id } = await params;
    const permanent=request.nextUrl.searchParams.get('mode')==='delete';
    const result = await db.transaction(async (tx) => {
      const [owned]=await tx.select().from(productionBatches).where(eq(productionBatches.id,id)).for('update').limit(1);
      if(!owned || (owned.organizationId && owned.organizationId!==session.organizationId) || sectionGuardFails(owned.section, requestedSection(request)))throw new ProductionError('الطلبية غير موجودة',{status:404});
      const cancelled = permanent?await deleteUntouchedDraft(tx,id):await cancelBatch(tx, id);
      await recordAudit(tx, {
        action: permanent?'delete':'cancel',
        entityType: 'production_batch',
        entityId: id,
        newData: permanent?{deletedDraft:true}:{ status: 'cancelled' },
        ...requestAuditContext(request),
      });
      return cancelled;
    });
    return NextResponse.json({
      success: true,
      data: result,
      message: permanent?'تم حذف المسودة غير المنفذة':'تم إلغاء دفعة التصنيع وتحرير الحجوزات',
    });
  } catch (error) {
    return errorResponse(error);
  }
}
