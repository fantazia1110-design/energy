import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import {
  categories,
  rawMaterials,
  products,
  formulas,
  expenses,
  lessons,
  books,
} from '@/db/schema';
import { eq, ilike, sql, and } from 'drizzle-orm';
import { parseSectionValue, requestedSection, sectionGuardFails, isSectionMove, SECTION_MOVE_ERROR } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

// PUT /api/categories/[id]  { name?: { ar, en? }, color?, icon?, description?, sortOrder?, section? }
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, color, icon, description, sortOrder } = body;
    const section = parseSectionValue(body.section);

    const [existing] = await db.select().from(categories).where(eq(categories.id, id));
    if (!existing || sectionGuardFails(existing.section, requestedSection(request))) {
      return NextResponse.json(
        { success: false, error: 'التصنيف غير موجود' },
        { status: 404 }
      );
    }
    if (isSectionMove(existing.section, body.section)) {
      return NextResponse.json({ success: false, error: SECTION_MOVE_ERROR }, { status: 400 });
    }

const nextName = name?.ar || existing.name.ar;
    const nextType = existing.type;

    // التحقق من عدم وجود نفس الاسم في نفس القسم (بدون تكرار)
    const dup = await db
      .select()
      .from(categories)
      .where(
        and(
          eq(categories.type, nextType),
          eq(categories.isActive, true),
          ilike(sql`${categories.name}->>'ar'`, String(nextName).trim().toLowerCase()),
          (existing.section ?? section) ? eq(categories.section, (existing.section ?? section)!) : undefined,
          sql`${categories.id} != ${id}`
        )
      )
      .limit(1);

    if (dup.length > 0) {
      return NextResponse.json(
        { success: false, error: `التصنيف «${nextName}» موجود بالفعل` },
        { status: 409 }
      );
    }

    const [updated] = await db
      .update(categories)
      .set({
        ...(name?.ar ? { name: { ar: name.ar.trim() } } : {}),
        ...(typeof color === 'string' ? { color } : {}),
        ...(typeof icon === 'string' ? { icon } : {}),
        ...(description ? { description } : {}),
        ...(typeof sortOrder === 'number' ? { sortOrder } : {}),
        ...(section ? { section } : {}),
      })
      .where(eq(categories.id, id))
      .returning();

    return NextResponse.json({
      success: true,
      data: updated,
      message: 'تم تحديث التصنيف بنجاح',
    });
  } catch (error) {
    console.error('Error updating category:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تحديث التصنيف' },
      { status: 500 }
    );
  }
}

// DELETE /api/categories/[id]  (soft delete)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const [existing] = await db.select().from(categories).where(eq(categories.id, id));
    if (!existing || sectionGuardFails(existing.section, requestedSection(request))) {
      return NextResponse.json(
        { success: false, error: 'التصنيف غير موجود' },
        { status: 404 }
      );
    }

    const detached = await db.transaction(async (tx) => {
      const raw = await tx
        .update(rawMaterials)
        .set({ categoryId: null })
        .where(eq(rawMaterials.categoryId, id))
        .returning({ id: rawMaterials.id });

      const prod = await tx
        .update(products)
        .set({ categoryId: null })
        .where(eq(products.categoryId, id))
        .returning({ id: products.id });

      const form = await tx
        .update(formulas)
        .set({ categoryId: null })
        .where(eq(formulas.categoryId, id))
        .returning({ id: formulas.id });

      const exp = await tx
        .update(expenses)
        .set({ categoryId: null })
        .where(eq(expenses.categoryId, id))
        .returning({ id: expenses.id });

      const less = await tx
        .update(lessons)
        .set({ categoryId: null })
        .where(eq(lessons.categoryId, id))
        .returning({ id: lessons.id });

      const book = await tx
        .update(books)
        .set({ categoryId: null })
        .where(eq(books.categoryId, id))
        .returning({ id: books.id });

      await tx.update(categories).set({ isActive: false }).where(eq(categories.id, id));

      return {
        rawMaterials: raw.length,
        products: prod.length,
        formulas: form.length,
        expenses: exp.length,
        lessons: less.length,
        books: book.length,
      };
    });

    const detachedTotal = Object.values(detached).reduce((a, b) => a + b, 0);

    return NextResponse.json({
      success: true,
      detached,
      detachedTotal,
      message: 'تم حذف التصنيف بنجاح',
    });
  } catch (error) {
    console.error('Error deleting category:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء حذف التصنيف' },
      { status: 500 }
    );
  }
}