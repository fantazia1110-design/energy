import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import { isolatedTenantMutation } from '@/lib/isolated-tenant-mutation';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { customers, invoices, payments, customerAccountMovements } from '@/db/schema';
import { priceListAssignmentError } from '@/lib/price-list-server';
import { eq, desc, and, or, isNull, sql } from 'drizzle-orm';
import { requestedSection, invalidSectionParam, sectionGuardFails, isSectionMove, SECTION_MOVE_ERROR } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

// ملف العميل الكامل: البيانات + الفواتير + المدفوعات + حركات الحساب
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return isolatedTenantRead(_request, '/api/customers', (req, database, identity) => readDetail(req, { params }, database, identity), db);
}

async function readDetail(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  database: NodePgDatabase,
  identity: Readonly<TenantIdentity> | null
) {
  try {
    const { id } = await params;

    const [customer] = await database
      .select()
      .from(customers)
      .where(and(eq(customers.id, id), identity ? or(eq(customers.organizationId, identity.organizationId), isNull(customers.organizationId)) : undefined));

    if (!customer || sectionGuardFails(customer.section, requestedSection(_request))) {
      return NextResponse.json(
        { success: false, error: 'العميل غير موجود' },
        { status: 404 }
      );
    }

    const [customerInvoices, customerPayments, movements] = await Promise.all([
      database.select().from(invoices).where(and(eq(invoices.customerId, id), identity ? or(eq(invoices.organizationId, identity.organizationId), isNull(invoices.organizationId)) : undefined)).orderBy(desc(invoices.invoiceDate)),
      database.select().from(payments).where(and(eq(payments.customerId, id), identity ? or(eq(payments.organizationId, identity.organizationId), isNull(payments.organizationId)) : undefined)).orderBy(desc(payments.paymentDate)),
      database
        .select()
        .from(customerAccountMovements)
        .where(and(eq(customerAccountMovements.customerId, id), identity ? or(
          and(eq(customerAccountMovements.referenceType, 'invoice'), sql`exists (select 1 from ${invoices} where ${invoices.id} = ${customerAccountMovements.referenceId} and ${invoices.customerId} = ${id} and (${invoices.organizationId} = ${identity.organizationId} or ${invoices.organizationId} is null))`),
          and(eq(customerAccountMovements.referenceType, 'payment'), sql`exists (select 1 from ${payments} where ${payments.id} = ${customerAccountMovements.referenceId} and ${payments.customerId} = ${id} and (${payments.organizationId} = ${identity.organizationId} or ${payments.organizationId} is null))`),
        ) : undefined))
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
  const { id } = await params;
  return isolatedTenantMutation(request, '/api/customers', id, (req, database) => updateOne(req, { params }, database), db);
}

async function updateOne(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  database: NodePgDatabase
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const [existing] = await database
      .select({ id: customers.id, section: customers.section })
      .from(customers)
      .where(eq(customers.id, id));

    if (!existing || sectionGuardFails(existing.section, requestedSection(request))) {
      return NextResponse.json(
        { success: false, error: 'العميل غير موجود' },
        { status: 404 }
      );
    }
    if (isSectionMove(existing.section, body.section)) {
      return NextResponse.json({ success: false, error: SECTION_MOVE_ERROR }, { status: 400 });
    }

    const { code, name, phone, email, address, creditLimit, priceListId, notes, isActive } = body;

    if (name !== undefined && !name?.ar?.trim()) {
      return NextResponse.json(
        { success: false, error: 'اسم العميل مطلوب' },
        { status: 400 }
      );
    }

    const priceListError = await priceListAssignmentError(database, priceListId);
    if (priceListError) {
      return NextResponse.json({ success: false, error: priceListError }, { status: 400 });
    }

    const [updated] = await database
      .update(customers)
      .set({
        ...(code !== undefined && { code }),
        ...(name !== undefined && { name }),
        ...(phone !== undefined && { phone }),
        ...(email !== undefined && { email }),
        ...(address !== undefined && { address }),
        ...(creditLimit !== undefined && { creditLimit: String(creditLimit) }),
        ...(priceListId !== undefined && { priceListId: priceListId || null }),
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
  const { id } = await params;
  return isolatedTenantMutation(_request, '/api/customers', id, (req, database) => deleteOne(req, { params }, database), db);
}

async function deleteOne(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  database: NodePgDatabase
) {
  try {
    const { id } = await params;
    const [existing] = await database.select({ section: customers.section }).from(customers).where(eq(customers.id, id));
    if (!existing || sectionGuardFails(existing.section, requestedSection(_request))) {
      return NextResponse.json({ success: false, error: 'العميل غير موجود' }, { status: 404 });
    }

    const [updated] = await database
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
