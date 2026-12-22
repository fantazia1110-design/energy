import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { supplierPayments, suppliers } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { createSupplierPayment, PurchaseError } from '@/lib/purchasing-service';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';
import { IdempotencyScope, claim, complete, isValidKey } from '@/lib/idempotency';
import { requestedSection, sectionGuardFails } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const [guardRow] = await db.select({ section: suppliers.section }).from(suppliers).where(eq(suppliers.id, id)).limit(1);
    if (!guardRow || sectionGuardFails(guardRow.section, requestedSection(_request))) {
      return NextResponse.json({ success: false, error: 'المورد غير موجود' }, { status: 404 });
    }
    const rows = await db
      .select()
      .from(supplierPayments)
      .where(eq(supplierPayments.supplierId, id))
      .orderBy(desc(supplierPayments.createdAt));
    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching supplier payments:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب مدفوعات المورد' },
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
    const [guardRow] = await db.select({ section: suppliers.section }).from(suppliers).where(eq(suppliers.id, id)).limit(1);
    if (!guardRow || sectionGuardFails(guardRow.section, requestedSection(request))) {
      return NextResponse.json({ success: false, error: 'المورد غير موجود' }, { status: 404 });
    }
    const body = await request.json();

    // D1: مفتاح منع التكرار (اختياري للتوافق، إلزامي عمليًا).
    const idempotencyKey = body.idempotencyKey ?? request.headers.get('Idempotency-Key') ?? request.headers.get('idempotency-key') ?? undefined;
    if (idempotencyKey !== undefined && !isValidKey(idempotencyKey)) {
      return NextResponse.json({ success: false, error: 'مفتاح منع التكرار غير صالح' }, { status: 400 });
    }

    const result = await db.transaction(async (tx) => {
      // الحجز قبل أي إدراج مالي — داخل نفس المعاملة.
      if (isValidKey(idempotencyKey)) {
        const claimed = await claim(tx, {
          scope: IdempotencyScope.SUPPLIER_PAYMENT,
          key: idempotencyKey,
          organizationId: body.organizationId ?? null,
        });
        if (!claimed.claimed) {
          return { duplicate: true as const, resultId: claimed.resultId, status: claimed.status };
        }
      }

      const payment = await createSupplierPayment(tx, {
        supplierId: id,
        amount: body.amount,
        paymentMethod: body.paymentMethod,
        paymentDate: body.paymentDate,
        referenceNumber: body.referenceNumber,
        notes: body.notes,
        organizationId: body.organizationId,
        createdBy: body.createdBy,
      });
      await recordAudit(tx, {
        userId: body.createdBy ?? null,
        organizationId: body.organizationId ?? null,
        action: 'pay',
        entityType: 'supplier_payment',
        entityId: payment.id,
        newData: { supplierId: id, amount: payment.amount, balanceAfter: payment.balanceAfter },
        ...requestAuditContext(request),
      });

      if (isValidKey(idempotencyKey)) {
        await complete(tx, {
          scope: IdempotencyScope.SUPPLIER_PAYMENT,
          key: idempotencyKey,
          resultId: payment.id,
        });
      }

      return { duplicate: false as const, payment };
    });

    if (result.duplicate) {
      return NextResponse.json({
        success: true,
        duplicated: true,
        data: { paymentId: result.resultId, status: result.status },
        message: 'تمّت معالجة هذه الدفعة بالفعل',
      });
    }

    return NextResponse.json({ success: true, data: result.payment, message: 'تم تسجيل الدفعة' });
  } catch (error) {
    if (error instanceof PurchaseError) {
      return NextResponse.json(
        { success: false, error: error.message, details: error.details },
        { status: error.status }
      );
    }
    console.error('Error creating supplier payment:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تسجيل الدفعة' },
      { status: 500 }
    );
  }
}
