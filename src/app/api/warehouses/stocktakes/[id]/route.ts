import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { stocktakes, warehouses } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getStocktakeLines, WarehouseError } from '@/lib/warehouse-service';
import { requestedSection, sectionGuardFails } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const [head] = await db
      .select({
        id: stocktakes.id,
        stocktakeNumber: stocktakes.stocktakeNumber,
        status: stocktakes.status,
        countDate: stocktakes.countDate,
        notes: stocktakes.notes,
        warehouseId: stocktakes.warehouseId,
        warehouseName: warehouses.name,
        section: stocktakes.section,
      })
      .from(stocktakes)
      .leftJoin(warehouses, eq(stocktakes.warehouseId, warehouses.id))
      .where(eq(stocktakes.id, id))
      .limit(1);

    if (!head || sectionGuardFails(head.section, requestedSection(_request))) {
      return NextResponse.json({ success: false, error: 'الجرد غير موجود' }, { status: 404 });
    }
    const lines = await getStocktakeLines(db, id);
    return NextResponse.json({ success: true, data: { stocktake: head, lines } });
  } catch (error) {
    if (error instanceof WarehouseError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('Error fetching stocktake:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب الجرد' },
      { status: 500 }
    );
  }
}
