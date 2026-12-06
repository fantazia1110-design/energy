'use client';
import { ButtonLink } from '@/design/primitives/Button';
import StatRow from '@/design/primitives/StatRow';

import React, { useState } from 'react';
import {
  Search,
  CreditCard,
  Phone,
  Mail,
  Calendar,
  DollarSign,
  ArrowRight,
  Eye,
  Edit,
  AlertTriangle,
  CheckCircle,
  FileText,
  X,
  Download,
  ArrowLeft,
} from 'lucide-react';
import { formatCurrency, formatNumber, formatDate, formatDigits } from '@/lib/utils';
import { DetailPageTemplate } from '@/components/templates/PageArchetypes';
import { FinancialTable } from '@/components/templates/TablePresets';
import { RMStatusPill } from '@/design/primitives/Badge';
import { RMMoney } from '@/design/primitives/Text';
import Modal from '@/design/primitives/overlay/Modal';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import { useToast } from '@/design/primitives/feedback/Toast';
import { useSectionList } from '@/lib/use-section-list';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import Link from 'next/link';
import Stable from '@/design/primitives/StableSpan';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { Button } from '@/design/primitives/Button';
import { DCV_COLORS } from '@/design/dcv-palette';
import { CardShell } from '@/design/primitives/Card';

interface CustomerDebt {
  id: string;
  customer: string;
  phone: string;
  email?: string;
  totalDebt: number;
  paidAmount: number;
  remainingDebt: number;
  oldestInvoice: string;
  invoicesCount: number;
  lastPayment?: string;
  creditLimit: number;
  status: 'normal' | 'warning' | 'critical';
  invoices: InvoiceDetail[];
}

interface InvoiceDetail {
  id: string;
  number: string;
  date: string;
  dueDate: string;
  total: number;
  paid: number;
  remaining: number;
  status: 'paid' | 'partial' | 'unpaid' | 'overdue';
}

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'normal':
      return <RMStatusPill bg={DCV_COLORS.green600} border={DCV_COLORS.green700}>سداد منتظم</RMStatusPill>;
    case 'warning':
      return <RMStatusPill bg={DCV_COLORS.amber500} border={DCV_COLORS.amber600}>متأخر</RMStatusPill>;
    case 'critical':
      return <RMStatusPill bg={DCV_COLORS.red600} border={DCV_COLORS.red700}>حرج</RMStatusPill>;
    default:
      return null;
  }
};

const getInvoiceStatusBadge = (status: string) => {
  switch (status) {
    case 'paid':
      return <RMStatusPill bg={DCV_COLORS.green600} border={DCV_COLORS.green700}>مسدد</RMStatusPill>;
    case 'partial':
      return <RMStatusPill bg={DCV_COLORS.amber500} border={DCV_COLORS.amber600}>جزئي</RMStatusPill>;
    case 'unpaid':
      return <RMStatusPill bg={DCV_COLORS.slate500} border={DCV_COLORS.slate600}>غير مسدد</RMStatusPill>;
    case 'overdue':
      return <RMStatusPill bg={DCV_COLORS.red600} border={DCV_COLORS.red700}>متأخر</RMStatusPill>;
    default:
      return null;
  }
};

export default function DebtsCollectDetailView({ sectionId, debtId }: { sectionId?: SectionId; debtId?: string }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const toast = useToast();
  const { data: fetchedDebts, loading, refresh } = useSectionList<CustomerDebt>('/api/debts', sectionId);
  const paymentKey = useIdempotencyKey();
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerDebt | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  // رقم المديونية في المسار هو معرّف العميل نفسه كما يرد من /api/debts
  const debt = fetchedDebts.find((item) => item.id === debtId) ?? null;

  const handleOpenDetail = (item: CustomerDebt) => {
    setSelectedCustomer(item);
    setShowDetailModal(true);
  };

  const handleRecordPayment = async (item: CustomerDebt, amount: number): Promise<boolean> => {
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.warning('قيمة غير صحيحة', 'أدخل مبلغ تحصيل أكبر من صفر');
      return false;
    }
    try {
      const res = await fetch(`/api/customers/${item.id}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount,
          paymentMethod: 'cash',
          paymentDate: new Date(),
          // نفس المفتاح عند إعادة المحاولة بعد فشل شبكة/مضاعفة الضغط
          idempotencyKey: paymentKey.getKey(),
        }),
      });
      const json = await res.json();
      if (json?.duplicated) {
        // أُرسلت من قبل بنفس المفتاح (نجحت سابقًا وفقدنا الرد): لا عملية جديدة
        paymentKey.resetKey();
        toast.info('الدفعة مسجلة بالفعل', 'تم تسجيل هذه الدفعة سابقًا — تحديث بيانات التحصيل');
        refresh();
        return false;
      } else if (json?.success) {
        paymentKey.resetKey();
        toast.success('تم التسجيل', `تم تسجيل تحصيل ${formatCurrency(amount)} للعميل ${item.customer}`);
        refresh();
        setShowDetailModal(false);
        setSelectedCustomer(null);
        return true;
      } else {
        toast.error('فشل تسجيل الدفعة', json?.error || 'حدث خطأ غير متوقع');
        return false;
      }
    } catch {
      // انقطاع اتصال: المفتاح باقٍ ⇒ إعادة الضغط ترسل نفس المفتاح بدل دفعة ثانية
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم — أعد المحاولة، لن تُسجَّل دفعة مكررة');
      return false;
    }
  };

  const debtColumns = [
    {
      key: 'customer',
      header: 'العميل',
      render: (item: CustomerDebt) => (
        <div>
          <p className="font-bold">{item.customer}</p>
          <p className="text-sm text-[var(--text-muted)] flex items-center gap-1">
            <Phone size={12} />
            {formatDigits(item.phone)}
          </p>
        </div>
      ),
    },
    {
      key: 'totalDebt',
      header: 'إجمالي المديونية',
      render: (item: CustomerDebt) => (
        <RMMoney value={item.totalDebt} className="font-extrabold text-[color:var(--c-red-600)]" />
      ),
    },
    {
      key: 'remainingDebt',
      header: 'المتبقي للتحصيل',
      render: (item: CustomerDebt) => (
        <RMMoney value={item.remainingDebt} className="font-extrabold text-[color:var(--c-orange-600)]" />
      ),
    },
    {
      key: 'paidAmount',
      header: 'المسدد',
      render: (item: CustomerDebt) => (
        <RMMoney value={item.paidAmount} className="font-bold text-[color:var(--c-green-600)]" />
      ),
    },
    {
      key: 'invoicesCount',
      header: 'الفواتير',
      render: (item: CustomerDebt) => (
        <RMStatusPill bg={DCV_COLORS.sky600} border={DCV_COLORS.sky700}>
          <Stable>{item.invoicesCount}</Stable> فاتورة
        </RMStatusPill>
      ),
    },
    {
      key: 'oldestInvoice',
      header: 'أقدم فاتورة',
      render: (item: CustomerDebt) => (
        <span className="font-semibold">{formatDate(item.oldestInvoice)}</span>
      ),
    },
    {
      key: 'status',
      header: 'حالة التحصيل',
      render: (item: CustomerDebt) => getStatusBadge(item.status),
    },
    {
      key: 'actions',
      header: 'الإجراءات',
      className: 'rm-col-actions',
      render: (item: CustomerDebt) => (
        <div className="flex items-center gap-2">
          <Button bare
            onClick={() => handleOpenDetail(item)}
            className="p-2 dsr-chip bg-[color:var(--c-blue-50)] text-[color:var(--c-blue-600)] hover:bg-[color:var(--c-blue-100)] transition-colors"
            title="تفاصيل وتحصيل"
          >
            <Eye size={16} />
          </Button>
          <Button bare
            onClick={(e) => { e.stopPropagation(); void handleRecordPayment(item, item.remainingDebt); }}
            className="p-2 dsr-chip bg-[color:var(--c-green-50)] text-[color:var(--c-green-600)] hover:bg-[color:var(--c-green-100)] transition-colors"
            title="تسجيل تحصيل كامل"
          >
            <DollarSign size={16} />
          </Button>
          <Link
            href={`${base}/debts/${item.id}/collect`}
            className="p-2 dsr-chip bg-[color:var(--c-gray-50)] text-[color:var(--c-gray-600)] hover:bg-[color:var(--c-gray-100)] transition-colors"
          >
            <ArrowRight size={16} />
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div data-section="debts" style={moduleCssVars('debts')}>
      <DetailPageTemplate
        icon={<CreditCard />}
        title="تفاصيل التحصيل"
        subtitle="تفصيل مديونية العميل وإجراءات التحصيل"
        color={DCV_COLORS.rose600}
        colorLight={DCV_COLORS.red500}
        actions={
          <>
            {debt && (
              <HeaderActionButton
                label="تسجيل تحصيل كامل"
                icon={<DollarSign size={16} />}
                color={DCV_COLORS.green600}
                colorLight={DCV_COLORS.green600}
                index={1}
                onClick={() => { void handleRecordPayment(debt, debt.remainingDebt); }}
              />
            )}
            <Link
              href={`${base}/debts/collect`}
              className="p-2 dsr-chip bg-[color:var(--c-gray-50)] text-[color:var(--c-gray-600)] hover:bg-[color:var(--c-gray-100)] transition-colors"
              title="العودة لقائمة التحصيل"
            >
              <ArrowLeft size={20} />
            </Link>
          </>
        }
      />
      <div className="space-y-6">
        {loading ? (
          <CardShell className="card-body text-center py-12 text-[var(--text-muted)] font-bold">جاري التحميل...</CardShell>
        ) : !debt ? (
          <CardShell className="card-body text-center py-12">
            <p className="font-extrabold mb-3">العميل غير موجود</p>
            <ButtonLink variant="primary" href={`${base}/debts/collect`} >
              <ArrowRight size={18} />
              العودة لقائمة التحصيل
            </ButtonLink>
          </CardShell>
        ) : (
          <>
            {/* ملخص العميل */}
            <StatRow>
              <StatCard label="إجمالي المديونية" value={<MoneyAmount plain value={debt.totalDebt} />} icon={<CreditCard size={20} />} color={DCV_COLORS.red600} colorLight={DCV_COLORS.red500} />
              <StatCard label="المتبقي للتحصيل" value={<MoneyAmount plain value={debt.remainingDebt} />} icon={<DollarSign size={20} />} color={DCV_COLORS.amber500} colorLight={DCV_COLORS.amber500} />
              <StatCard label="المسدد" value={<MoneyAmount plain value={debt.paidAmount} />} icon={<CheckCircle size={20} />} color={DCV_COLORS.green600} colorLight={DCV_COLORS.green600} />
              <StatCard label="الفواتير" value={<Stable>{formatNumber(debt.invoicesCount, 0)}</Stable>} icon={<FileText size={20} />} color={DCV_COLORS.sky600} colorLight={DCV_COLORS.sky600} />
            </StatRow>

            {/* بيانات العميل */}
            <CardShell>
              <div className="card-body grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs font-bold text-[color:var(--c-slate-500)]">العميل</p>
                  <p className="font-bold">{debt.customer}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-[color:var(--c-slate-500)]">الهاتف</p>
                  <p className="font-bold flex items-center gap-1"><Phone size={14} /> {formatDigits(debt.phone)}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-[color:var(--c-slate-500)]">البريد الإلكتروني</p>
                  <p className="font-bold flex items-center gap-1"><Mail size={14} /> {debt.email || '-'}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-[color:var(--c-slate-500)]">حالة التحصيل</p>
                  {getStatusBadge(debt.status)}
                </div>
              </div>
            </CardShell>

            {/* المديونية وإجراءات التحصيل */}
            <FinancialTable
              columns={debtColumns}
              data={[debt]}
              keyExtractor={(item) => item.id}
              emptyMessage="لا توجد مديونية"
              emptyIcon={<CreditCard />}
            />

            {/* فواتير العميل */}
            <CardShell>
              <div className="card-header flex items-center justify-between">
                <h3 className="font-semibold flex items-center gap-2">
                  <FileText size={20} /> فواتير العميل ({debt.invoices.length})
                </h3>
              </div>
              <div className="card-body p-0">
                <FinancialTable
                  data={debt.invoices}
                  keyExtractor={(inv) => inv.id}
                  emptyMessage="لا توجد فواتير"
                  emptyIcon={<FileText />}
                  columns={[
                    { key: 'number', header: 'رقم الفاتورة', render: (inv: InvoiceDetail) => <span className="font-mono font-bold" dir="ltr">{inv.number}</span> },
                    { key: 'date', header: 'التاريخ', render: (inv: InvoiceDetail) => <span className="font-semibold">{formatDate(inv.date)}</span> },
                    { key: 'dueDate', header: 'تاريخ الاستحقاق', render: (inv: InvoiceDetail) => <span className={`font-semibold ${inv.status === 'overdue' ? 'text-[color:var(--c-red-600)]' : ''}`}>{formatDate(inv.dueDate)}</span> },
                    { key: 'total', header: 'الإجمالي', render: (inv: InvoiceDetail) => <RMMoney value={inv.total} className="font-bold" /> },
                    { key: 'paid', header: 'المسدد', render: (inv: InvoiceDetail) => <RMMoney value={inv.paid} className="font-bold text-[color:var(--c-green-600)]" /> },
                    { key: 'remaining', header: 'المتبقي', render: (inv: InvoiceDetail) => <RMMoney value={inv.remaining} className="font-bold text-[color:var(--c-orange-600)]" /> },
                    { key: 'status', header: 'الحالة', render: (inv: InvoiceDetail) => getInvoiceStatusBadge(inv.status) },
                    { key: 'actions', header: 'الإجراءات', render: (inv: InvoiceDetail) => (
                      <span>
                        {inv.remaining > 0 && (
                          <Button variant="primary" bare onClick={() => { void handleRecordPayment(debt, inv.remaining); }} className="inline-flex items-center gap-1 px-3 py-1.5 dsr-chip text-xs font-bold text-[color:var(--sys-surface)] transition-all">
                            <DollarSign size={12} /> تحصيل كامل
                          </Button>
                        )}
                        {inv.remaining > 0 && (
                          <Button variant="outline" bare onClick={() => {
                            const amount = prompt(`مبلغ التحصيل الجزئي (المتبقي: ${formatCurrency(inv.remaining)}):`);
                            if (amount && !isNaN(Number(amount)) && Number(amount) > 0 && Number(amount) <= inv.remaining) {
                              void handleRecordPayment(debt, Number(amount));
                            }
                          }} className="inline-flex items-center gap-1 px-3 py-1.5 dsr-chip text-xs font-bold">
                            <DollarSign size={12} /> جزئي
                          </Button>
                        )}
                      </span>
                    ) },
                  ]}
                />
              </div>
            </CardShell>

            <div className="flex gap-3">
              <Button variant="outline" bare onClick={() => handleOpenDetail(debt)} className="flex-1 inline-flex items-center justify-center gap-2">
                <Eye size={18} /> تفاصيل وتحصيل
              </Button>
              <Button variant="primary" bare onClick={() => { void handleRecordPayment(debt, debt.remainingDebt); }} className="flex-1 inline-flex items-center justify-center gap-2">
                <DollarSign size={18} /> تسجيل تحصيل كامل
              </Button>
            </div>
          </>
        )}
      </div>

      {/* مودال التفاصيل والتحصيل */}
      <Modal
        isOpen={showDetailModal}
        onClose={() => { setShowDetailModal(false); setSelectedCustomer(null); }}
        title={selectedCustomer ? `تحصيل: ${selectedCustomer.customer}` : 'تفاصيل التحصيل'}
        subtitle="تفاصيل التحصيل والسداد"
        icon={DollarSign}
        size="xl"
        className="form-tinted"
      >
        {selectedCustomer && (
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center p-3 dsr-chip bg-[color:var(--c-slate-50)]">
                <p className="text-xs font-bold text-[color:var(--c-slate-500)]">إجمالي المديونية</p>
                <p className="font-extrabold text-xl text-[color:var(--c-red-600)]"><MoneyAmount plain value={selectedCustomer.totalDebt} /></p>
              </div>
              <div className="text-center p-3 dsr-chip bg-[color:var(--c-slate-50)]">
                <p className="text-xs font-bold text-[color:var(--c-slate-500)]">المسدد</p>
                <p className="font-extrabold text-xl text-[color:var(--c-green-600)]"><MoneyAmount plain value={selectedCustomer.paidAmount} /></p>
              </div>
              <div className="text-center p-3 dsr-chip bg-[color:var(--c-slate-50)]">
                <p className="text-xs font-bold text-[color:var(--c-slate-500)]">المتبقي</p>
                <p className="font-extrabold text-xl text-[color:var(--c-orange-600)]"><MoneyAmount plain value={selectedCustomer.remainingDebt} /></p>
              </div>
            </div>
            <CardShell>
              <div className="card-header">
                <h3 className="font-semibold flex items-center gap-2"><FileText size={18} /> فواتير العميل</h3>
              </div>
              <div className="card-body p-0">
                <FinancialTable
                  data={selectedCustomer.invoices}
                  keyExtractor={(inv) => inv.id}
                  emptyMessage="لا توجد فواتير"
                  columns={[
                    { key: 'number', header: 'رقم الفاتورة', render: (inv: InvoiceDetail) => <span className="font-mono font-bold" dir="ltr">{inv.number}</span> },
                    { key: 'date', header: 'التاريخ', render: (inv: InvoiceDetail) => <span className="font-semibold">{formatDate(inv.date)}</span> },
                    { key: 'remaining', header: 'المتبقي', render: (inv: InvoiceDetail) => <RMMoney value={inv.remaining} className="font-bold text-[color:var(--c-orange-600)]" /> },
                    { key: 'status', header: 'الحالة', render: (inv: InvoiceDetail) => getInvoiceStatusBadge(inv.status) },
                    { key: 'actions', header: 'الإجراءات', render: (inv: InvoiceDetail) => (
                      <span>
                        {inv.remaining > 0 && (
                          <Button variant="primary" bare onClick={() => { void handleRecordPayment(selectedCustomer, inv.remaining); }} className="inline-flex items-center gap-1 px-3 py-1.5 dsr-chip text-xs font-bold">
                            <DollarSign size={12} /> تحصيل كامل
                          </Button>
                        )}
                        {inv.remaining > 0 && (
                          <Button variant="outline" bare onClick={() => {
                            const amount = prompt(`مبلغ التحصيل الجزئي (المتبقي: ${formatCurrency(inv.remaining)}):`);
                            if (amount && !isNaN(Number(amount)) && Number(amount) > 0 && Number(amount) <= inv.remaining) {
                              void handleRecordPayment(selectedCustomer, Number(amount));
                            }
                          }} className="inline-flex items-center gap-1 px-3 py-1.5 dsr-chip text-xs font-bold">
                            <DollarSign size={12} /> جزئي
                          </Button>
                        )}
                      </span>
                    ) },
                  ]}
                />
              </div>
            </CardShell>
            <div className="flex gap-3">
              <Button variant="primary" bare onClick={() => { void handleRecordPayment(selectedCustomer, selectedCustomer.remainingDebt); }} className="flex-1 inline-flex items-center justify-center gap-2">
                <DollarSign size={18} /> تحصيل المبلغ المتبقي كاملاً (<MoneyAmount plain value={selectedCustomer.remainingDebt} />)
              </Button>
              <Button variant="outline" bare onClick={() => { setShowDetailModal(false); setSelectedCustomer(null); }} className="inline-flex items-center justify-center gap-2">
                <X size={18} /> إغلاق
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}