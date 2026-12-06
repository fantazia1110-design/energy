'use client';
import { ButtonLink } from '@/design/primitives/Button';
import StatRow from '@/design/primitives/StatRow';

import React, { useEffect, useState } from 'react';
import { StaticReportTable } from '@/components/templates/TablePresets';
import {
  ArrowRight,
  Building2,
  CalendarDays,
  CreditCard,
  FileText,
  MapPin,
  Phone,
  Printer,
  Trash2,
  User,
} from 'lucide-react';
import PageHeader from '@/components/shell/PageHeader';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import { FormCard as FormCard } from '@/design/primitives/Card';
import { Button } from '@/design/primitives/Button';
import { useConfirm } from '@/design/primitives/Overlay';
import Modal from '@/design/primitives/overlay/Modal';
import Select from '@/design/primitives/field/Select';
import { Field as Field } from '@/design/primitives/field/Field';
import { useToast } from '@/design/primitives/feedback/Toast';
import { formatDate, formatNumber } from '@/lib/utils';
import { MoneyAmount } from '@/design/primitives/Text';
import { getLocalizedName } from '@/lib/localization';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { IDV_COLORS } from '@/design/idv-palette';
import { CardShell } from '@/design/primitives/Card';

interface InvoiceItem {
  id: string;
  productId: string;
  quantity: string;
  unitPrice: string;
  discountAmount: string;
  total: string;
  notes?: string | null;
  productName?: { ar: string; en?: string } | null;
  productCode?: string | null;
}

interface InvoiceData {
  id: string;
  invoiceNumber: string;
  section: SectionId;
  customerId: string;
  invoiceDate: string;
  dueDate?: string | null;
  subtotal: string;
  discountAmount: string;
  discountPercentage?: string | null;
  taxAmount: string;
  taxPercentage?: string | null;
  total: string;
  paidAmount: string;
  remainingAmount: string;
  status: 'draft' | 'confirmed' | 'paid' | 'partially_paid' | 'cancelled';
  notes?: string | null;
  customerName?: { ar: string; en?: string } | null;
  customerPhone?: string | null;
  customerAddress?: string | null;
  items: InvoiceItem[];
}

export default function InvoiceDetailView({
  sectionId,
  id,
}: {
  sectionId?: SectionId;
  id: string;
}) {
  const toast = useToast();
  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelModal, setCancelModal] = useState(false);
  const [cancelRefundMethod, setCancelRefundMethod] = useState<'cash' | 'credit'>('credit');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/invoices/${id}`, { cache: 'no-store' });
        const json = await res.json();
        if (!cancelled) {
          if (json?.success && json.data) {
            setInvoice(json.data);
            setError('');
          } else {
            setInvoice(null);
            setError(json?.error || 'الفاتورة غير موجودة');
          }
        }
      } catch {
        if (!cancelled) {
          setInvoice(null);
          setError('تعذر الاتصال بالخادم');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const currentSection = sectionId || invoice?.section || 'perfumes';
  const base = sectionHref(currentSection as SectionId, '');
  const { confirm, confirmDialog } = useConfirm();

  // فاتورة عليها مبلغ مدفوع تحتاج اختيار مصير المدفوع: رصيد دائن (الافتراضي) أو استرداد نقدي
  const cancelInvoice = async () => {
    if (!invoice || invoice.status === 'cancelled') return;
    if (Number(invoice.paidAmount || 0) > 0) {
      setCancelRefundMethod('credit');
      setCancelModal(true);
      return;
    }
    if (!(await confirm({ title: 'إلغاء الفاتورة', message: 'هل أنت متأكد من إلغاء هذه الفاتورة؟', confirmLabel: 'تأكيد الإلغاء', tone: 'danger' }))) return;
    await runCancel();
  };

  const runCancel = async () => {
    if (!invoice) return;
    const paid = Number(invoice.paidAmount || 0) > 0;
    setCancelling(true);
    try {
      const qs = paid ? `?refundMethod=${cancelRefundMethod}` : '';
      const res = await fetch(`/api/invoices/${id}${qs}`, { method: 'DELETE' });
      const json = await res.json();
      if (json?.success) {
        setCancelModal(false);
        toast.success(
          'تم الإلغاء',
          paid && cancelRefundMethod === 'credit'
            ? 'تم إلغاء الفاتورة وتحويل المدفوع رصيدًا دائنًا للعميل'
            : 'تم إلغاء الفاتورة بنجاح'
        );
        setInvoice((prev) =>
          prev ? { ...prev, status: 'cancelled', remainingAmount: '0' } : prev
        );
      } else {
        toast.error('فشل الإلغاء', json?.error || 'حدث خطأ أثناء إلغاء الفاتورة');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setCancelling(false);
    }
  };

  const header = (
    <PageHeader
      icon={<FileText />}
      title={invoice ? `فاتورة ${invoice.invoiceNumber}` : 'تفاصيل الفاتورة'}
      subtitle={invoice ? formatDate(invoice.invoiceDate) : 'عرض بنود الفاتورة والإجماليات'}
      actions={
        <div className="flex items-center gap-2 flex-wrap" style={{ maxWidth: '100%' }}>
          <ButtonLink variant="back" href={`${base}/invoices`} >
            <ArrowRight size={18} />
            رجوع للفواتير
          </ButtonLink>
          {invoice && (
            <>
              <Button variant="secondary" bare type="button" onClick={() => window.open(`/print/invoice/${id}`, '_blank', 'noopener,width=1100,height=880')}>
                <Printer size={17} />
                طباعة
              </Button>
              {invoice.status !== 'cancelled' && (
                <Button variant="danger" bare
                  type="button"
                  
                  onClick={cancelInvoice}
                  disabled={cancelling}
                >
                  <Trash2 size={17} />
                  {cancelling ? 'جاري الإلغاء...' : 'إلغاء الفاتورة'}
                </Button>
              )}
            </>
          )}
        </div>
      }
    />
  );

  if (loading) {
    return (
      <div data-section="invoices" style={moduleCssVars('invoices')}>
        {header}
        <CardShell className="card-body text-center py-16 font-bold text-[color:var(--c-slate-500)]">
          جاري تحميل الفاتورة...
        </CardShell>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div data-section="invoices" style={moduleCssVars('invoices')}>
        {header}
        <CardShell className="card-body text-center py-16">
          <p className="text-lg font-extrabold mb-2">{error || 'الفاتورة غير موجودة'}</p>
          <ButtonLink variant="primary" href={`${base}/invoices`} className="mt-4">
            رجوع للفواتير
          </ButtonLink>
        </CardShell>
      </div>
    );
  }

  return (
    <div data-section="invoices" style={moduleCssVars('invoices')}>
      {header}
      {confirmDialog}

      <Modal
        isOpen={cancelModal}
        onClose={() => !cancelling && setCancelModal(false)}
        title="إلغاء الفاتورة"
        subtitle="الفاتورة عليها مبلغ مدفوع — اختر مصير المبلغ المدفوع"
        icon={Trash2}
        accent={{ main: IDV_COLORS.red600, light: IDV_COLORS.red400 }}
        size="md"
        className="form-tinted"
      >
        <div className="space-y-4">
          <p className="text-sm font-bold text-[var(--text-muted)]">
            المدفوع على هذه الفاتورة: <MoneyAmount plain value={Number(invoice?.paidAmount) || 0} />
          </p>
          <Field label="مصير المبلغ المدفوع" htmlFor="cancel-refund-method">
            <Select
              options={[
                { value: 'credit', label: 'رصيد دائن للعميل — يُخصم من مشترياته القادمة' },
                { value: 'cash', label: 'استرداد نقدي — قيد صرف من الخزينة' },
              ]}
              value={cancelRefundMethod}
              onChange={(v) => setCancelRefundMethod(v as 'cash' | 'credit')}
              searchable={false}
            />
          </Field>
          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setCancelModal(false)} disabled={cancelling}>
              تراجع
            </Button>
            <Button type="button" variant="danger" icon={<Trash2 size={17} />} onClick={() => void runCancel()} disabled={cancelling}>
              {cancelling ? 'جاري الإلغاء...' : 'تأكيد الإلغاء'}
            </Button>
          </div>
        </div>
      </Modal>

      <StatRow>
        <StatCard title="إجمالي الفاتورة" value={<MoneyAmount plain value={Number(invoice.total) || 0} />} icon={<FileText />} color={IDV_COLORS.amber700} colorLight={IDV_COLORS.amber400} />
        <StatCard title="المدفوع" value={<MoneyAmount plain value={Number(invoice.paidAmount) || 0} />} icon={<CreditCard />} color={IDV_COLORS.green600} colorLight={IDV_COLORS.green400} />
        <StatCard title="المتبقي" value={<MoneyAmount plain value={Number(invoice.remainingAmount) || 0} />} icon={<CalendarDays />} color={IDV_COLORS.red600} colorLight={IDV_COLORS.red400} />
        <StatCard title="عدد البنود" value={formatNumber(invoice.items.length)} icon={<Building2 />} color={IDV_COLORS.blue600} colorLight={IDV_COLORS.blue400} />
      </StatRow>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-5">
        <FormCard title="بيانات العميل" icon={User} className="lg:col-span-1">
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-extrabold text-lg">
              <User size={18}   className="idv-auto-1" style={{ ['--idv-dyn-1' as string]: 'var(--sc)' }} />
              {getLocalizedName(invoice.customerName || { ar: 'بدون عميل' })}
            </div>
            {invoice.customerPhone && (
              <div className="flex items-center gap-2 text-sm text-[color:var(--c-slate-600)]" dir="ltr">
                <Phone size={15} />
                {invoice.customerPhone}
              </div>
            )}
            {invoice.customerAddress && (
              <div className="flex items-center gap-2 text-sm text-[color:var(--c-slate-600)]">
                <MapPin size={15} />
                {invoice.customerAddress}
              </div>
            )}
            <div className="flex items-center gap-2 pt-2">
              <StatusBadge status={invoice.status} />
            </div>
            {invoice.customerId && (
              <div className="flex flex-wrap gap-2 pt-2">
                <ButtonLink variant="secondary" size="sm" href={`${base}/customers/${invoice.customerId}`} >
                  ملف العميل
                </ButtonLink>
                {Number(invoice.remainingAmount) > 0 && invoice.status !== 'cancelled' && (
                  <ButtonLink variant="primary" size="sm" href={`${base}/customers/${invoice.customerId}/payment`} >
                    <CreditCard size={15} />
                    تسجيل دفعة
                  </ButtonLink>
                )}
              </div>
            )}
          </div>
        </FormCard>

        <FormCard title="بيانات الفاتورة" icon={FileText} className="lg:col-span-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-[color:var(--c-slate-500)] font-bold">رقم الفاتورة</div>
              <div className="font-extrabold font-mono">{invoice.invoiceNumber}</div>
            </div>
            <div>
              <div className="text-[color:var(--c-slate-500)] font-bold">تاريخ الفاتورة</div>
              <div className="font-extrabold">{formatDate(invoice.invoiceDate)}</div>
            </div>
            <div>
              <div className="text-[color:var(--c-slate-500)] font-bold">تاريخ الاستحقاق</div>
              <div className="font-extrabold">{invoice.dueDate ? formatDate(invoice.dueDate) : '—'}</div>
            </div>
            <div>
              <div className="text-[color:var(--c-slate-500)] font-bold">القسم</div>
              <div className="font-extrabold">{invoice.section}</div>
            </div>
            <div>
              <div className="text-[color:var(--c-slate-500)] font-bold">الخصم</div>
              <div className="font-extrabold"><MoneyAmount plain value={Number(invoice.discountAmount) || 0} /></div>
            </div>
            <div>
              <div className="text-[color:var(--c-slate-500)] font-bold">الضريبة</div>
              <div className="font-extrabold"><MoneyAmount plain value={Number(invoice.taxAmount) || 0} /></div>
            </div>
          </div>
          {invoice.notes && (
            <div className="mt-4 pt-4 border-t">
              <div className="text-[color:var(--c-slate-500)] font-bold mb-1">ملاحظات</div>
              <p className="font-bold whitespace-pre-wrap">{invoice.notes}</p>
            </div>
          )}
        </FormCard>
      </div>

      <FormCard title="بنود الفاتورة" icon={FileText}>
        <div className="overflow-x-auto">
          <StaticReportTable
            tableClassName="table w-full min-w-[var(--p-px-680)]"
            data={invoice.items}
            keyExtractor={(item) => item.id}
            emptyMode="headers-only"
            columns={[
              { key: 'idx', header: <span className="text-right">#</span>, className: 'font-bold', render: (_, i) => i + 1 },
              { key: 'product', header: <span className="text-right">المنتج</span>, render: (item) => (<div><div className="font-extrabold">{getLocalizedName(item.productName || { ar: 'منتج محذوف' })}</div>{item.productCode && (<div className="text-xs font-mono text-[color:var(--c-slate-500)]">{item.productCode}</div>)}</div>) },
              { key: 'qty', header: <span className="text-right">الكمية</span>, className: 'font-bold', render: (item) => formatNumber(Number(item.quantity) || 0) },
              { key: 'price', header: <span className="text-right">سعر الوحدة</span>, className: 'font-bold', render: (item) => <MoneyAmount plain value={Number(item.unitPrice) || 0} /> },
              { key: 'disc', header: <span className="text-right">الخصم</span>, className: 'font-bold', render: (item) => <MoneyAmount plain value={Number(item.discountAmount) || 0} /> },
              { key: 'total', header: <span className="text-right">الإجمالي</span>, className: 'font-extrabold', render: (item) => <MoneyAmount plain value={Number(item.total) || 0} /> },
            ]}
            footerRows={[
              [{ content: 'المجموع الفرعي', colSpan: 5, className: 'text-left font-extrabold' }, { content: <MoneyAmount plain value={Number(invoice.subtotal) || 0} />, className: 'font-extrabold' }],
              [{ content: 'الإجمالي', colSpan: 5, className: 'text-left font-extrabold' }, { content: <MoneyAmount plain value={Number(invoice.total) || 0} />, className: 'font-extrabold' }],
              [{ content: 'المدفوع', colSpan: 5, className: 'text-left font-extrabold' }, { content: <MoneyAmount plain value={Number(invoice.paidAmount) || 0} />, className: 'font-extrabold text-[color:var(--c-green-700)]' }],
              [{ content: 'المتبقي', colSpan: 5, className: 'text-left font-extrabold' }, { content: <MoneyAmount plain value={Number(invoice.remainingAmount) || 0} />, className: 'font-extrabold text-[color:var(--c-red-700)]' }],
            ]}
          />
        </div>
      </FormCard>
    </div>
  );
}
