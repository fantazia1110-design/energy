import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { parseSectionValue } from '@/lib/api-section';
import {
  archiveFormula,
  FormulaError,
  getFormulaDetails,
  updateFormula,
  type FormulaInput,
} from '@/lib/formula-service';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';
import { getSessionFromRequest, checkMutationOriginAndCsrf } from '@/lib/auth';
import { db as _db } from '@/db';
import { formulas } from '@/db/schema';
import { eq } from 'drizzle-orm';

async function assertOrgOwnsFormula(id: string, organizationId: string): Promise<boolean> {
  const [row] = await _db.select({ organizationId: formulas.organizationId }).from(formulas).where(eq(formulas.id, id)).limit(1);
  if (!row) return false;
  return row.organizationId == null || row.organizationId === organizationId;
}

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  /* تفاصيل التركيبة قراءة عامة كمان (زي باقي واجهات الأقسام). لو فيه جلسة
     نتأكد من ملكية المؤسسة؛ لو مفيش جلسة نعرض التفاصيل كما هو معتاد في
     النظام بلا دخول. التعديل والحذف محميان أدناه. */
  const session = await getSessionFromRequest(_request.headers);
  try {
    const { id } = await params;
    if (session && !(await assertOrgOwnsFormula(id, session.organizationId))) {
      return NextResponse.json({ success: false, error: 'التركيبة غير موجودة' }, { status: 404 });
    }
    const formula = await getFormulaDetails(db, id);
    return NextResponse.json({ success: true, data: formula });
  } catch (error) {
    if (error instanceof FormulaError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error('Error fetching formula:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب التركيبة' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionFromRequest(request.headers);
  if (!session) {
    return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });
  }
  if (!checkMutationOriginAndCsrf(request.headers, session)) {
    return NextResponse.json({ success: false, error: 'CSRF أو مصدر غير موثوق' }, { status: 403 });
  }
  try {
    const { id } = await params;
    if (!(await assertOrgOwnsFormula(id, session.organizationId))) {
      return NextResponse.json({ success: false, error: 'التركيبة غير موجودة' }, { status: 404 });
    }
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
      ingredients: body.ingredients || [],
    };

    const result = await db.transaction(async (tx) => {
      const updated = await updateFormula(tx, id, input);
      await recordAudit(tx, {
        userId: input.createdBy ?? null,
        organizationId: input.organizationId ?? null,
        action: 'update',
        entityType: 'formula',
        entityId: id,
        newData: { code: updated.formula.code, name: updated.formula.name, versionId: updated.versionId },
        ...requestAuditContext(request),
      });
      return updated;
    });

    return NextResponse.json({
      success: true,
      data: result.formula,
      versionId: result.versionId,
      message: 'تم تحديث التركيبة وإنشاء إصدار جديد',
    });
  } catch (error) {
    if (error instanceof FormulaError) {
      return NextResponse.json(
        { success: false, error: error.message, details: error.details },
        { status: error.status }
      );
    }
    console.error('Error updating formula:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تحديث التركيبة' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionFromRequest(request.headers);
  if (!session) {
    return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });
  }
  if (!checkMutationOriginAndCsrf(request.headers, session)) {
    return NextResponse.json({ success: false, error: 'CSRF أو مصدر غير موثوق' }, { status: 403 });
  }
  try {
    const { id } = await params;
    if (!(await assertOrgOwnsFormula(id, session.organizationId))) {
      return NextResponse.json({ success: false, error: 'التركيبة غير موجودة' }, { status: 404 });
    }
    const result = await db.transaction(async (tx) => {
      const archived = await archiveFormula(tx, id);
      await recordAudit(tx, {
        action: 'archive',
        entityType: 'formula',
        entityId: id,
        ...requestAuditContext(request),
      });
      return archived;
    });
    return NextResponse.json({ success: true, data: result, message: 'تم أرشفة التركيبة' });
  } catch (error) {
    if (error instanceof FormulaError) {
      return NextResponse.json({ success: false, error: error.message }, { status: error.status });
    }
    console.error('Error archiving formula:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء حذف التركيبة' },
      { status: 500 }
    );
  }
}
