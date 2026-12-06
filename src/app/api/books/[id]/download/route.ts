import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { books } from '@/db/schema';
import { and, eq, sql } from 'drizzle-orm';
import { fail, UUID_RE } from '@/lib/academy-api';

export const dynamic = 'force-dynamic';

// GET /api/books/:id/download — يزيد عدّاد التحميل ويحوّل لرابط الملف (صلاحية العرض تكفي)
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return fail('معرّف الكتاب غير صالح');
  const [row] = await db
    .update(books)
    .set({ downloadCount: sql`coalesce(${books.downloadCount}, 0) + 1` })
    .where(and(eq(books.id, id), eq(books.isPublished, true)))
    .returning({ pdfUrl: books.pdfUrl });
  if (!row) return fail('الكتاب غير موجود', 404);
  if (!row.pdfUrl) return fail('لا يوجد ملف لهذا الكتاب', 404);
  return NextResponse.redirect(new URL(row.pdfUrl, request.url));
}
