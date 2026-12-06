import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import {
  listWarehouses,
  createWarehouse,
  WarehouseError,
} from '@/lib/warehouse-service';
import { parseSectionValue } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const data = await listWarehouses(db, {
      section: sp.get('section'),
      search: sp.get('search'),
      includeInactive: sp.get('includeInactive') === 'true',
    });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching warehouses:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب المستودعات' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const section = parseSectionValue(body.section);
    const created = await createWarehouse(db, {
      organizationId: body.organizationId || null,
      code: body.code || null,
      name: body.name,
      type: body.type || 'main',
      section,
      address: body.address || null,
      manager: body.manager || null,
      phone: body.phone || null,
      notes: body.notes || null,
      isDefault: Boolean(body.isDefault),
    });
    return NextResponse.json({
      success: true,
      data: { ...created, name: created.name },
      message: 'تم إضافة المستودع بنجاح',
    });
  } catch (error) {
    if (error instanceof WarehouseError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('Error creating warehouse:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إضافة المستودع' },
      { status: 500 }
    );
  }
}
