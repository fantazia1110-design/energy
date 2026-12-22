import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { customers, invoices, payments } from '@/db/schema';
import { eq, and, desc } from 'drizzle-orm';
import { parseSectionValue } from '@/lib/api-section';
import { getLocalizedName } from '@/lib/localization';

export const dynamic = 'force-dynamic';

function toIso(value: Date | string | null | undefined): string {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

function invoiceDebtStatus(status: string, dueDate: string | null): 'paid' | 'partial' | 'unpaid' | 'overdue' {
  const remainingStatus = status === 'paid' ? 'paid' : status === 'partially_paid' ? 'partial' : 'unpaid';
  if (remainingStatus !== 'unpaid' && remainingStatus !== 'partial') return remainingStatus;
  if (dueDate && new Date(dueDate).getTime() < Date.now()) return 'overdue';
  return remainingStatus;
}

// قائمة المديونيات محسوبة من فواتير ومدفوعات العملاء
export async function GET(request: NextRequest) {
  try {
    const section = parseSectionValue(request.nextUrl.searchParams.get('section'));

    /* أعمدة صريحة: select() الكامل يطلب أعمدة هجرات لاحقة
       (tax_number/price_list_id) غير موجودة في قاعدة الإنتاج */
    const customerRows = await db
      .select({ id: customers.id, name: customers.name, phone: customers.phone, email: customers.email, balance: customers.balance, creditLimit: customers.creditLimit })
      .from(customers)
      .where(section ? and(eq(customers.isActive, true), eq(customers.section, section)) : eq(customers.isActive, true));

    if (customerRows.length === 0) {
      return NextResponse.json({ success: true, data: [] });
    }

    const allInvoices = await db
      .select({ id: invoices.id, customerId: invoices.customerId, invoiceNumber: invoices.invoiceNumber, invoiceDate: invoices.invoiceDate, dueDate: invoices.dueDate, total: invoices.total, paidAmount: invoices.paidAmount, remainingAmount: invoices.remainingAmount, status: invoices.status })
      .from(invoices)
      .orderBy(desc(invoices.invoiceDate));
    const allPayments = await db
      .select({ customerId: payments.customerId, paymentDate: payments.paymentDate })
      .from(payments)
      .orderBy(desc(payments.paymentDate));

    const byCustomerInvoices = new Map<string, typeof allInvoices>();
    for (const invoice of allInvoices) {
      const list = byCustomerInvoices.get(invoice.customerId) || [];
      list.push(invoice);
      byCustomerInvoices.set(invoice.customerId, list);
    }

    const lastPaymentByCustomer = new Map<string, string>();
    for (const payment of allPayments) {
      if (!lastPaymentByCustomer.has(payment.customerId)) {
        lastPaymentByCustomer.set(payment.customerId, toIso(payment.paymentDate));
      }
    }

    const data = customerRows
      .map((customer) => {
        const customerInvoices = byCustomerInvoices.get(customer.id) || [];
        const openInvoices = customerInvoices.filter((i) => Number(i.remainingAmount || 0) > 0);
        const remainingDebt = openInvoices.reduce((sum, i) => sum + Number(i.remainingAmount || 0), 0);
        if (remainingDebt <= 0) return null;

        const totalDebt = customerInvoices.reduce((sum, i) => sum + Number(i.total || 0), 0);
        const paidAmount = customerInvoices.reduce((sum, i) => sum + Number(i.paidAmount || 0), 0);
        const oldestInvoice = openInvoices
          .map((i) => toIso(i.invoiceDate))
          .filter(Boolean)
          .sort()[0] || '';
        const oldestDue = openInvoices
          .map((i) => toIso(i.dueDate))
          .filter(Boolean)
          .sort()[0] || '';
        const creditLimit = Number(customer.creditLimit || 0);
        const overdue = openInvoices.some(
          (i) => i.dueDate && new Date(i.dueDate).getTime() < Date.now()
        );

        const status: 'normal' | 'warning' | 'critical' =
          creditLimit > 0 && remainingDebt > creditLimit
            ? 'critical'
            : overdue
              ? 'warning'
              : 'normal';

        return {
          id: customer.id,
          customer: getLocalizedName(customer.name),
          phone: customer.phone || '',
          email: customer.email || undefined,
          totalDebt,
          paidAmount,
          remainingDebt,
          balance: Number(customer.balance || 0),
          oldestInvoice,
          oldestDue,
          invoicesCount: openInvoices.length,
          lastPayment: lastPaymentByCustomer.get(customer.id),
          creditLimit,
          status,
          invoices: customerInvoices.map((i) => {
            const dueDate = toIso(i.dueDate);
            return {
              id: i.id,
              number: i.invoiceNumber,
              date: toIso(i.invoiceDate),
              dueDate,
              total: Number(i.total || 0),
              paid: Number(i.paidAmount || 0),
              remaining: Number(i.remainingAmount || 0),
              status: invoiceDebtStatus(i.status, dueDate || null),
            };
          }),
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null)
      .sort((a, b) => b.remainingDebt - a.remainingDebt);

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching debts:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب المديونيات' },
      { status: 500 }
    );
  }
}
