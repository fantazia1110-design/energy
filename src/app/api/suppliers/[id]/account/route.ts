import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { getSupplierAccount, PurchaseError } from '@/lib/purchasing-service';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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
