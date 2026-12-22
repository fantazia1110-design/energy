import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { invoices, invoiceItems, invoicePayments, customers, products } from '@/db/schema';
import { eq, and, or, isNull, isNotNull } from 'drizzle-orm';
import { cancelInvoice, SalesError } from '@/lib/sales-service';
import { InventoryError } from '@/lib/inventory-service';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';
import { requestedSection, invalidSectionParam, sectionGuardFails, isSectionMove, SECTION_MOVE_ERROR } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

function errorResponse(error: unknown) {
  if (error instanceof SalesError) {
    return NextResponse.json(
      { success: false, error: error.message, details: error.details },
      { status: error.status }
    );
  }
  if (error instanceof InventoryError) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
  console.error('Error handling invoice:', error);
  return NextResponse.json(
    { success: false, error: 'حدث خطأ أثناء معالجة الفاتورة' },
    { status: 500 }
  );
}

// جلب فاتورة كاملة مع البنود والعميل
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return isolatedTenantRead(_request, '/api/invoices', (req, database, identity) => readDetail(req, { params }, database, identity), db);
}

async function readDetail(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  database: NodePgDatabase,
  identity: Readonly<TenantIdentity> | null
) {
  try {
    const { id } = await params;

    const [invoice] = await database
      .select({
        id: invoices.id,
        invoiceNumber: invoices.invoiceNumber,
        section: invoices.section,
        customerId: identity ? customers.id : invoices.customerId,
        invoiceDate: invoices.invoiceDate,
        dueDate: invoices.dueDate,
        subtotal: invoices.subtotal,
        discountAmount: invoices.discountAmount,
        discountPercentage: invoices.discountPercentage,
        taxAmount: invoices.taxAmount,
        taxPercentage: invoices.taxPercentage,
        total: invoices.total,
        paidAmount: invoices.paidAmount,
        remainingAmount: invoices.remainingAmount,
        costTotal: invoices.costTotal,
        profit: invoices.profit,
        returnAmount: invoices.returnAmount,
        paymentMethod: invoices.paymentMethod,
        status: invoices.status,
        notes: invoices.notes,
        createdAt: invoices.createdAt,
        customerName: customers.name,
        customerPhone: customers.phone,
        customerAddress: customers.address,
      })
      .from(invoices)
      .leftJoin(customers, identity ? and(eq(invoices.customerId, customers.id), or(eq(customers.organizationId, identity.organizationId), isNull(customers.organizationId))) : eq(invoices.customerId, customers.id))
      .where(and(eq(invoices.id, id), identity ? or(eq(invoices.organizationId, identity.organizationId), isNull(invoices.organizationId)) : undefined));

    if (!invoice || sectionGuardFails(invoice.section, requestedSection(_request))) {
      return NextResponse.json(
        { success: false, error: 'الفاتورة غير موجودة' },
        { status: 404 }
      );
    }

    const items = await database
      .select({
        id: invoiceItems.id,
        productId: invoiceItems.productId,
        quantity: invoiceItems.quantity,
        unitPrice: invoiceItems.unitPrice,
        discountAmount: invoiceItems.discountAmount,
        total: invoiceItems.total,
        costAtTime: invoiceItems.costAtTime,
        notes: invoiceItems.notes,
        productName: products.name,
        productCode: products.code,
        barcode: products.barcode,
      })
      .from(invoiceItems)
      .leftJoin(products, identity ? and(eq(invoiceItems.productId, products.id), or(eq(products.organizationId, identity.organizationId), isNull(products.organizationId))) : eq(invoiceItems.productId, products.id))
      .where(and(eq(invoiceItems.invoiceId, id), identity ? isNotNull(products.id) : undefined));

    const paymentRows = await database
      .select()
      .from(invoicePayments)
      .where(and(eq(invoicePayments.invoiceId, id), identity ? or(eq(invoicePayments.organizationId, identity.organizationId), isNull(invoicePayments.organizationId)) : undefined));

    return NextResponse.json({
      success: true,
      data: { ...invoice, items, payments: paymentRows },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

// تحديث بيانات أساسية في الفاتورة (بدون تعديل البنود)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const [existing] = await db
      .select({ id: invoices.id, status: invoices.status, section: invoices.section })
      .from(invoices)
      .where(eq(invoices.id, id));

    if (!existing || sectionGuardFails(existing.section, requestedSection(request))) {
      return NextResponse.json(
        { success: false, error: 'الفاتورة غير موجودة' },
        { status: 404 }
      );
    }
    if (isSectionMove(existing.section, body.section)) {
      return NextResponse.json({ success: false, error: SECTION_MOVE_ERROR }, { status: 400 });
    }

    if (body.status === 'cancelled') {
      const cancelled = await db.transaction(async (tx) => {
        const result = await cancelInvoice(tx, id, { refundMethod: body.refundMethod });
        await recordAudit(tx, {
          action: 'cancel',
          entityType: 'invoice',
          entityId: id,
          newData: { status: 'cancelled', refundMethod: body.refundMethod === 'cash' ? 'cash' : 'credit' },
          ...requestAuditContext(request),
        });
        return result;
      });
      return NextResponse.json({
        success: true,
        data: cancelled,
        message: 'تم إلغاء الفاتورة وإرجاع المخزون وتحديث حساب العميل',
      });
    }

    if (existing.status === 'cancelled') {
      return NextResponse.json(
        { success: false, error: 'لا يمكن تعديل فاتورة ملغاة' },
        { status: 400 }
      );
    }

    const [updated] = await db
      .update(invoices)
      .set({
        ...(body.status !== undefined && { status: body.status }),
        ...(body.dueDate !== undefined && {
          dueDate: body.dueDate ? new Date(body.dueDate) : null,
        }),
        ...(body.notes !== undefined && { notes: body.notes }),
        updatedAt: new Date(),
      })
      .where(eq(invoices.id, id))
      .returning();

    return NextResponse.json({
      success: true,
      data: updated,
      message: 'تم تحديث الفاتورة',
    });
  } catch (error) {
    return errorResponse(error);
  }
}

// إلغاء الفاتورة (حذف منطقي مع عكس الأثر المحاسبي والمخزني)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const refundMethodParam = new URL(request.url).searchParams.get('refundMethod');
    const refundMethod =
      refundMethodParam === 'cash' || refundMethodParam === 'credit' ? refundMethodParam : undefined;
    const [existing] = await db.select({ section: invoices.section }).from(invoices).where(eq(invoices.id, id));
    if (!existing || sectionGuardFails(existing.section, requestedSection(request))) {
      return NextResponse.json({ success: false, error: 'الفاتورة غير موجودة' }, { status: 404 });
    }
    const result = await db.transaction(async (tx) => {
      const cancelled = await cancelInvoice(tx, id, { refundMethod });
      await recordAudit(tx, {
        action: 'cancel',
        entityType: 'invoice',
        entityId: id,
        newData: { status: 'cancelled', refundMethod: refundMethod ?? 'credit' },
        ...requestAuditContext(request),
      });
      return cancelled;
    });
    return NextResponse.json({
      success: true,
      data: result,
      message: 'تم إلغاء الفاتورة وإرجاع المخزون وتحديث حساب العميل',
    });
  } catch (error) {
    return errorResponse(error);
  }
}
