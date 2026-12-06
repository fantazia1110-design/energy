import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';
import {
  closeShift,
  getOpenShift,
  getShiftStats,
  listShifts,
  openShift,
  PosError,
} from '@/lib/pos-service';

export const dynamic = 'force-dynamic';

function errorResponse(error: unknown) {
  if (error instanceof PosError) {
    return NextResponse.json(
      { success: false, error: error.message, details: error.details },
      { status: error.status }
    );
  }
  console.error('Error handling POS shift:', error);
  return NextResponse.json(
    { success: false, error: 'حدث خطأ أثناء معالجة وردية الكاشير' },
    { status: 500 }
  );
}

// الوردية المفتوحة الحالية + إحصائياتها + آخر الورديات
export async function GET(request: NextRequest) {
  try {
    const section = request.nextUrl.searchParams.get('section');
    if (!section) {
      return NextResponse.json(
        { success: false, error: 'القسم مطلوب (detergents أو cosmetics أو perfumes)' },
        { status: 400 }
      );
    }

    const shift = await getOpenShift(db, section);
    const [stats, history] = await Promise.all([
      shift ? getShiftStats(db, shift.id) : Promise.resolve(null),
      listShifts(db, section, 20),
    ]);

    return NextResponse.json({ success: true, data: { shift, stats, history } });
  } catch (error) {
    return errorResponse(error);
  }
}

// فتح أو إغلاق وردية
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const action = body.action;

    if (action === 'open') {
      const result = await db.transaction(async (tx) => {
        const shift = await openShift(tx, {
          section: body.section,
          openingCash: body.openingCash,
          userId: body.userId,
          organizationId: body.organizationId,
          notes: body.notes,
        });
        await recordAudit(tx, {
          userId: body.userId ?? null,
          organizationId: body.organizationId ?? null,
          action: 'open',
          entityType: 'pos_shift',
          entityId: shift.id,
          newData: {
            section: shift.section,
            openingCash: shift.openingCash,
          },
          ...requestAuditContext(request),
        });
        const stats = await getShiftStats(tx, shift.id);
        return { shift, stats };
      });
      return NextResponse.json({
        success: true,
        data: result,
        message: 'تم فتح الوردية',
      });
    }

    if (action === 'close') {
      const result = await db.transaction(async (tx) => {
        const closed = await closeShift(tx, {
          shiftId: body.shiftId,
          countedCash: body.countedCash,
          notes: body.notes,
        });
        await recordAudit(tx, {
          userId: body.userId ?? null,
          organizationId: body.organizationId ?? null,
          action: 'close',
          entityType: 'pos_shift',
          entityId: closed.shift.id,
          newData: {
            expectedCash: closed.shift.expectedCash,
            countedCash: closed.shift.countedCash,
            difference: closed.shift.difference,
          },
          ...requestAuditContext(request),
        });
        return closed;
      });
      return NextResponse.json({
        success: true,
        data: result,
        message: 'تم إغلاق الوردية',
      });
    }

    return NextResponse.json(
      { success: false, error: 'إجراء غير معروف (open / close)' },
      { status: 400 }
    );
  } catch (error) {
    return errorResponse(error);
  }
}
