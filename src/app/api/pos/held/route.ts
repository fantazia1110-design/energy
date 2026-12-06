import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { holdSale, listHeldSales, PosError } from '@/lib/pos-service';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const rows = await listHeldSales(db, {
      section: params.get('section'),
      shiftId: params.get('shiftId'),
    });
    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    if (error instanceof PosError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error('Error fetching held POS sales:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب الفواتير المعلّقة' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const held = await holdSale(db, {
      section: body.section,
      shiftId: body.shiftId,
      label: body.label,
      payload: body.payload,
      organizationId: body.organizationId,
    });
    return NextResponse.json({ success: true, data: held, message: 'تم تعليق الفاتورة' });
  } catch (error) {
    if (error instanceof PosError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error('Error holding POS sale:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تعليق الفاتورة' },
      { status: 500 }
    );
  }
}
