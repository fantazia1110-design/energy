import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { seedWarehouseStock, WarehouseError } from '@/lib/warehouse-service';
import { warehouses } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { requestedSection, sectionGuardFails } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const [guardRow] = await db.select({ section: warehouses.section }).from(warehouses).where(eq(warehouses.id, id)).limit(1);
    if (!guardRow || sectionGuardFails(guardRow.section, requestedSection(_request))) {
      return NextResponse.json({ success: false, error: 'المستودع غير موجود' }, { status: 404 });
    }
    const result = await seedWarehouseStock(db, id);
    return NextResponse.json({
      success: true,
      data: result,
      message: 'تم توزيع الرصيد الحالي على المستودع',
    });
  } catch (error) {
    if (error instanceof WarehouseError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('Error seeding warehouse stock:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء توزيع الرصيد' },
      { status: 500 }
    );
  }
}
