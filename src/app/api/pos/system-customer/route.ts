import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { ensureCashCustomer, PosError } from '@/lib/pos-service';

export const dynamic = 'force-dynamic';

// يعيد (وينشئ عند الحاجة) العميل النقدي النظامي للقسم — D2
export async function GET(request: NextRequest) {
  try {
    const section = request.nextUrl.searchParams.get('section');
    if (!section) {
      return NextResponse.json(
        { success: false, error: 'القسم مطلوب (detergents أو cosmetics أو perfumes)' },
        { status: 400 }
      );
    }
    const customer = await db.transaction((tx) => ensureCashCustomer(tx, section));
    return NextResponse.json({ success: true, data: customer });
  } catch (error) {
    if (error instanceof PosError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error('Error ensuring cash customer:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تجهيز العميل النقدي' },
      { status: 500 }
    );
  }
}
