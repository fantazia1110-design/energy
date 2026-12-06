import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { lessons, categories } from '@/db/schema';
import { asc, desc, eq } from 'drizzle-orm';
import { canManageAcademy, MANAGE_FORBIDDEN, fail } from '@/lib/academy-api';
import { parseLessonBody } from '@/lib/academy-lesson-body';

export const dynamic = 'force-dynamic';

const columns = {
  id: lessons.id,
  categoryId: lessons.categoryId,
  title: lessons.title,
  introduction: lessons.introduction,
  materialsDescription: lessons.materialsDescription,
  manufacturingSteps: lessons.manufacturingSteps,
  temperature: lessons.temperature,
  mixingTime: lessons.mixingTime,
  targetPh: lessons.targetPh,
  commonMistakes: lessons.commonMistakes,
  tips: lessons.tips,
  safetyInstructions: lessons.safetyInstructions,
  videoUrl: lessons.videoUrl,
  sortOrder: lessons.sortOrder,
  isPublished: lessons.isPublished,
  isFree: lessons.isFree,
  createdAt: lessons.createdAt,
  updatedAt: lessons.updatedAt,
  categoryName: categories.name,
};

// GET /api/academy/lessons?manage=1 (الكل بما فيها المسودات) — الافتراضي المنشور فقط
export async function GET(request: NextRequest) {
  try {
    const manage = request.nextUrl.searchParams.get('manage') === '1';
    if (manage && !(await canManageAcademy(request))) return fail(MANAGE_FORBIDDEN, 403);
    const base = db.select(columns).from(lessons).leftJoin(categories, eq(lessons.categoryId, categories.id));
    const rows = await (manage ? base : base.where(eq(lessons.isPublished, true)))
      .orderBy(asc(lessons.sortOrder), desc(lessons.createdAt));
    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching lessons:', error);
    return fail('حدث خطأ أثناء جلب الدروس', 500);
  }
}

// POST /api/academy/lessons
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const parsed = parseLessonBody(body);
    if (parsed.error !== undefined) return fail(parsed.error);
    const [created] = await db.insert(lessons).values(parsed.value).returning();
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error) {
    console.error('Error creating lesson:', error);
    return fail('حدث خطأ أثناء إضافة الدرس', 500);
  }
}
