import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { lessons, categories } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { canManageAcademy, MANAGE_FORBIDDEN, fail, UUID_RE } from '@/lib/academy-api';
import { parseLessonBody } from '@/lib/academy-lesson-body';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail('معرّف الدرس غير صالح');
  const manage = request.nextUrl.searchParams.get('manage') === '1';
    if (manage && !(await canManageAcademy(request))) return fail(MANAGE_FORBIDDEN, 403);
  const [row] = await db
    .select({ lesson: lessons, categoryName: categories.name })
    .from(lessons)
    .leftJoin(categories, eq(lessons.categoryId, categories.id))
    .where(eq(lessons.id, id));
  if (!row || (!row.lesson.isPublished && !manage)) return fail('الدرس غير موجود', 404);
  return NextResponse.json({ success: true, data: { ...row.lesson, categoryName: row.categoryName } });
}

export async function PUT(request: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params;
    if (!UUID_RE.test(id)) return fail('معرّف الدرس غير صالح');
    const parsed = parseLessonBody((await request.json()) as Record<string, unknown>);
    if (parsed.error !== undefined) return fail(parsed.error);
    const [updated] = await db
      .update(lessons)
      .set({ ...parsed.value, updatedAt: new Date() })
      .where(eq(lessons.id, id))
      .returning();
    if (!updated) return fail('الدرس غير موجود', 404);
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating lesson:', error);
    return fail('حدث خطأ أثناء تعديل الدرس', 500);
  }
}

export async function DELETE(_request: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params;
    if (!UUID_RE.test(id)) return fail('معرّف الدرس غير صالح');
    const deleted = await db.delete(lessons).where(eq(lessons.id, id)).returning({ id: lessons.id });
    if (deleted.length === 0) return fail('الدرس غير موجود', 404);
    return NextResponse.json({ success: true, message: 'تم حذف الدرس' });
  } catch (error) {
    console.error('Error deleting lesson:', error);
    return fail('حدث خطأ أثناء حذف الدرس', 500);
  }
}
