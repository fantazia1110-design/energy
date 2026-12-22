import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { seedWarehouseStock, WarehouseError } from '@/lib/warehouse-service';

export const dynamic = 'force-dynamic';

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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
