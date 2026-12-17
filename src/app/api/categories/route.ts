import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { categories } from '@/db/schema';
import { and, eq, isNull, or, sql, type SQL } from 'drizzle-orm';
import { parseSectionValue } from '@/lib/api-section';
import { ensureDefaultExpenseCategories } from '@/lib/expense-category-defaults';

export const dynamic = 'force-dynamic';

const VALID_TYPES = ['raw_material', 'product', 'formula', 'lesson', 'expense'];

// GET /api/categories?type=raw_material&section=perfumes
export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/categories', readList, db);
}

async function readList(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const type = request.nextUrl.searchParams.get('type');
    const section = parseSectionValue(request.nextUrl.searchParams.get('section'));
    // Never mutate tenant data in an authenticated reference-data GET.
    if (type === 'expense' && !identity) await ensureDefaultExpenseCategories();
    const conditions: SQL[] = [eq(categories.isActive, true)];
    if (identity) conditions.push(or(eq(categories.organizationId, identity.organizationId), isNull(categories.organizationId))!);
    if (type && VALID_TYPES.includes(type)) conditions.push(eq(categories.type, type));
    if (section) conditions.push(or(eq(categories.section, section), isNull(categories.section))!);

    const rows = await database
      .select()
      .from(categories)
      .where(and(...conditions));

    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching categories:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب التصنيفات' },
      { status: 500 }
    );
  }
}

// POST /api/categories  { name: { ar }, type? }
// إذا كان التصنيف موجوداً بنفس الاسم والنوع يُعاد كما هو (بدون تكرار) — مناسب للاسترداد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, icon, color, sortOrder } = body;
    const type = VALID_TYPES.includes(body.type) ? body.type : 'raw_material';
    const section = parseSectionValue(body.section);

    if (!name || !name.ar || !String(name.ar).trim()) {
      return NextResponse.json(
        { success: false, error: 'اسم التصنيف مطلوب' },
        { status: 400 }
      );
    }

    const wantedName = String(name.ar).trim().toLowerCase();
    const sameName = eq(sql`lower(${categories.name}->>'ar')`, wantedName);

    const existing = await db
      .select()
      .from(categories)
      .where(
        and(
          eq(categories.type, type),
          section ? eq(categories.section, section) : undefined,
          sameName,
          eq(categories.isActive, true)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json({ success: true, data: existing[0], existed: true });
    }

    /* التصنيف ممكن يكون متسجّل من غير قسم — نعتبره موجود برضه
       عشان ما يتكررش في القائمة (زي «زيوت» مثلا). */
    const existingAnySection = await db
      .select()
      .from(categories)
      .where(and(eq(categories.type, type), sameName, eq(categories.isActive, true)))
      .limit(1);

    if (existingAnySection.length > 0) {
      const found = existingAnySection[0];
      /* لو اتسجّل من غير قسم وهو طلبنا قسم، بنكمّل بياناته */
      if (section && !found.section) {
        const [filled] = await db
          .update(categories)
          .set({ section })
          .where(eq(categories.id, found.id))
          .returning();
        return NextResponse.json({ success: true, data: filled, existed: true });
      }
      return NextResponse.json({ success: true, data: found, existed: true });
    }

    const [created] = await db
      .insert(categories)
      .values({
        id: uuidv4(),
        name,
        type,
        section: section || null,
        description: description || null,
        icon: icon || null,
        color: color || null,
        sortOrder: typeof sortOrder === 'number' ? sortOrder : 0,
        isActive: true,
      })
      .returning();

    return NextResponse.json({
      success: true,
      data: created,
      message: 'تم إضافة التصنيف بنجاح',
    });
  } catch (error) {
    console.error('Error creating category:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إضافة التصنيف' },
      { status: 500 }
    );
  }
}
