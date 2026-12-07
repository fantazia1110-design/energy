import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { books } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { canManageAcademy, MANAGE_FORBIDDEN, fail, UUID_RE } from '@/lib/academy-api';
import { parseBookBody } from '@/lib/academy-api';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail('معرّف الكتاب غير صالح');
  const manage = request.nextUrl.searchParams.get('manage') === '1';
    if (manage && !(await canManageAcademy(request))) return fail(MANAGE_FORBIDDEN, 403);
  const [row] = await db.select().from(books).where(eq(books.id, id));
  if (!row || (!row.isPublished && !manage)) return fail('الكتاب غير موجود', 404);
  return NextResponse.json({ success: true, data: row });
}

export async function PUT(request: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params;
    if (!UUID_RE.test(id)) return fail('معرّف الكتاب غير صالح');
    const parsed = parseBookBody((await request.json()) as Record<string, unknown>);
    if (parsed.error !== undefined) return fail(parsed.error);
    const [existing] = await db.select({ publishedAt: books.publishedAt }).from(books).where(eq(books.id, id));
    if (!existing) return fail('الكتاب غير موجود', 404);
    const publishedAt = parsed.isPublished ? existing.publishedAt ?? new Date() : null;
    const [updated] = await db
      .update(books)
      .set({ ...parsed.value, publishedAt, updatedAt: new Date() })
      .where(eq(books.id, id))
      .returning();
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating book:', error);
    return fail('حدث خطأ أثناء تعديل الكتاب', 500);
  }
}

export async function DELETE(_request: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params;
    if (!UUID_RE.test(id)) return fail('معرّف الكتاب غير صالح');
    const deleted = await db.delete(books).where(eq(books.id, id)).returning({ id: books.id });
    if (deleted.length === 0) return fail('الكتاب غير موجود', 404);
    return NextResponse.json({ success: true, message: 'تم حذف الكتاب' });
  } catch (error) {
    console.error('Error deleting book:', error);
    return fail('حدث خطأ أثناء حذف الكتاب', 500);
  }
}
