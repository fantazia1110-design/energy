import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { customers, invoices, payments, customerAccountMovements } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

// ملف العميل الكامل: البيانات + الفواتير + المدفوعات + حركات الحساب
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.id, id));

    if (!customer) {
      return NextResponse.json(
        { success: false, error: 'العميل غير موجود' },
        { status: 404 }
      );
    }

    const [customerInvoices, customerPayments, movements] = await Promise.all([
      db.select().from(invoices).where(eq(invoices.customerId, id)).orderBy(desc(invoices.invoiceDate)),
      db.select().from(payments).where(eq(payments.customerId, id)).orderBy(desc(payments.paymentDate)),
      db
        .select()
        .from(customerAccountMovements)
        .where(eq(customerAccountMovements.customerId, id))
        .orderBy(desc(customerAccountMovements.createdAt)),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        ...customer,
        invoices: customerInvoices,
        payments: customerPayments,
        movements,
      },
    });
  } catch (error) {
    console.error('Error fetching customer:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب بيانات العميل' },
      { status: 500 }
    );
  }
}

// تعديل بيانات العميل
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const [existing] = await db
      .select({ id: customers.id })
      .from(customers)
      .where(eq(customers.id, id));

    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'العميل غير موجود' },
        { status: 404 }
      );
    }

    const { code, name, phone, email, address, creditLimit, notes, isActive } = body;

    if (name !== undefined && !name?.ar?.trim()) {
      return NextResponse.json(
        { success: false, error: 'اسم العميل مطلوب' },
        { status: 400 }
      );
    }

    const [updated] = await db
      .update(customers)
      .set({
        ...(code !== undefined && { code }),
        ...(name !== undefined && { name }),
        ...(phone !== undefined && { phone }),
        ...(email !== undefined && { email }),
        ...(address !== undefined && { address }),
        ...(creditLimit !== undefined && { creditLimit: String(creditLimit) }),
        ...(notes !== undefined && { notes }),
        ...(isActive !== undefined && { isActive }),
        updatedAt: new Date(),
      })
      .where(eq(customers.id, id))
      .returning();

    return NextResponse.json({
      success: true,
      data: updated,
      message: 'تم تحديث بيانات العميل',
    });
  } catch (error) {
    console.error('Error updating customer:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تحديث بيانات العميل' },
      { status: 500 }
    );
  }
}

// حذف العميل (حذف منطقي للحفاظ على الفواتير والحركات)
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const [updated] = await db
      .update(customers)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(customers.id, id))
      .returning({ id: customers.id });

    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'العميل غير موجود' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: 'تم حذف العميل' });
  } catch (error) {
    console.error('Error deleting customer:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء حذف العميل' },
      { status: 500 }
    );
  }
}
