import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { settings } from '@/db/schema';
import { and, eq, type SQL } from 'drizzle-orm';
import { getSessionFromRequest, checkMutationOriginAndCsrf } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// قراءة الإعدادات (key/value) — تُستخدم لافتراضي الضريبة وغيره
export async function GET(request: NextRequest) {
  /**
   * بدون `DATABASE_URL` مفيش مصدر للإعدادات أصلًا (سيرفر مش متظبّط/معاينة) — نرجّع
   * قراءة فاضية بنجاح بدل 500 + سطر خطأ في اللوج مع كل صفحة. أي فشل **داخل**
   * قاعدة بيانات موجودة يفضل 500 زي ما هو (مش بنخفي أعطال حقيقية).
   */
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ success: true, data: [], values: {}, database: false });
  }
  try {
    const params = request.nextUrl.searchParams;
    const key = params.get('key')?.trim();
    const organizationId = params.get('organizationId')?.trim();

    const conditions: SQL[] = [];
    if (key) conditions.push(eq(settings.key, key));
    if (organizationId) conditions.push(eq(settings.organizationId, organizationId));

    const rows =
      conditions.length > 0
        ? await db.select().from(settings).where(and(...conditions))
        : await db.select().from(settings);

    const values: Record<string, unknown> = {};
    for (const row of rows) {
      if (!organizationId || row.organizationId === organizationId || !row.organizationId) {
        values[row.key] = row.value;
      }
    }

    return NextResponse.json({ success: true, data: rows, values });
  } catch (error) {
    console.error('Error fetching settings:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب الإعدادات' },
      { status: 500 }
    );
  }
}

// إضافة/تحديث إعداد واحد (upsert)
export async function PUT(request: NextRequest) {
  // ── Server-side auth: جلسة حقيقية + Origin/CSRF (كما في backups/restore) ──
  const session = await getSessionFromRequest(request.headers);
  if (!session) {
    return NextResponse.json({ success: false, error: 'غير مصرح — جلسة غير صالحة' }, { status: 401 });
  }
  if (!checkMutationOriginAndCsrf(request.headers, session)) {
    return NextResponse.json({ success: false, error: 'طلب مرفوض — Origin/CSRF غير صالح' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const key = typeof body.key === 'string' ? body.key.trim() : '';
    if (!key) {
      return NextResponse.json({ success: false, error: 'مفتاح الإعداد مطلوب' }, { status: 400 });
    }

    const organizationId = body.organizationId || null;
    const now = new Date();

    const [existing] = await db
      .select({ id: settings.id })
      .from(settings)
      .where(
        organizationId
          ? and(eq(settings.key, key), eq(settings.organizationId, organizationId))
          : eq(settings.key, key)
      )
      .limit(1);

    let saved;
    if (existing) {
      [saved] = await db
        .update(settings)
        .set({ value: body.value ?? null, updatedAt: now })
        .where(eq(settings.id, existing.id))
        .returning();
    } else {
      [saved] = await db
        .insert(settings)
        .values({
          organizationId,
          key,
          value: body.value ?? null,
          createdAt: now,
          updatedAt: now,
        })
        .returning();
    }

    return NextResponse.json({ success: true, data: saved, message: 'تم حفظ الإعداد' });
  } catch (error) {
    console.error('Error saving setting:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء حفظ الإعداد' },
      { status: 500 }
    );
  }
}
