import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { postStocktake, WarehouseError } from '@/lib/warehouse-service';
import { stocktakes } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { requestedSection, sectionGuardFails } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const [guardRow] = await db.select({ section: stocktakes.section }).from(stocktakes).where(eq(stocktakes.id, id)).limit(1);
    if (!guardRow || sectionGuardFails(guardRow.section, requestedSection(_request))) {
      return NextResponse.json({ success: false, error: 'الجرد غير موجود' }, { status: 404 });
    }
    const result = await postStocktake(db, id);
    return NextResponse.json({ success: true, data: result, message: 'تم ترحيل الجرد' });
  } catch (error) {
    if (error instanceof WarehouseError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('Error posting stocktake:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء ترحيل الجرد' },
      { status: 500 }
    );
  }
}
