import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import {
  listStocktakes,
  createStocktake,
  WarehouseError,
} from '@/lib/warehouse-service';
import { parseSectionValue } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const data = await listStocktakes(db, {
      warehouseId: sp.get('warehouseId'),
      limit: sp.get('limit') ? Math.min(500, Math.max(1, parseInt(sp.get('limit') as string, 10) || 100)) : undefined,
    });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching stocktakes:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب عمليات الجرد' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = await createStocktake(db, {
      warehouseId: body.warehouseId,
      lines: Array.isArray(body.lines) ? body.lines : undefined,
      notes: body.notes || null,
      organizationId: body.organizationId || null,
      createdBy: body.createdBy || null,
      section: parseSectionValue(body.section),
      stocktakeNumber: body.stocktakeNumber || undefined,
    });
    return NextResponse.json({ success: true, data: result, message: 'تم إنشاء الجرد' });
  } catch (error) {
    if (error instanceof WarehouseError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('Error creating stocktake:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إنشاء الجرد' },
      { status: 500 }
    );
  }
}
