import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import {productionBatches} from '@/db/schema';
import {eq} from 'drizzle-orm';
import { buildBatchPlan, computeProductionPlan, ProductionError, serializePlanResponse } from '@/lib/production-service';
import { InventoryError } from '@/lib/inventory-service';
import { UnitConversionError } from '@/lib/units-server';
import { requestedSection, sectionGuardFails } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

/** يعرض خطة المواد المطلوبة والنواقص قبل بدء التصنيع */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const [guardRow] = await db.select({ section: productionBatches.section }).from(productionBatches).where(eq(productionBatches.id, id)).limit(1);
    if (!guardRow || sectionGuardFails(guardRow.section, requestedSection(request))) {
      return NextResponse.json({ success: false, error: 'أمر التصنيع غير موجود' }, { status: 404 });
    }
    const override = request.nextUrl.searchParams.get('quantity');
    /* basis=completion: خطة الإتمام نفسها (فعلي+هالك، بلا هالك معمل مخطط)
       حتى يطابق «المخطط» المعروض بجوار الاستهلاك الفعلي ما سيُسجَّل انحرافه. */
    const completionBasis = request.nextUrl.searchParams.get('basis') === 'completion';
    const plan = await db.transaction(async (tx) =>
      completionBasis
        ? buildBatchPlan(tx, id, override ?? undefined, { applyLabWastage: false })
        :
      request.nextUrl.searchParams.get('quantityUnitId') ? (async()=>{
        const [batch]=await tx.select().from(productionBatches).where(eq(productionBatches.id,id)).limit(1);
        if(!batch) throw new ProductionError('أمر التصنيع غير موجود',{status:404});
        const snap=batch.formulaSnapshot as {excludedPackagingIds?:string[];reservedPackagingIds?:string[];pieceSpec?:{size:string;unitId:string}}|null;
        const result=await computeProductionPlan(tx,{pieceSize:snap?.pieceSpec?.size,pieceUnitId:snap?.pieceSpec?.unitId,productId:batch.productId,plannedQuantity:override ?? batch.plannedQuantity,quantityUnitId:request.nextUrl.searchParams.get('quantityUnitId'),formulaVersionId:batch.formulaVersionId,excludedPackagingIds:snap?.excludedPackagingIds,reservedPackagingIds:snap?.reservedPackagingIds});
        return {...result,batchId:id,batchNumber:batch.batchNumber};
      })() : buildBatchPlan(tx, id, override ?? undefined)
    );

    return NextResponse.json({
      success: true,
      data: {
        ...serializePlanResponse(plan),
        batchId: plan.batchId,
        batchNumber: plan.batchNumber,
        canStart: plan.shortages.length === 0,
      },
    });
  } catch (error) {
    if (error instanceof ProductionError) {
      return NextResponse.json(
        { success: false, error: error.message, details: error.details },
        { status: error.status }
      );
    }
    if (error instanceof InventoryError || error instanceof UnitConversionError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('Error building production plan:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء حساب احتياجات التصنيع' },
      { status: 500 }
    );
  }
}
