import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { purchasesSummary } from '@/lib/purchasing-service';
import { parseSectionValue } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const section = parseSectionValue(request.nextUrl.searchParams.get('section'));
    const data = await purchasesSummary(db, { section });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Error building purchases summary:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء بناء تقرير المشتريات' },
      { status: 500 }
    );
  }
}
