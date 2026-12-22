import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { purchasesSummary } from '@/lib/purchasing-service';
import { parseSectionValue } from '@/lib/api-section';
import { getSessionFromRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // أرصدة موردين: جلسة مطلوبة ونطاق المؤسسة — مثل ملخص التقارير.
    const session = await getSessionFromRequest(request.headers);
    if (!session) {
      return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });
    }
    const sectionParam = request.nextUrl.searchParams.get('section');
    const section = parseSectionValue(sectionParam);
    if (sectionParam && !section) {
      return NextResponse.json({ success: false, error: 'القسم غير صالح' }, { status: 400 });
    }
    const data = await purchasesSummary(db, { section, organizationId: session.organizationId });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Error building purchases summary:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء بناء تقرير المشتريات' },
      { status: 500 }
    );
  }
}
