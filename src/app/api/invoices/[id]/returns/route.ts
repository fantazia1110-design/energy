import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { salesReturns, salesReturnItems, invoices } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { createReturn, SalesError, type CreateReturnParams } from '@/lib/sales-service';
import { InventoryError } from '@/lib/inventory-service';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';
import { IdempotencyScope, claim, complete, isValidKey } from '@/lib/idempotency';
import { toFixed } from '@/lib/decimal';
import { requestedSection, sectionGuardFails } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const [guardRow] = await db.select({ section: invoices.section }).from(invoices).where(eq(invoices.id, id)).limit(1);
    if (!guardRow || sectionGuardFails(guardRow.section, requestedSection(_request))) {
      return NextResponse.json({ success: false, error: 'الفاتورة غير موجودة' }, { status: 404 });
    }
    const returns = await db
      .select()
      .from(salesReturns)
      .where(eq(salesReturns.invoiceId, id))
      .orderBy(desc(salesReturns.createdAt));

    const withItems = [];
    for (const record of returns) {
      const items = await db
        .select()
        .from(salesReturnItems)
        .where(eq(salesReturnItems.returnId, record.id));
      withItems.push({ ...record, items });
    }

    return NextResponse.json({ success: true, data: withItems });
  } catch (error) {
    console.error('Error fetching sales returns:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب المرتجعات' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const [guardRow] = await db.select({ section: invoices.section }).from(invoices).where(eq(invoices.id, id)).limit(1);
    if (!guardRow || sectionGuardFails(guardRow.section, requestedSection(request))) {
      return NextResponse.json({ success: false, error: 'الفاتورة غير موجودة' }, { status: 404 });
    }
    const body = await request.json();

    // D1: المرتجع عملية مالية مستقلة بمفتاح منع تكرار إلزامي.
    const idempotencyKey = body.idempotencyKey ?? request.headers.get('Idempotency-Key') ?? request.headers.get('idempotency-key') ?? undefined;
    if (!isValidKey(idempotencyKey)) {
      return NextResponse.json(
        { success: false, error: 'مفتاح منع التكرار مطلوب أو غير صالح' },
        { status: 400 }
      );
    }

    const input: CreateReturnParams = {
      invoiceId: id,
      items: body.items || [],
      refundAmount: body.refundAmount,
      refundMethod: body.refundMethod === 'credit' ? 'credit' : body.refundMethod === 'cash' ? 'cash' : undefined,
      reason: body.reason,
      organizationId: body.organizationId,
      createdBy: body.createdBy,
    };

    const outcome = await db.transaction(async (tx) => {
      // الحجز داخل نفس المعاملة: إن أُعيد إرسال الطلب بنفس المفتاح،
      // لا يُسجَّل مرتجع ثانٍ — تُعاد نتيجة المرتجع الأصلي.
      const claimed = await claim(tx, {
        scope: IdempotencyScope.INVOICE_RETURN,
        key: idempotencyKey,
        organizationId: input.organizationId ?? null,
      });
      if (!claimed.claimed) {
        return { duplicate: true as const, resultId: claimed.resultId, status: claimed.status };
      }

      const ret = await createReturn(tx, input);
      await complete(tx, {
        scope: IdempotencyScope.INVOICE_RETURN,
        key: idempotencyKey,
        resultId: ret.returnRecord.id,
      });
      await recordAudit(tx, {
        userId: input.createdBy ?? null,
        organizationId: input.organizationId ?? null,
        action: 'return',
        entityType: 'sales_return',
        entityId: ret.returnRecord.id,
        newData: {
          returnNumber: ret.returnRecord.returnNumber,
          invoiceId: id,
          total: ret.total.toString(),
          refund: ret.refund.toString(),
        },
        ...requestAuditContext(request),
      });
      return { duplicate: false as const, ret };
    });

    // إعادة إرسال مكرّرة: نُعيد 200 بنفس النتيجة بدل خطأ — العقد الصحيح
    // لعميل يعيد المحاولة بعد فشل شبكة.
    if (outcome.duplicate) {
      return NextResponse.json({
        success: true,
        duplicated: true,
        data: { returnId: outcome.resultId, status: outcome.status },
        message: 'تمّت معالجة هذا المرتجع بالفعل',
      });
    }
    const result = outcome.ret;

    return NextResponse.json({
      success: true,
      data: result.returnRecord,
      invoice: result.invoice,
      total: toFixed(result.total, 2),
      refund: toFixed(result.refund, 2),
      creditApplied: toFixed(result.creditApplied, 2),
      customerCredit: toFixed(result.customerCredit, 2),
      refundMethod: result.refundMethod,
      message: 'تم تسجيل المرتجع وإرجاع المخزون وتحديث حساب العميل',
    });
  } catch (error) {
    if (error instanceof SalesError) {
      return NextResponse.json(
        { success: false, error: error.message, details: error.details },
        { status: error.status }
      );
    }
    if (error instanceof InventoryError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    console.error('Error creating sales return:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تسجيل المرتجع' },
      { status: 500 }
    );
  }
}
