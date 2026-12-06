import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { units } from '@/db/schema';
import { and, eq, sql } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

function toUnitType(type: string | undefined): 'weight' | 'volume' | 'piece' | 'percentage' {
  if (type === 'weight' || type === 'volume' || type === 'piece' || type === 'percentage') {
    return type;
  }
  if (type === 'count') return 'piece';
  return 'piece';
}

// PUT /api/units/[id]  { name?, symbol?, type?, isBase?, conversionFactor? }
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, symbol, type, isBase, conversionFactor, baseUnit } = body;

    const [existing] = await db.select().from(units).where(eq(units.id, id));
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'الوحدة غير موجودة' },
        { status: 404 }
      );
    }

    // منع تكرار الرمز (باستثناء نفس الوحدة)
    if (symbol && String(symbol).trim()) {
      const dupSym = await db
        .select({ id: units.id })
        .from(units)
        .where(
          and(
            eq(sql`lower(${units.symbol})`, String(symbol).trim().toLowerCase()),
            sql`${units.id} != ${id}`
          )
        )
        .limit(1);
      if (dupSym.length > 0) {
        return NextResponse.json(
          { success: false, error: `الرمز «${String(symbol).trim()}» مستخدم بالفعل لوحدة أخرى.` },
          { status: 409 }
        );
      }
    }
    // منع تكرار الاسم
    if (name?.ar && String(name.ar).trim()) {
      const dupName = await db
        .select({ id: units.id })
        .from(units)
        .where(
          and(
            eq(sql`lower(${units.name}->>'ar')`, String(name.ar).trim().toLowerCase()),
            sql`${units.id} != ${id}`
          )
        )
        .limit(1);
      if (dupName.length > 0) {
        return NextResponse.json(
          { success: false, error: `الوحدة «${String(name.ar).trim()}» موجودة مسبقاً.` },
          { status: 409 }
        );
      }
    }

    const [updated] = await db
      .update(units)
      .set({
        ...(name?.ar !== undefined && { name }),
        ...(symbol !== undefined && { symbol: String(symbol).trim() }),
        ...(type !== undefined && { type: toUnitType(type) }),
        ...(isBase !== undefined && { isBase: Boolean(isBase) }),
        ...(conversionFactor !== undefined && { conversionFactor: String(conversionFactor) }),
        ...(baseUnit !== undefined && { baseUnit: baseUnit || null }),
      })
      .where(eq(units.id, id))
      .returning();

    return NextResponse.json({
      success: true,
      data: updated,
      message: 'تم تحديث الوحدة بنجاح',
    });
  } catch (error) {
    console.error('Error updating unit:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تحديث الوحدة' },
      { status: 500 }
    );
  }
}

// DELETE /api/units/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const [existing] = await db.select().from(units).where(eq(units.id, id));
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'الوحدة غير موجودة' },
        { status: 404 }
      );
    }

    // الشكل المحدد الذي يُستخدم فيه id كمرجع (وحدة القياس للعمود name->>'ar')
    const refCount = await db.execute(
      sql`SELECT (
        (SELECT count(*)::int FROM raw_materials WHERE unit_id = ${id}) +
        (SELECT count(*)::int FROM production_batches WHERE batch_unit_id = ${id}) +
        (SELECT count(*)::int FROM formula_versions WHERE batch_unit_id = ${id}) +
        (SELECT count(*)::int FROM formula_ingredients WHERE unit_id = ${id}) +
        (SELECT count(*)::int FROM packaging WHERE capacity_unit_id = ${id}) +
        (SELECT count(*)::int FROM production_consumption WHERE unit_id = ${id}) +
        (SELECT count(*)::int FROM inventory_movements WHERE unit_id = ${id})
      ) AS refs`
    );
    const refs = Number((refCount.rows?.[0] as { refs?: number | string } | undefined)?.refs ?? 0);
    if (refs > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `لا يمكن حذف الوحدة لأنها مستخدمة في ${refs} سجل داخل البرنامج. استخدمها لوحدات أخرى أولاً.`,
        },
        { status: 409 }
      );
    }

    await db.delete(units).where(eq(units.id, id));

    return NextResponse.json({
      success: true,
      message: 'تم حذف الوحدة بنجاح',
    });
  } catch (error) {
    console.error('Error deleting unit:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء حذف الوحدة' },
      { status: 500 }
    );
  }
}