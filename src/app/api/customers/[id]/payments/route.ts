import { NextRequest, NextResponse } from 'next/server';
import { methodAccountKey, postEntry } from '@/lib/accounting-service';
import { db } from '@/db';
import { customers, invoices, payments, customerAccountMovements } from '@/db/schema';
import { eq, and, gt, asc } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { IdempotencyScope, claim, complete, isValidKey } from '@/lib/idempotency';
import { requestedSection, sectionGuardFails } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

const PAYMENT_METHODS = ['cash', 'bank_transfer', 'vodafone_cash', 'instapay', 'other'] as const;
type PaymentMethod = (typeof PAYMENT_METHODS)[number];

// تسجيل دفعة للعميل وتوزيعها على أقدم الفواتير غير المسددة
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const amount = Number(body.amount);
    const method = String(body.paymentMethod || 'cash') as PaymentMethod;

    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { success: false, error: 'قيمة الدفعة يجب أن تكون أكبر من صفر' },
        { status: 400 }
      );
    }
    if (!PAYMENT_METHODS.includes(method)) {
      return NextResponse.json(
        { success: false, error: 'طريقة الدفع غير صحيحة' },
        { status: 400 }
      );
    }

    const paymentDate = body.paymentDate ? new Date(body.paymentDate) : new Date();
    if (Number.isNaN(paymentDate.getTime())) {
      return NextResponse.json(
        { success: false, error: 'تاريخ الدفعة غير صالح' },
        { status: 400 }
      );
    }

    // D1: مفتاح منع التكرار. اختياري للتوافق مع العملاء القدامى،
    // لكنه إلزامي عمليًا لمنع الازدواج عند إعادة الإرسال.
    const idempotencyKey = body.idempotencyKey ?? request.headers.get('Idempotency-Key') ?? request.headers.get('idempotency-key') ?? undefined;
    if (idempotencyKey !== undefined && !isValidKey(idempotencyKey)) {
      return NextResponse.json(
        { success: false, error: 'مفتاح منع التكرار غير صالح' },
        { status: 400 }
      );
    }

    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.id, id));

    if (!customer || sectionGuardFails(customer.section, requestedSection(request))) {
      return NextResponse.json(
        { success: false, error: 'العميل غير موجود' },
        { status: 404 }
      );
    }

    const balanceBefore = Number(customer.balance || 0);
    const paymentId = uuidv4();

    const result = await db.transaction(async (tx) => {
      // G8: إعادة قراءة العميل والفواتير المفتوحة داخل المعاملة بقفل صف — يمنع Lost Update مع دفعتين متزامنتين بمفتاحين مختلفين.
      const [locked] = await tx.select().from(customers).where(eq(customers.id, id)).for('update').limit(1);
      if (!locked) throw new Error('العميل غير موجود');
      const lockedBalanceBefore = Number(locked.balance || 0);
      const lockedTotalPayments = Number(locked.totalPayments || 0);
      // الحجز داخل نفس المعاملة: إن أُعيد إرسال الطلب بنفس المفتاح،
      // لا تُسجَّل دفعة ثانية — تُعاد نتيجة الدفعة الأصلية.
      let alreadyProcessed: { resultId: string | null; status: string } | null = null;
      if (isValidKey(idempotencyKey)) {
        const claimed = await claim(tx, {
          scope: IdempotencyScope.CUSTOMER_PAYMENT,
          key: idempotencyKey,
          organizationId: customer.organizationId ?? null,
        });
        if (!claimed.claimed) {
          alreadyProcessed = { resultId: claimed.resultId, status: claimed.status };
          return { duplicate: true as const, ...alreadyProcessed };
        }
      }

      const [created] = await tx
        .insert(payments)
        .values({
          id: paymentId,
          customerId: id,
          invoiceId: body.invoiceId || null,
          amount: String(amount),
          paymentMethod: method,
          paymentDate,
          referenceNumber: body.referenceNumber || null,
          notes: body.notes || null,
        })
        .returning();

      const openInvoices = await tx
        .select()
        .from(invoices)
        .where(
          and(
            eq(invoices.customerId, id),
            gt(invoices.remainingAmount, '0')
          )
        )
        .orderBy(asc(invoices.invoiceDate))
        .for('update');

      let left = amount;
      const applied: { id: string; number: string; applied: number }[] = [];

      for (const invoice of openInvoices) {
        if (left <= 0) break;
        const remaining = Number(invoice.remainingAmount || 0);
        if (remaining <= 0) continue;

        const appliedAmount = Math.min(left, remaining);
        const newPaid = Number(invoice.paidAmount || 0) + appliedAmount;
        const newRemaining = Math.max(0, remaining - appliedAmount);

        await tx
          .update(invoices)
          .set({
            paidAmount: String(newPaid),
            remainingAmount: String(newRemaining),
            status: newRemaining === 0 ? 'paid' : 'partially_paid',
            updatedAt: new Date(),
          })
          .where(eq(invoices.id, invoice.id));

        applied.push({
          id: invoice.id,
          number: invoice.invoiceNumber,
          applied: appliedAmount,
        });
        left -= appliedAmount;
      }

      const balanceAfter = lockedBalanceBefore - amount;
      const totalPayments = lockedTotalPayments + amount;

      await tx
        .update(customers)
        .set({
          balance: String(balanceAfter),
          totalPayments: String(totalPayments),
          updatedAt: new Date(),
        })
        .where(eq(customers.id, id));

      await tx.insert(customerAccountMovements).values({
        customerId: id,
        movementType: 'credit',
        amount: String(amount),
        balanceBefore: String(lockedBalanceBefore),
        balanceAfter: String(balanceAfter),
        referenceType: 'payment',
        referenceId: paymentId,
        description: body.notes || 'تسجيل دفعة',
      });

      await postEntry(tx, {
        sourceType: 'customer_payment',
        sourceId: paymentId,
        description: body.notes || 'تحصيل من عميل',
        date: paymentDate ? new Date(paymentDate) : new Date(),
        lines: [
          { account: methodAccountKey(method), debit: amount },
          { account: 'ar_customers', credit: amount, partyType: 'customer' as const, partyId: id },
        ],
      });

      if (isValidKey(idempotencyKey)) {
        await complete(tx, {
          scope: IdempotencyScope.CUSTOMER_PAYMENT,
          key: idempotencyKey,
          resultId: paymentId,
        });
      }

      return { duplicate: false as const, payment: created, applied, balanceAfter, unapplied: left };
    });

    // إعادة إرسال مكرّرة: نُعيد 200 بنفس النتيجة بدل خطأ — العقد الصحيح
    // لعميل يعيد المحاولة بعد فشل شبكة.
    if (result.duplicate) {
      return NextResponse.json({
        success: true,
        duplicated: true,
        data: { paymentId: result.resultId, status: result.status },
        message: 'تمّت معالجة هذه الدفعة بالفعل',
      });
    }

    return NextResponse.json({
      success: true,
      data: result,
      message: 'تم تسجيل الدفعة بنجاح',
    });
  } catch (error) {
    console.error('Error recording customer payment:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تسجيل الدفعة' },
      { status: 500 }
    );
  }
}
