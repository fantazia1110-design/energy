import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { invoices, customers } from '@/db/schema';
import { eq, desc, sql, and, ilike, or, type SQL } from 'drizzle-orm';
import { parseSectionValue } from '@/lib/api-section';
import { createSale, SalesError, type CreateSaleParams } from '@/lib/sales-service';
import { InventoryError } from '@/lib/inventory-service';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';
import { IdempotencyScope, claim, complete, isValidKey } from '@/lib/idempotency';

// هذه الواجهة تحتاج قاعدة بيانات وقت التشغيل ولا يمكن توليدها مسبقاً وقت البناء
export const dynamic = 'force-dynamic';

// الحصول على جميع الفواتير
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status');
    const customerId = searchParams.get('customer');
    const section = parseSectionValue(searchParams.get('section'));
    const search = searchParams.get('search')?.trim();
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(500, Math.max(1, parseInt(searchParams.get('limit') || '100', 10) || 100));
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [];
    if (section) conditions.push(eq(invoices.section, section));
    if (status) conditions.push(sql`${invoices.status}::text = ${status}`);
    if (customerId) conditions.push(eq(invoices.customerId, customerId));
    if (search) {
      const term = `%${search}%`;
      const match = or(
        ilike(invoices.invoiceNumber, term),
        ilike(sql`${customers.name}->>'ar'`, term),
        ilike(sql`${customers.name}->>'en'`, term)
      );
      if (match) conditions.push(match);
    }
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const invoicesList = await db.select({
      id: invoices.id,
      invoiceNumber: invoices.invoiceNumber,
      section: invoices.section,
      customerId: invoices.customerId,
      invoiceDate: invoices.invoiceDate,
      dueDate: invoices.dueDate,
      subtotal: invoices.subtotal,
      discountAmount: invoices.discountAmount,
      taxAmount: invoices.taxAmount,
      total: invoices.total,
      paidAmount: invoices.paidAmount,
      remainingAmount: invoices.remainingAmount,
      costTotal: invoices.costTotal,
      profit: invoices.profit,
      returnAmount: invoices.returnAmount,
      paymentMethod: invoices.paymentMethod,
      status: invoices.status,
      createdAt: invoices.createdAt,
      customerName: customers.name,
    })
    .from(invoices)
    .leftJoin(customers, eq(invoices.customerId, customers.id))
    .where(whereClause)
    .orderBy(desc(invoices.createdAt))
    .limit(limit)
    .offset(offset);

    // حساب العدد الإجمالي بنفس شروط الفلترة (مع نفس الجدول المرتبط للبحث باسم العميل)
    const countResult = await db.select({ count: sql<number>`count(*)` })
      .from(invoices)
      .leftJoin(customers, eq(invoices.customerId, customers.id))
      .where(whereClause);

    const total = Number(countResult[0]?.count || 0);

    return NextResponse.json({
      success: true,
      data: invoicesList,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching invoices:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب الفواتير' },
      { status: 500 }
    );
  }
}

// إنشاء فاتورة جديدة — معاملة واحدة: فاتورة + بنود + مخزون + حساب عميل + دفعة
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const section = parseSectionValue(body.section);
    if (!section) {
      return NextResponse.json(
        { success: false, error: 'القسم مطلوب (detergents أو cosmetics أو perfumes)' },
        { status: 400 }
      );
    }

    const params: CreateSaleParams = {
      customerId: body.customerId,
      section,
      items: body.items || [],
      discountAmount: body.discountAmount,
      discountPercentage: body.discountPercentage,
      taxAmount: body.taxAmount,
      taxPercentage: body.taxPercentage,
      paidAmount: body.paidAmount,
      paymentMethod: body.paymentMethod,
      payments: Array.isArray(body.payments) ? body.payments : undefined,
      shiftId: body.shiftId,
      dueDate: body.dueDate,
      notes: body.notes,
      organizationId: body.organizationId,
      createdBy: body.createdBy,
      // Phase 1d: تثبيت عملة الفاتورة (اختيارية — الافتراضي من isDefault).
      currencyCode: body.currencyCode,
    };

    // D1: ضغطة مزدوجة على «إتمام البيع» كانت تُنشئ فاتورتين وتخصم المخزون مرتين.
    const idempotencyKey = body.idempotencyKey ?? request.headers.get('Idempotency-Key') ?? request.headers.get('idempotency-key') ?? undefined;
    if (idempotencyKey !== undefined && !isValidKey(idempotencyKey)) {
      return NextResponse.json({ success: false, error: 'مفتاح منع التكرار غير صالح' }, { status: 400 });
    }

    const result = await db.transaction(async (tx) => {
      // الحجز أولًا داخل المعاملة: أي إعادة إرسال متزامنة تصطدم بالقيد الفريد.
      if (isValidKey(idempotencyKey)) {
        const claimed = await claim(tx, {
          scope: IdempotencyScope.INVOICE_CREATE,
          key: idempotencyKey,
          organizationId: params.organizationId ?? null,
        });
        if (!claimed.claimed) {
          return { duplicate: true as const, resultId: claimed.resultId, status: claimed.status };
        }
      }

      const sale = await createSale(tx, params);
      await recordAudit(tx, {
        userId: params.createdBy ?? null,
        organizationId: params.organizationId ?? null,
        action: 'sell',
        entityType: 'invoice',
        entityId: sale.invoice.id,
        newData: {
          invoiceNumber: sale.invoice.invoiceNumber,
          total: sale.invoice.total,
          status: sale.invoice.status,
          customerId: sale.invoice.customerId,
        },
        ...requestAuditContext(request),
      });

      if (isValidKey(idempotencyKey)) {
        await complete(tx, {
          scope: IdempotencyScope.INVOICE_CREATE,
          key: idempotencyKey,
          resultId: sale.invoice.id,
        });
      }

      return { duplicate: false as const, sale };
    });

    if (result.duplicate) {
      return NextResponse.json({
        success: true,
        duplicated: true,
        data: { invoiceId: result.resultId, status: result.status },
        message: 'تمّت معالجة هذه الفاتورة بالفعل',
      });
    }

    const sale = result.sale;
    return NextResponse.json({
      success: true,
      data: sale.invoice,
      change: sale.change,
      remaining: sale.remaining,
      payments: sale.payments,
      costTotal: sale.costTotal.toString(),
      profit: sale.profit.toString(),
      message: 'تم إنشاء الفاتورة وخصم المخزون بنجاح',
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
    console.error('Error creating invoice:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إنشاء الفاتورة' },
      { status: 500 }
    );
  }
}
