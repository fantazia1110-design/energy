import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { deleteHeldSale, getHeldSale, PosError } from '@/lib/pos-service';
import { requestedSection, sectionGuardFails } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const held = await getHeldSale(db, id);
    if (sectionGuardFails((held as { section?: string | null }).section, requestedSection(_request))) {
      return NextResponse.json({ success: false, error: 'الفاتورة المعلّقة غير موجودة' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: held });
  } catch (error) {
    if (error instanceof PosError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error('Error fetching held POS sale:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب الفاتورة المعلّقة' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const held = await getHeldSale(db, id);
    if (sectionGuardFails((held as { section?: string | null }).section, requestedSection(_request))) {
      return NextResponse.json({ success: false, error: 'الفاتورة المعلّقة غير موجودة' }, { status: 404 });
    }
    const deleted = await deleteHeldSale(db, id);
    return NextResponse.json({ success: true, data: deleted, message: 'تم حذف الفاتورة المعلّقة' });
  } catch (error) {
    if (error instanceof PosError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error('Error deleting held POS sale:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء حذف الفاتورة المعلّقة' },
      { status: 500 }
    );
  }
}
