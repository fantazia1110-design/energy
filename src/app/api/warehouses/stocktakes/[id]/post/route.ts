import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { postStocktake, WarehouseError } from '@/lib/warehouse-service';

export const dynamic = 'force-dynamic';

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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
