import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { rawMaterials, packagingItems, productionBatches } from '@/db/schema';
import { eq, inArray } from 'drizzle-orm';
import { buildBatchPlan, ProductionError } from '@/lib/production-service';
import { createPurchaseOrdersFromShortages, PurchaseError } from '@/lib/purchasing-service';
import { InventoryError } from '@/lib/inventory-service';
import { UnitConversionError } from '@/lib/units-server';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';
import { shortageQuantityString, decToDbString } from '@/lib/costing-integrity';
import { requestedSection, sectionGuardFails } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

/**
 * ============================================================
 *  طلب شراء مقترح من نواقص التصنيع
 *  ------------------------------------------------------------
 *  يحوّل كل صنف ناقص في أمر التصنيع إلى أمر شراء «مسودة» عند مورده:
 *   - المادة الخام  ← مورد المادة
 *   - العبوة        ← مورد العبوة
 *  قد ينتج أكثر من أمر شراء (لو النواقص من أكثر من مورد).
 *  النتيجة أوامر مسودة تنتظر الاعتماد في صفحة المشتريات.
 * ============================================================
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const [guardRow] = await db.select({ section: productionBatches.section }).from(productionBatches).where(eq(productionBatches.id, id)).limit(1);
    if (!guardRow || sectionGuardFails(guardRow.section, requestedSection(request))) {
      return NextResponse.json({ success: false, error: 'أمر التصنيع غير موجود' }, { status: 404 });
    }

    const plan = await db.transaction(async (tx) => buildBatchPlan(tx, id));
    if (plan.shortages.length === 0) {
      return NextResponse.json(
        { success: false, error: 'لا توجد نواقص — كل المكوّنات متوفرة في المخزون' },
        { status: 400 }
      );
    }

    /* قسم أمر التصنيع — حتى تظهر أوامر الشراء في صفحة مشتريات نفس القسم */
    const [batch] = await db
      .select({ section: productionBatches.section })
      .from(productionBatches)
      .where(eq(productionBatches.id, id))
      .limit(1);

    /* مورد كل صنف: المواد من مورديها، والعبوات من مورديها */
    const materialIds = plan.shortages
      .filter((s) => s.kind === 'raw_material')
      .map((s) => s.id);
    const packagingIds = plan.shortages
      .filter((s) => s.kind === 'packaging')
      .map((s) => s.id);

    const materialRows = materialIds.length
      ? await db
          .select({ id: rawMaterials.id, supplierId: rawMaterials.supplierId, price: rawMaterials.currentPrice })
          .from(rawMaterials)
          .where(inArray(rawMaterials.id, materialIds))
      : [];
    const packagingRows = packagingIds.length
      ? await db
          .select({ id: packagingItems.id, supplierId: packagingItems.supplierId, price: packagingItems.currentPrice })
          .from(packagingItems)
          .where(inArray(packagingItems.id, packagingIds))
      : [];

    const materialMap = new Map(materialRows.map((m) => [m.id, m]));
    const packagingMap = new Map(packagingRows.map((p) => [p.id, p]));

    const lines = plan.shortages.map((s) => {
      const meta = s.kind === 'raw_material' ? materialMap.get(s.id) : packagingMap.get(s.id);
      return {
        itemType: s.kind,
        itemId: s.id,
        name: s.name,
        // Dec is bigint x10^6: toString() would multiply the shortage by 1,000,000.
        quantity: shortageQuantityString(s.requiredQty, s.available),
        unitPrice: meta?.price ?? decToDbString(s.unitPrice),
        supplierId: meta?.supplierId ?? null,
      };
    });

    const withoutSupplier = lines.filter((l) => !l.supplierId);
    if (withoutSupplier.length === lines.length) {
      return NextResponse.json(
        { success: false, error: 'النواقص لا يوجد لها مورد — اربط المورد أولًا' },
        { status: 400 }
      );
    }

    const created = await db.transaction(async (tx) => {
      const orders = await createPurchaseOrdersFromShortages(tx, {
        section: batch?.section ?? null,
        lines,
        notes: `طلب شراء مقترح من نواقص أمر التصنيع ${plan.batchNumber}`,
        organizationId: body.organizationId ?? null,
        createdBy: body.createdBy ?? null,
      });
      for (const order of orders) {
        await recordAudit(tx, {
          userId: body.createdBy ?? null,
          organizationId: body.organizationId ?? null,
          action: 'create',
          entityType: 'purchase_order',
          entityId: order.poId,
          newData: {
            poNumber: order.poNumber,
            supplierId: order.supplierId,
            lines: order.lines,
            total: order.total,
            source: 'production_shortage',
            batchNumber: plan.batchNumber,
          },
          ...requestAuditContext(request),
        });
      }
      return orders;
    });

    return NextResponse.json({
      success: true,
      data: created,
      /* أصناف ناقصة بلا مورد — لم تدخل في أي أمر شراء */
      skipped: withoutSupplier.map((l) => l.name),
      message:
        `تم إنشاء ${created.length} أمر شراء مقترح` +
        (withoutSupplier.length
          ? ` — ${withoutSupplier.length} صنف بلا مورد لم يُضمَّن (${withoutSupplier
              .map((l) => l.name)
              .join('، ')})`
          : ''),
    });
  } catch (error) {
    if (error instanceof ProductionError || error instanceof PurchaseError) {
      return NextResponse.json(
        { success: false, error: error.message, details: error.details },
        { status: error.status }
      );
    }
    if (error instanceof InventoryError || error instanceof UnitConversionError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('Error creating suggested purchase orders:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إنشاء أوامر الشراء المقترحة' },
      { status: 500 }
    );
  }
}
