import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { currencies } from '@/db/schema';
import { and, eq, sql } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

// PUT /api/currencies/[id] — تعديل عملة
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, code, symbol, rate, isDefault, isActive } = body;

    const [existing] = await db.select().from(currencies).where(eq(currencies.id, id));
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'العملة غير موجودة.' },
        { status: 404 }
      );
    }

    if (code && String(code).trim()) {
      const dupCode = await db
        .select({ id: currencies.id })
        .from(currencies)
        .where(
          and(
            eq(sql`lower(${currencies.code})`, String(code).trim().toLowerCase()),
            sql`${currencies.id} != ${id}`
          )
        )
        .limit(1);
      if (dupCode.length > 0) {
        return NextResponse.json(
          { success: false, error: `الكود «${String(code).trim()}» مستخدم بالفعل لعملة أخرى.` },
          { status: 409 }
        );
      }
    }

    if (isDefault) {
      await db.update(currencies).set({ isDefault: false }).where(
        and(sql`${currencies.id} != ${id}`, eq(currencies.isDefault, true))
      );
    }

    const [updated] = await db
      .update(currencies)
      .set({
        ...(name !== undefined && { name }),
        ...(code !== undefined && { code: String(code).trim() }),
        ...(symbol !== undefined && { symbol: String(symbol).trim() }),
        ...(rate !== undefined && { rate: String(rate) }),
        ...(isDefault !== undefined && { isDefault: Boolean(isDefault) }),
        ...(isActive !== undefined && { isActive: Boolean(isActive) }),
      })
      .where(eq(currencies.id, id))
      .returning();

    return NextResponse.json({
      success: true,
      data: updated,
      message: 'تم تحديث العملة بنجاح',
    });
  } catch (error) {
    console.error('Error updating currency:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تحديث العملة.' },
      { status: 500 }
    );
  }
}

// DELETE /api/currencies/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const [existing] = await db.select().from(currencies).where(eq(currencies.id, id));
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'العملة غير موجودة.' },
        { status: 404 }
      );
    }

    if (existing.isDefault) {
      return NextResponse.json(
        { success: false, error: 'لا يمكن حذف عملة البرنامج الأساسية.' },
        { status: 409 }
      );
    }

    await db.delete(currencies).where(eq(currencies.id, id));

    return NextResponse.json({
      success: true,
      message: 'تم حذف العملة بنجاح',
    });
  } catch (error) {
    console.error('Error deleting currency:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء حذف العملة.' },
      { status: 500 }
    );
  }
}
