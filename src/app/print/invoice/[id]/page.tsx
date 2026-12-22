
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return [{ id: 'demo-1' }, { id: 'demo-2' }];
}

import { getOrganizationProfile } from '@/lib/organization-profile';
import { headers } from 'next/headers';
import { getSessionFromRequest } from '@/lib/auth';
import { notFound } from 'next/navigation';
import { db } from '@/db';
import { invoices, invoiceItems, customers, products, organizations, settings } from '@/db/schema';
import { INVOICE_PRINT_SETTING_KEY, normalizeInvoicePrintSettings } from '@/lib/invoice-print-settings';
import { eq, and, or, isNull } from 'drizzle-orm';
import { formatMoneyLean, formatNumber } from '@/lib/display-format';
import { formatDate, formatDateTime } from '@/lib/utils';
import { getLocalizedName } from '@/lib/localization';
import PrintActions from '@/app/print/PrintActions';
import { Table, THead, TBody, TR, TH, TD } from '@/design/primitives/Table';

export const dynamic = 'force-dynamic';

/** الحالة إلى نص عربي ولون الشريحة */
function statusChip(status: string): { label: string; tone: 'green' | 'amber' | 'slate' | 'red' | 'blue' } {
  switch (status) {
    case 'confirmed':
      return { label: 'مؤكدة', tone: 'blue' };
    case 'paid':
      return { label: 'مدفوعة', tone: 'green' };
    case 'partially_paid':
      return { label: 'مدفوعة جزئيًا', tone: 'amber' };
    case 'cancelled':
      return { label: 'ملغاة', tone: 'red' };
    default:
      return { label: 'مسودة', tone: 'slate' };
  }
}

const SECTION_LABELS: Record<string, string> = {
  detergents: 'قسم المنظفات',
  cosmetics: 'قسم التجميل',
  perfumes: 'قسم العطور',
};

/* فاتورة المبيعات — تُطبع بألوان قسم الفواتير (هوية الفورم) بدون أي عناصر تفاعلية */
export default async function InvoicePrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // طباعة = بيانات مالية: جلسة مطلوبة، والفاتورة من مؤسسة الجلسة فقط (أو قديمة بلا مؤسسة).
  const session = await getSessionFromRequest(await headers());
  if (!session) notFound();
  const orgId = session.organizationId;

  const [invoice] = await db
    .select({
      id: invoices.id,
      organizationId: invoices.organizationId,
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
      status: invoices.status,
      notes: invoices.notes,
      customerName: customers.name,
      customerPhone: customers.phone,
      customerAddress: customers.address,
    })
    .from(invoices)
    .leftJoin(customers, and(eq(invoices.customerId, customers.id), or(eq(customers.organizationId, orgId), isNull(customers.organizationId))))
    .where(and(eq(invoices.id, id), or(eq(invoices.organizationId, orgId), isNull(invoices.organizationId))));

  if (!invoice) notFound();

  const items = await db
    .select({
      id: invoiceItems.id,
      productId: invoiceItems.productId,
      quantity: invoiceItems.quantity,
      unitPrice: invoiceItems.unitPrice,
      discountAmount: invoiceItems.discountAmount,
      total: invoiceItems.total,
      productName: products.name,
      productCode: products.code,
    })
    .from(invoiceItems)
    .leftJoin(products, and(eq(invoiceItems.productId, products.id), or(eq(products.organizationId, orgId), isNull(products.organizationId))))
    .where(eq(invoiceItems.invoiceId, id));

  const org = await getOrganizationProfile(orgId);
  const [printSettingRow] = await db.select({ value: settings.value }).from(settings).where(and(eq(settings.key, INVOICE_PRINT_SETTING_KEY), or(eq(settings.organizationId, orgId), isNull(settings.organizationId)))).limit(1);
  const printSettings = normalizeInvoicePrintSettings(printSettingRow?.value);

  const orgName = org?.name?.ar || org?.name?.en || 'برافو';
  const orgAddress = org?.address || '';
  const orgPhone = org?.phone || '';
  const orgEmail = org?.email || '';
  const orgTax = org?.taxNumber ? `الرقم الضريبي: ${org.taxNumber}` : '';

  const subtotal = parseFloat(String(invoice.subtotal)) || 0;
  const discount = parseFloat(String(invoice.discountAmount)) || 0;
  const net = Math.max(0, subtotal - discount);
  const tax = parseFloat(String(invoice.taxAmount)) || 0;
  const total = parseFloat(String(invoice.total)) || 0;
  const paid = parseFloat(String(invoice.paidAmount)) || 0;
  const remaining = Math.max(0, total - paid);
  const chip = statusChip(invoice.status as string);
  const customerLabel = invoice.customerName
    ? getLocalizedName(invoice.customerName)
    : 'بدون عميل';

  return (
    <div className="po-screen">
      <style>{`
        .po-screen {
          background: var(--pr-c-f4ede8);
          min-height: 100vh;
          padding: var(--p-rem-1-1) var(--p-rem-1) var(--p-rem-2-5);
          font-family: var(--font-ar);
          direction: rtl;
          color: var(--pr-c-431407);
        }
        .po-toolbar {
          display: flex;
          align-items: center;
          gap: var(--p-rem-0-6);
          max-width: var(--p-px-1080);
          margin: 0 auto var(--p-rem-0-9);
          position: sticky;
          top: var(--p-rem-0-5);
          z-index: 30;
        }
        .po-btn {
          display: inline-flex;
          align-items: center;
          gap: var(--p-rem-0-4);
          border: var(--p-px-1-5) solid var(--pr-c-e7c9b8);
          background: var(--pr-white);
          color: var(--pr-c-431407);
          font-weight: 800;
          font-size: var(--p-rem-0-9);
          padding: var(--p-rem-0-45) var(--p-rem-1-15);
          border-radius: var(--p-px-9999);
          cursor: pointer;
          text-decoration: none;
          box-shadow: 0 var(--p-px-2) var(--p-px-5) var(--pr-c-431407-10);
        }
        .po-btn-primary {
          background: linear-gradient(150deg, var(--pr-c-431407), var(--pr-orange-700));
          color: var(--pr-c-fed7aa);
          border-color: var(--pr-c-431407);
        }
        .po-btn-primary:hover, .po-btn:hover { filter: brightness(1.12); }
        .po-hint { font-size: var(--p-rem-0-78); font-weight: 600; color: var(--pr-c-78716c); }

        .po-sheet {
          max-width: var(--p-px-1080);
          margin: 0 auto;
          background: var(--pr-white);
          border: var(--p-px-1) solid var(--pr-c-eadfd8);
          border-radius: var(--p-px-6);
          box-shadow: 0 var(--p-px-18) var(--p-px-45) -20px var(--pr-c-431407-45);
          padding: var(--p-px-26) var(--p-px-24) var(--p-px-16);
        }

        /* الترويسة — بلون قسم الفواتير */
        .po-masthead { display: flex; justify-content: space-between; align-items: flex-start; gap: var(--p-rem-1-5); }
        .po-brand { display: flex; align-items: center; gap: var(--p-rem-0-85); min-width: 0; }
        .po-brand-mark {
          flex: 0 0 auto;
          width: var(--p-px-68); height: var(--p-px-68);
          border-radius: var(--p-px-18);
          display: flex; align-items: center; justify-content: center;
          background: linear-gradient(150deg, var(--pr-c-431407) 0%, var(--pr-c-7c2d12) 55%, var(--pr-orange-700) 100%);
          color: var(--pr-c-fed7aa);
          font-size: var(--p-rem-2-1); font-weight: 900;
          border: var(--p-px-1-5) solid var(--pr-c-fed7aa-60);
          box-shadow: inset 0 var(--p-px-2) 0 var(--pr-white-22), 0 var(--p-px-6) var(--p-px-14) -6px var(--pr-c-431407-60);
        }
        .po-brand h1 { font-size: var(--p-rem-1-7); font-weight: 900; margin: 0; color: var(--pr-c-431407); letter-spacing: 0.01em; }
        .po-brand small { display: block; font-size: var(--p-rem-0-66); font-weight: 700; color: var(--pr-c-78716c); letter-spacing: 0.18em; text-transform: uppercase; }
        .po-company-meta { font-size: var(--p-rem-0-72); color: var(--pr-c-57534e); font-weight: 600; margin-top: var(--p-rem-0-15); line-height: 1.7; }

        .po-doc-id { text-align: left; flex: 0 0 auto; }
        .po-doc-title { font-size: var(--p-rem-2); font-weight: 900; color: var(--pr-c-431407); margin: 0; line-height: 1.1; }
        .po-doc-sub { font-size: var(--p-rem-0-64); font-weight: 800; color: var(--pr-orange-700); letter-spacing: 0.22em; text-transform: uppercase; margin-top: var(--p-px-2); }
        .po-po-number { display: inline-block; margin-top: var(--p-rem-0-45); font-size: var(--p-rem-0-95); font-weight: 800; color: var(--pr-c-431407); background: var(--pr-orange-50); border: var(--p-px-1-5) solid var(--pr-orange-300); padding: var(--p-rem-0-15) var(--p-rem-0-85); border-radius: var(--p-px-6); font-variant-numeric: tabular-nums; direction: ltr; }

        .po-divider { height: var(--p-px-4); margin: var(--p-rem-0-85) 0 var(--p-rem-1); border-radius: var(--p-px-9999); background: linear-gradient(90deg, var(--pr-c-431407) 0%, var(--pr-c-7c2d12) 30%, var(--pr-c-fed7aa) 52%, var(--pr-orange-700) 76%, var(--pr-c-431407) 100%); }

        .po-chip { display: inline-block; font-size: var(--p-rem-0-72); font-weight: 800; border-radius: var(--p-px-9999); padding: var(--p-rem-0-18) var(--p-rem-0-8); border: var(--p-px-1-5) solid transparent; }
        .po-chip-green { background: var(--pr-green-50); border-color: var(--pr-green-200); color: var(--pr-green-700); }
        .po-chip-amber { background: var(--pr-amber-50); border-color: var(--pr-amber-200); color: var(--pr-amber-700); }
        .po-chip-slate { background: var(--pr-slate-50); border-color: var(--pr-slate-200); color: var(--pr-slate-600); }
        .po-chip-red   { background: var(--pr-red-50); border-color: var(--pr-red-200); color: var(--pr-red-700); }
        .po-chip-blue  { background: var(--pr-blue-50); border-color: var(--pr-blue-200); color: var(--pr-blue-700); }

        /* شريط بيانات العميل والفاتورة */
        .po-meta { display: grid; grid-template-columns: 1.35fr 1fr 1fr 0.75fr; gap: 0; border: var(--p-px-1-5) solid var(--pr-c-eadfd8); border-radius: var(--p-px-8); overflow: hidden; margin-bottom: var(--p-rem-1); }
        .po-meta > div { padding: var(--p-rem-0-55) var(--p-rem-0-75); background: var(--pr-c-fdf7f3); border-inline-start: var(--p-px-1) solid var(--pr-c-eadfd8); }
        .po-meta > div:first-child { border-inline-start: none; }
        .po-meta span { display: block; font-size: var(--p-rem-0-62); font-weight: 800; color: var(--pr-c-78716c); letter-spacing: 0.05em; margin-bottom: var(--p-px-2); }
        .po-meta b { font-size: var(--p-rem-0-82); font-weight: 800; color: var(--pr-c-431407); font-variant-numeric: tabular-nums; }
        .po-meta small { display: block; font-size: var(--p-rem-0-66); color: var(--pr-c-78716c); font-weight: 600; margin-top: var(--p-px-1); }

        /* جدول البنود */
        .po-table { width: 100%; border-collapse: collapse; font-size: var(--p-rem-0-82); margin-bottom: var(--p-rem-1); }
        .po-table thead th { background: linear-gradient(150deg, var(--pr-c-431407), var(--pr-c-7c2d12)); color: var(--pr-c-fed7aa); font-weight: 800; font-size: var(--p-rem-0-74); letter-spacing: 0.03em; padding: var(--p-rem-0-5) var(--p-rem-0-6); text-align: right; border: none; }
        .po-table thead th.center { text-align: center; }
        .po-table tbody td { padding: var(--p-rem-0-42) var(--p-rem-0-6); border-bottom: var(--p-px-1) solid var(--pr-c-eadfd8); font-variant-numeric: tabular-nums; }
        .po-table tbody tr:nth-child(even) { background: var(--pr-c-fdf7f3); }
        .po-table tbody tr:last-child td { border-bottom: none; }
        .po-table .num { text-align: center; }
        .po-table .item { font-weight: 700; color: var(--pr-c-431407); }
        .po-table .muted { color: var(--pr-c-78716c); font-size: var(--p-rem-0-72); }

        /* الإجماليات */
        .po-bottom { display: flex; justify-content: space-between; gap: var(--p-rem-1-25); align-items: flex-end; margin-bottom: var(--p-rem-1); }
        .po-notes { flex: 1 1 auto; min-width: 0; font-size: var(--p-rem-0-78); color: var(--pr-c-44403c); background: var(--pr-c-fdf7f3); border: var(--p-px-1) dashed var(--pr-c-e7c9b8); border-radius: var(--p-px-8); padding: var(--p-rem-0-55) var(--p-rem-0-75); line-height: 1.85; }
        .po-notes b { color: var(--pr-c-431407); }
        .po-totals { flex: 0 0 var(--p-px-265); font-variant-numeric: tabular-nums; }
        .po-totals .row { display: flex; justify-content: space-between; gap: var(--p-rem-1); padding: var(--p-rem-0-22) var(--p-rem-0-1); font-size: var(--p-rem-0-8); color: var(--pr-c-44403c); border-bottom: var(--p-px-1) dotted var(--pr-c-eadfd8); }
        .po-totals .row b { font-weight: 700; color: var(--pr-c-431407); }
        .po-totals .row.grand { background: linear-gradient(150deg, var(--pr-c-431407), var(--pr-orange-700)); color: var(--pr-c-fed7aa); border-radius: var(--p-px-6); padding: var(--p-rem-0-45) var(--p-rem-0-65); margin-top: var(--p-rem-0-4); border-bottom: none; font-size: var(--p-rem-1-05); align-items: center; }
        .po-totals .row.grand span { font-size: var(--p-rem-0-75); font-weight: 700; color: var(--pr-c-fde7d3); }
        .po-totals .row.grand b { color: var(--pr-c-fed7aa); font-size: var(--p-rem-1-15); }
        .po-totals .row.paid { padding-top: var(--p-rem-0-4); border-bottom: none; }
        .po-totals .remain-ok { color: var(--pr-green-700); font-weight: 800; }
        .po-totals .remain-due { color: var(--pr-red-700); font-weight: 800; }

        /* شروط وأحكام */
        .po-terms { border-top: var(--p-px-1) solid var(--pr-c-eadfd8); padding-top: var(--p-rem-0-6); margin-bottom: var(--p-rem-0-9); }
        .po-terms b { font-size: var(--p-rem-0-72); color: var(--pr-c-431407); display: block; margin-bottom: var(--p-rem-0-25); }
        .po-terms ol { margin: 0; padding: 0; list-style: none; font-size: var(--p-rem-0-68); color: var(--pr-c-57534e); line-height: 1.9; counter-reset: term; }
        .po-terms li { counter-increment: term; padding-inline-start: var(--p-rem-1-35); position: relative; }
        .po-terms li::before { content: counter(term) '.'; position: absolute; inset-inline-start: 0; font-weight: 800; color: var(--pr-orange-700); }

        /* التوقيعات */
        .po-signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--p-rem-0-9); margin-top: var(--p-rem-0-5); }
        .po-sig { border: var(--p-px-1-5) dashed var(--pr-c-a8a29e); border-radius: var(--p-px-8); height: var(--p-px-88); padding: var(--p-rem-0-45) var(--p-rem-0-65); display: flex; flex-direction: column; justify-content: space-between; }
        .po-sig span { font-size: var(--p-rem-0-68); font-weight: 800; color: var(--pr-c-57534e); }
        .po-sig small { font-size: var(--p-rem-0-62); color: var(--pr-c-a8a29e); }

        .po-foot { text-align: center; font-size: var(--p-rem-0-62); color: var(--pr-c-a8a29e); border-top: var(--p-px-1) solid var(--pr-c-eadfd8); padding-top: var(--p-rem-0-55); margin-top: var(--p-rem-0-4); font-variant-numeric: tabular-nums; }

        @page { size: A4; margin: 13mm; }
        @media print {
          /* بدونها يطبع المتصفح النص الفاتح على خلفية بيضاء (ترويسة الجدول والإجمالي) */
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .po-screen { background: var(--pr-white); padding: 0; }
          .po-toolbar, .bottom-nav, .bravo-scroll-fab, .toast-container { display: none !important; }
          .po-sheet { border: none; box-shadow: none; max-width: none; border-radius: 0; padding: 0; }
          .po-table thead { display: table-header-group; }
          .po-table tr, .po-sig, .po-totals .row.grand { break-inside: avoid; }
        }
        @media (max-width: var(--p-px-760)) {
          .po-masthead { flex-direction: column; gap: var(--p-rem-0-75); }
          .po-doc-id { text-align: right; }
          .po-meta { grid-template-columns: 1fr 1fr; }
          .po-meta > div { border-bottom: var(--p-px-1) solid var(--pr-c-eadfd8); }
          .po-bottom { flex-direction: column; align-items: stretch; }
          .po-totals { flex: 1 1 auto; }
          .po-signatures { grid-template-columns: 1fr; }
        }
      `}</style>

      <PrintActions />

      <article className="po-sheet">
        {/* الترويسة — بلون الفورم */}
        <header className="po-masthead">
          <div className="po-brand">
            <div className="po-brand-mark">ب</div>
            <div>
              <h1>{orgName}</h1>
              <small>Bravo Formula &amp; Factory</small>
              <div className="po-company-meta">
                {orgAddress && <div>{orgAddress}</div>}
                <div>
                  {orgPhone && <span>{orgPhone}</span>}
                  {orgPhone && orgEmail && ' · '}
                  {orgEmail && <span dir="ltr">{orgEmail}</span>}
                </div>
                {orgTax && <div>{orgTax}</div>}
              </div>
            </div>
          </div>
          <div className="po-doc-id">
            <h2 className="po-doc-title">فاتورة</h2>
            <div className="po-doc-sub">Invoice</div>
            <div className="po-po-number">{invoice.invoiceNumber}</div>
            <div className="mt-1"><span className={`po-chip po-chip-${chip.tone}`}>{chip.label}</span></div>
          </div>
        </header>

        <div className="po-divider" />

        {/* شريط بيانات العميل والفاتورة */}
        <section className="po-meta" aria-label="بيانات الفاتورة">
          <div>
            <span>العميل</span>
            <b>{customerLabel}</b>
            {invoice.customerPhone && <small dir="ltr">{invoice.customerPhone}</small>}
            {invoice.customerAddress && <small>{invoice.customerAddress}</small>}
          </div>
          <div>
            <span>تاريخ الفاتورة</span>
            <b>{formatDateTime(invoice.invoiceDate)}</b>
          </div>
          <div>
            <span>تاريخ الاستحقاق</span>
            <b>{invoice.dueDate ? formatDate(invoice.dueDate) : '—'}</b>
          </div>
          <div>
            <span>القسم</span>
            <b>{SECTION_LABELS[invoice.section ?? ''] || invoice.section || '—'}</b>
          </div>
        </section>

        {/* جدول البنود */}
        <Table className="po-table" aria-label="بنود الفاتورة">
          <THead>
            <TR>
              <TH  className="pinv-auto-1">#</TH>
              <TH>المنتج</TH>
              <TH className="center pinv-auto-2" >الكمية</TH>
              <TH className="center pinv-auto-3" >سعر الوحدة</TH>
              <TH className="center pinv-auto-4" >الخصم</TH>
              <TH className="center pinv-auto-5" >الإجمالي</TH>
            </TR>
          </THead>
          <TBody>
            {items.length === 0 && (
              <TR><TD className="num muted" colSpan={6}>لا توجد بنود في هذه الفاتورة</TD></TR>
            )}
            {items.map((item, i) => {
              const qty = parseFloat(String(item.quantity)) || 0;
              const price = parseFloat(String(item.unitPrice)) || 0;
              const disc = parseFloat(String(item.discountAmount)) || 0;
              const totalRow = parseFloat(String(item.total)) || qty * price - disc;
              return (
                <TR key={item.id}>
                  <TD className="num muted">{i + 1}</TD>
                  <TD className="item">
                    {item.productName ? getLocalizedName(item.productName) : 'منتج محذوف'}
                    {item.productCode && <div className="muted" dir="ltr">{item.productCode}</div>}
                  </TD>
                  <TD className="num">{formatNumber(qty)}</TD>
                  <TD className="num">{formatMoneyLean(price)}</TD>
                  <TD className="num">{disc > 0 ? `− ${formatMoneyLean(disc)}` : '—'}</TD>
                  <TD className="num pinv-auto-6" >{formatMoneyLean(totalRow)}</TD>
                </TR>
              );
            })}
          </TBody>
        </Table>

        {/* الإجماليات */}
        <div className="po-bottom">
          <div className="po-notes">
            {invoice.notes ? (
              <><b>ملاحظات: </b>{invoice.notes}</>
            ) : (
              printSettings.defaultNote ? <><b>ملاحظات: </b>{printSettings.defaultNote}</> : null
            )}
          </div>
          <div className="po-totals" aria-label="الإجماليات">
            <div className="row"><span>الإجمالي الفرعي</span><b>{formatMoneyLean(subtotal)}</b></div>
            {discount > 0 && <div className="row"><span>الخصم</span><b>− {formatMoneyLean(discount)}</b></div>}
            {discount > 0 && <div className="row"><span>الصافي بعد الخصم</span><b>{formatMoneyLean(net)}</b></div>}
            {tax > 0 && <div className="row"><span>الضريبة</span><b>{formatMoneyLean(tax)}</b></div>}
            <div className="row grand"><span>الإجمالي الكلي</span><b>{formatMoneyLean(total)}</b></div>
            {paid > 0 && <div className="row paid"><span>المدفوع</span><b>{formatMoneyLean(paid)}</b></div>}
            {(paid > 0 || remaining > 0) && (remaining <= 0
              ? <div className="row"><span className="remain-ok">مدفوعة بالكامل ✓</span><b>—</b></div>
              : <div className="row"><span>المتبقي</span><b className="remain-due">{formatMoneyLean(remaining)}</b></div>)}
          </div>
        </div>

        {/* شروط وأحكام */}
        {printSettings.showTerms && <section className="po-terms">
          <b>شروط وأحكام الفاتورة</b>
          <ol>
            <li>الأسعار المذكورة نهائية وشاملة لكل ما هو مرتبط بالتوريد ما لم يُذكر خلاف ذلك في هذه الفاتورة.</li>
            <li>تُسلَّم البضاعة وفق طلب العميل وبحد أقصى خلال سبعة أيام من تاريخ هذه الفاتورة، ما لم يُتفق على خلاف ذلك.</li>
            <li>أي اعتراض على الأصناف أو الكميات يُقدَّم كتابيًا خلال ثلاثة أيام من الاستلام ولا يُعتد بأي مطالبة بعد ذلك.</li>
            <li>الدفع وفق شروط الائتمان المتفق عليها مسبقًا، ولا يُعتد بأي اتفاق شفهي يخالف هذه الفاتورة.</li>
          </ol>
        </section>}

        {/* التوقيعات */}
        {printSettings.showSignatures && <div className="po-signatures">
          <div className="po-sig"><span>العميل / المستلم — التوقيع</span><small>التاريخ: ...... / ...... / …………</small></div>
          <div className="po-sig"><span>ختم الشركة</span><small>التاريخ: ...... / ...... / …………</small></div>
          <div className="po-sig"><span>اعتماد المبيعات</span><small>التاريخ: ...... / ...... / …………</small></div>
        </div>}

        <footer className="po-foot">
          تم إنشاء هذا المستند آليًا بواسطة نظام BRAVO لإدارة التصنيع والتركيبات — {formatDateTime(new Date())} — BRAVO FORMULA &amp; FACTORY
        </footer>
      </article>
    </div>
  );
}
