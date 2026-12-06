import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { getShiftReport, PosError } from '@/lib/pos-service';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const report = await getShiftReport(db, id);
    return NextResponse.json({ success: true, data: report });
  } catch (error) {
    if (error instanceof PosError) {
      return NextResponse.json(
        { success: false, error: error.message, details: error.details },
        { status: error.status }
      );
    }
    console.error('Error fetching POS shift report:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب تقرير الوردية' },
      { status: 500 }
    );
  }
}
