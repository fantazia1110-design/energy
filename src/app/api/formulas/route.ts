import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import { isolatedTenantMutation } from '@/lib/isolated-tenant-mutation';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { formulas, categories, units, formulaVersions, formulaIngredients } from '@/db/schema';
import { eq, desc, sql, and, or, isNull, type SQL } from 'drizzle-orm';
import { parseSectionValue } from '@/lib/api-section';
import { createFormula, FormulaError, type FormulaInput } from '@/lib/formula-service';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';
import { getSessionFromRequest, checkMutationOriginAndCsrf } from '@/lib/auth';

// هذه الواجهة تحتاج قاعدة بيانات وقت التشغيل ولا يمكن توليدها مسبقاً وقت البناء
export const dynamic = 'force-dynamic';

// الحصول على جميع التركيبات
export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/formulas', readList, db);
}

async function readList(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  /* القراءة عامة زي باقي واجهات الأقسام (raw-materials/products/...) في نظام
     العمل بلا دخول. الجلسة اختيارية: لو موجودة نقيد النتائج على المؤسسة،
     ولو غائبة نعرض كل التركيبات النشطة. التعديلات لسه محمية أدناه. */
  const session = identity ?? await getSessionFromRequest(request.headers);
  try {
    const searchParams = request.nextUrl.searchParams;
    const categoryId = searchParams.get('category');
    const status = searchParams.get('status');
    const section = parseSectionValue(searchParams.get('section'));
    const page = Math.max(1, parseInt(searchParams.get('page') || '1') || 1);
    const limit = Math.min(500, Math.max(1, parseInt(searchParams.get('limit') || '100') || 100));
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [eq(formulas.isActive, true)];
    if (session) {
      conditions.push(or(eq(formulas.organizationId, session.organizationId), isNull(formulas.organizationId))!);
    }
    if (section) conditions.push(eq(formulas.section, section));
    if (categoryId) {
      conditions.push(eq(formulas.categoryId, categoryId));
      if (identity) conditions.push(sql`exists (select 1 from ${categories} where ${categories.id} = ${formulas.categoryId} and (${categories.organizationId} = ${identity.organizationId} or ${categories.organizationId} is null))`);
    }
    if (status) conditions.push(sql`${formulas.status}::text = ${status}`);
    const whereClause = and(...conditions);

    const formulasList = await database.select({
      id: formulas.id,
      code: formulas.code,
      section: formulas.section,
      name: formulas.name,
      categoryId: identity ? categories.id : formulas.categoryId,
      description: formulas.description,
      images: identity ? sql<null>`null::jsonb` : formulas.images,
      emoji: formulas.emoji,
      baseBatchSize: formulas.baseBatchSize,
      batchUnitId: identity ? units.id : formulas.batchUnitId,
      targetPh: formulas.targetPh,
      status: formulas.status,
      currentVersion: formulas.currentVersion,
      isActive: formulas.isActive,
      createdAt: formulas.createdAt,
      updatedAt: formulas.updatedAt,
      categoryName: categories.name,
      unitSymbol: units.symbol,
      // ملخص الإصدار الحالي من قاعدة البيانات مباشرة — يشمل التركيبات
      // بلا مكونات (0) وتكلفة غير معرّفة (null) بدل أرقام مخترعة.
      ingredientsCount: sql<number>`coalesce((select count(*)::int from ${formulaIngredients} fi join ${formulaVersions} fv on fv.id = fi.formula_version_id where fv.formula_id = ${formulas.id} and fv.version = ${formulas.currentVersion}), 0)`,
      estimatedCost: sql<string | null>`(select fv.total_cost::text from ${formulaVersions} fv where fv.formula_id = ${formulas.id} and fv.version = ${formulas.currentVersion} limit 1)`,
    })
    .from(formulas)
    .leftJoin(categories, identity ? and(eq(formulas.categoryId, categories.id), or(eq(categories.organizationId, identity.organizationId), isNull(categories.organizationId))) : eq(formulas.categoryId, categories.id))
    .leftJoin(units, identity ? and(eq(formulas.batchUnitId, units.id), or(eq(units.organizationId, identity.organizationId), isNull(units.organizationId))) : eq(formulas.batchUnitId, units.id))
    .where(whereClause)
    .orderBy(desc(formulas.createdAt))
    .limit(limit)
    .offset(offset);

    // حساب العدد الإجمالي بنفس شروط الفلترة
    const countResult = await database.select({ count: sql<number>`count(*)` })
      .from(formulas)
      .where(whereClause);

    const total = Number(countResult[0]?.count || 0);

    // إحصاءات من قاعدة البيانات بنفس نطاق القسم/المؤسسة (بلا فلتر حالة/قسم فرعي)
    const statConditions: SQL[] = [eq(formulas.isActive, true)];
    if (session) statConditions.push(or(eq(formulas.organizationId, session.organizationId), isNull(formulas.organizationId))!);
    if (section) statConditions.push(eq(formulas.section, section));
    const statRows = await database.select({
      status: formulas.status,
      count: sql<number>`count(*)::int`,
    }).from(formulas).where(and(...statConditions)).groupBy(formulas.status);
    const stats = { total: 0, approved: 0, testing: 0, draft: 0, archived: 0 };
    for (const row of statRows) {
      const n = Number(row.count) || 0;
      stats.total += n;
      if (row.status in stats) stats[row.status as keyof typeof stats] += n;
    }

    return NextResponse.json({
      success: true,
      data: formulasList.map((f) => ({ ...f, costDefined: f.estimatedCost !== null && f.estimatedCost !== undefined })),
      stats,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching formulas:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب التركيبات' },
      { status: 500 }
    );
  }
}

// إنشاء تركيبة جديدة — مع تحقق صارم من أن مجموع النسب 100%
export async function POST(request: NextRequest) {
  return isolatedTenantMutation(request, '/api/formulas', null, createOne, db);
}

async function createOne(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  const session = identity ?? await getSessionFromRequest(request.headers);
  if (!session) {
    return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });
  }
  if (!identity && (!('csrfToken' in session) || !checkMutationOriginAndCsrf(request.headers, session))) {
    return NextResponse.json({ success: false, error: 'CSRF أو مصدر غير موثوق' }, { status: 403 });
  }
  try {
    const body = await request.json();
    const section = parseSectionValue(body.section);
    if (!section) {
      return NextResponse.json(
        { success: false, error: 'القسم مطلوب (detergents أو cosmetics أو perfumes)' },
        { status: 400 }
      );
    }

    const input: FormulaInput = {
      ...body,
      section,
      organizationId: session.organizationId,
      createdBy: session.userId,
      ingredients: body.ingredients || [],
    };

    const result = await database.transaction(async (tx) => {
      const created = await createFormula(tx, input);
      if (!identity) await recordAudit(tx, {
        userId: input.createdBy ?? null,
        organizationId: input.organizationId ?? null,
        action: 'create',
        entityType: 'formula',
        entityId: created.formula.id,
        newData: { code: created.formula.code, name: created.formula.name, versionId: created.versionId },
        ...requestAuditContext(request),
      });
      return created;
    });

    return NextResponse.json({
      success: true,
      data: result.formula,
      versionId: result.versionId,
      message: 'تم إنشاء التركيبة بنجاح',
    });
  } catch (error) {
    if (error instanceof FormulaError) {
      return NextResponse.json(
        { success: false, error: error.message, details: error.details },
        { status: error.status }
      );
    }
    console.error('Error creating formula:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إنشاء التركيبة' },
      { status: 500 }
    );
  }
}
