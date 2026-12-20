import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import {
  listTransfers,
  countTransfers,
  transferStock,
  getTransferLines,
  WarehouseError,
} from '@/lib/warehouse-service';
import { parseSectionValue } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const limit = Math.min(500, Math.max(1, parseInt(sp.get('limit') || '500', 10) || 500));
    const page = Math.max(1, parseInt(sp.get('page') || '1', 10) || 1);
    const [data, total] = await Promise.all([
      listTransfers(db, { warehouseId: sp.get('warehouseId'), limit, offset: (page - 1) * limit }),
      countTransfers(db, { warehouseId: sp.get('warehouseId') }),
    ]);
    const pagination = { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
    const withLines = sp.get('withLines') === 'true';
    if (withLines && data.length > 0) {
      const lines = await getTransferLines(
        db,
        data.map((t) => t.id)
      );
      return NextResponse.json({
        success: true,
        data: data.map((t) => ({ ...t, lines: lines.filter((l) => l.transferId === t.id) })), pagination,
      });
    }
    return NextResponse.json({ success: true, data, pagination });
  } catch (error) {
    console.error('Error fetching transfers:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب التحويلات' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = await transferStock(db, {
      fromWarehouseId: body.fromWarehouseId,
      toWarehouseId: body.toWarehouseId,
      lines: Array.isArray(body.lines) ? body.lines : [],
      notes: body.notes || null,
      organizationId: body.organizationId || null,
      createdBy: body.createdBy || null,
      section: parseSectionValue(body.section),
      transferNumber: body.transferNumber || undefined,
    });
    return NextResponse.json({ success: true, data: result, message: 'تم تنفيذ التحويل بنجاح' });
  } catch (error) {
    if (error instanceof WarehouseError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('Error creating transfer:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تنفيذ التحويل' },
      { status: 500 }
    );
  }
}
