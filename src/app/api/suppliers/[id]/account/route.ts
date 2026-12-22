import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { getSupplierAccount, PurchaseError } from '@/lib/purchasing-service';
import { suppliers } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { requestedSection, sectionGuardFails } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const [guardRow] = await db.select({ section: suppliers.section }).from(suppliers).where(eq(suppliers.id, id)).limit(1);
    if (!guardRow || sectionGuardFails(guardRow.section, requestedSection(_request))) {
      return NextResponse.json({ success: false, error: 'المورد غير موجود' }, { status: 404 });
    }
    const data = await getSupplierAccount(db, id);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    if (error instanceof PurchaseError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error('Error fetching supplier account:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب كشف حساب المورد' },
      { status: 500 }
    );
  }
}
