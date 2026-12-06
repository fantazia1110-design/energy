import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { books, categories } from '@/db/schema';
import { desc, eq } from 'drizzle-orm';
import { canManageAcademy, MANAGE_FORBIDDEN, fail, optLocalized, optText, optUuid, safeUrl } from '@/lib/academy-api';

export const dynamic = 'force-dynamic';

const columns = {
  id: books.id,
  categoryId: books.categoryId,
  title: books.title,
  description: books.description,
  author: books.author,
  pdfUrl: books.pdfUrl,
  pageCount: books.pageCount,
  isFree: books.isFree,
  price: books.price,
  downloadCount: books.downloadCount,
  isPublished: books.isPublished,
  createdAt: books.createdAt,
  categoryName: categories.name,
};

// GET /api/books?manage=1 (الكل بما فيها المسودات) — الافتراضي المنشور فقط
export async function GET(request: NextRequest) {
  try {
    const manage = request.nextUrl.searchParams.get('manage') === '1';
    if (manage && !(await canManageAcademy(request))) return fail(MANAGE_FORBIDDEN, 403);
    const base = db.select(columns).from(books).leftJoin(categories, eq(books.categoryId, categories.id));
    const rows = await (manage ? base : base.where(eq(books.isPublished, true))).orderBy(desc(books.createdAt));
    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching books:', error);
    return fail('حدث خطأ أثناء جلب الكتب', 500);
  }
}

export function parseBookBody(body: Record<string, unknown>) {
  const title = optText(body.title, 255);
  if (!title) return { error: 'عنوان الكتاب مطلوب' } as const;
  const categoryId = optUuid(body.categoryId);
  if (categoryId === undefined) return { error: 'التصنيف غير صالح' } as const;
  const pdfUrl = safeUrl(body.pdfUrl);
  if (pdfUrl === undefined) return { error: 'رابط الملف غير صالح' } as const;
  const isFree = body.isFree !== false;
  const price = Number(body.price ?? 0);
  if (!isFree && (!Number.isFinite(price) || price <= 0)) return { error: 'سعر الكتاب المدفوع يجب أن يكون أكبر من صفر' } as const;
  const pages = body.pageCount == null || body.pageCount === '' ? null : Math.trunc(Number(body.pageCount));
  if (pages !== null && (!Number.isFinite(pages) || pages < 1)) return { error: 'عدد الصفحات غير صالح' } as const;
  const isPublished = body.isPublished === true;
  return {
    value: {
      title: { ar: title },
      categoryId,
      description: optLocalized(body.description),
      author: optText(body.author, 255),
      pdfUrl,
      pageCount: pages,
      isFree,
      price: isFree ? '0' : String(price),
      isPublished,
    },
    isPublished,
  } as const;
}

// POST /api/books
export async function POST(request: NextRequest) {
  try {
    const parsed = parseBookBody((await request.json()) as Record<string, unknown>);
    if (parsed.error !== undefined) return fail(parsed.error);
    const [created] = await db
      .insert(books)
      .values({ ...parsed.value, publishedAt: parsed.isPublished ? new Date() : null })
      .returning();
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    console.error('Error creating book:', error);
    return fail('حدث خطأ أثناء إضافة الكتاب', 500);
  }
}
