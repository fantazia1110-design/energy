'use client';
import StatRow from '@/design/primitives/StatRow';

import React, { useState } from 'react';
import {
  Search,
  CreditCard,
  BarChart3,
  Plus,
  Filter,
  CheckSquare,
  Square,
  X,
  Phone,
  Mail,
  Calendar,
  DollarSign,
  ArrowRight,
  Download,
  Eye,
  Edit,
  AlertTriangle,
  CheckCircle,
  FileText,
} from 'lucide-react';
import { formatCurrency, formatNumber, formatDate, formatDigits } from '@/lib/utils';
import { FinancialTable } from '@/components/templates/TablePresets';
import { RMStatusPill } from '@/design/primitives/Badge';
import { RMMoney } from '@/design/primitives/Text';
import Select from '@/design/primitives/field/Select';
import { Checkbox } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import Modal from '@/design/primitives/overlay/Modal';
import { StatCard as StatCard } from '@/design/primitives/Card';
import SectionHeaderBar from '@/components/shell/SectionHeaderBar';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import { useToast } from '@/design/primitives/feedback/Toast';
import { useSectionList } from '@/lib/use-section-list';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { DBC_COLORS } from '@/design/dbc-palette';
import Link from 'next/link';
import Stable from '@/design/primitives/StableSpan';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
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

const paymentMethodLabels: Record<string, string> = {
  cash: 'نقدي',
  bank_transfer: 'تحويل بنكي',
  vodafone_cash: 'فودافون كاش',
  instapay: 'إنستا باي',
  other: 'أخرى',
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'normal':
      return <RMStatusPill bg={DBC_COLORS.green600} border={DBC_COLORS.green700}>سداد منتظم</RMStatusPill>;
    case 'warning':
      return <RMStatusPill bg={DBC_COLORS.amber500} border={DBC_COLORS.amber600}>متأخر</RMStatusPill>;
    case 'critical':
      return <RMStatusPill bg={DBC_COLORS.red600} border={DBC_COLORS.red700}>حرج</RMStatusPill>;
    default:
      return null;
  }
};

const getInvoiceStatusBadge = (status: string) => {
  switch (status) {
    case 'paid':
      return <RMStatusPill bg={DBC_COLORS.green600} border={DBC_COLORS.green700}>مسدد</RMStatusPill>;
    case 'partial':
      return <RMStatusPill bg={DBC_COLORS.amber500} border={DBC_COLORS.amber600}>جزئي</RMStatusPill>;
    case 'unpaid':
      return <RMStatusPill bg={DBC_COLORS.slate500} border={DBC_COLORS.slate600}>غير مسدد</RMStatusPill>;
    case 'overdue':
      return <RMStatusPill bg={DBC_COLORS.red600} border={DBC_COLORS.red700}>متأخر</RMStatusPill>;
    default:
      return null;
  }
};

export default function DebtsCollectView({ sectionId }: { sectionId?: SectionId }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const { data: fetchedDebts, refresh } = useSectionList<CustomerDebt>('/api/debts', sectionId);
  const debts = fetchedDebts;
  const toast = useToast();
  const paymentKey = useIdempotencyKey();
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('debt-desc');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerDebt | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkActionModal, setBulkActionModal] = useState<{ type: 'collect' | 'call' | 'message' } | null>(null);
  const [bulkSaving, setBulkSaving] = useState(false);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const selectAllVisible = () => {
    setSelectedIds((prev) =>
      prev.length === filteredDebts.length
        ? []
        : filteredDebts.map((d) => d.id)
    );
  };

  const visibleDebts = debts;

  const totalDebt = visibleDebts.reduce((sum, d) => sum + d.totalDebt, 0);
  const totalRemaining = visibleDebts.reduce((sum, d) => sum + d.remainingDebt, 0);
  const totalPaid = visibleDebts.reduce((sum, d) => sum + d.paidAmount, 0);
  const criticalCount = visibleDebts.filter((d) => d.status === 'critical').length;
  const warningCount = visibleDebts.filter((d) => d.status === 'warning').length;
  const normalCount = visibleDebts.filter((d) => d.status === 'normal').length;

  const filteredDebts = visibleDebts
    .filter((debt) => {
      if (statusFilter && debt.status !== statusFilter) return false;
      if (!searchQuery) return true;
      return (
        debt.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        debt.phone.includes(searchQuery) ||
        debt.id.includes(searchQuery)
      );
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'debt-asc': return a.totalDebt - b.totalDebt;
        case 'name-asc': return a.customer.localeCompare(b.customer, 'ar');
        case 'name-desc': return b.customer.localeCompare(a.customer, 'ar');
        case 'status': return a.status.localeCompare(b.status);
        case 'debt-desc':
        default: return b.totalDebt - a.totalDebt;
      }
    });

  const handleOpenDetail = (debt: CustomerDebt) => {
    setSelectedCustomer(debt);
    setShowDetailModal(true);
  };

  const handleRecordPayment = async (debt: CustomerDebt, amount: number): Promise<boolean> => {
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.warning('قيمة غير صحيحة', 'أدخل مبلغ تحصيل أكبر من صفر');
      return false;
    }
    try {
      const res = await fetch(`/api/customers/${debt.id}/payments`, {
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
        toast.success('تم التسجيل', `تم تسجيل تحصيل ${formatCurrency(amount)} للعميل ${debt.customer}`);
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

  const selectedDebts = visibleDebts.filter((debt) => selectedIds.includes(debt.id));

  const handleBulkCollect = async () => {
    const targets = selectedDebts.filter((debt) => debt.remainingDebt > 0);
    let succeeded = 0;
    let failed = 0;
    setBulkSaving(true);
    try {
      for (const debt of targets) {
        const ok = await handleRecordPayment(debt, debt.remainingDebt);
        if (ok) succeeded += 1;
        else failed += 1;
        // كل عميل عملية منطقية مستقلة: المفترض التالي يبدأ بمفتاح جديد
        paymentKey.resetKey();
      }
    } finally {
      setBulkSaving(false);
      setBulkActionModal(null);
    }
    if (succeeded > 0 && failed === 0) {
      toast.success('تم التحصيل الجماعي', `تم تحصيل ${succeeded} عميل بنجاح`);
    } else {
      toast.warning('انتهى التحصيل الجماعي', `نجح ${succeeded} عميل، وفشل ${failed} عميل`);
    }
  };

  const debtColumns = [
    ...(selectionMode
      ? [
          {
            key: 'select',
            header: (
              <Checkbox
                bare
                checked={selectedIds.length > 0 && selectedIds.length === filteredDebts.length}
                onChange={selectAllVisible}
                title="تحديد الكل"
              />
            ),
            render: (item: CustomerDebt) => (
              <Checkbox
                bare
                checked={selectedIds.includes(item.id)}
                onChange={() => { if (selectionMode) toggleSelect(item.id); }}
                onClick={(e) => e.stopPropagation()}
                title="تحديد"
              />
            ),
            className: 'w-12 text-center',
          },
        ]
      : []),
    {
      key: 'customer',
      header: 'العميل',
      render: (item: CustomerDebt) => (
        <div>
          <p className="font-bold">{item.customer}</p>
          <p className="text-sm text-[var(--text-muted)] flex items-center gap-1">
            <Phone size={12} />
            {formatDigits(item.phone)}
            {item.email && <span className="mx-1">•</span>}
            {item.email && <Mail size={12} className="text-[var(--text-muted)]" />}
          </p>
        </div>
      ),
    },
    {
      key: 'totalDebt',
      header: 'إجمالي المديونية',
      render: (item: CustomerDebt) => (
        <RMMoney value={item.totalDebt} className="font-extrabold text-[var(--error)]" />
      ),
    },
    {
      key: 'remainingDebt',
      header: 'المتبقي للتحصيل',
      render: (item: CustomerDebt) => (
        <RMMoney value={item.remainingDebt} className="font-extrabold text-[var(--warning)]" />
      ),
    },
    {
      key: 'paidAmount',
      header: 'المسدد',
      render: (item: CustomerDebt) => (
        <RMMoney value={item.paidAmount} className="font-bold text-[var(--success)]" />
      ),
    },
    {
      key: 'invoicesCount',
      header: 'الفواتير',
      render: (item: CustomerDebt) => (
        <RMStatusPill bg={DBC_COLORS.sky600} border={DBC_COLORS.sky700}>
          <Stable>{formatNumber(item.invoicesCount, 0)}</Stable> فاتورة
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
          <Button
            bare
            onClick={() => handleOpenDetail(item)}
            className="p-2 dsr-chip bg-[var(--info-bg)] text-[var(--info)] hover:bg-[var(--info-bg)] transition-colors"
            title="تفاصيل وتحصيل"
          >
            <Eye size={16} />
          </Button>
          <Button
            bare
            onClick={(e) => { e.stopPropagation(); void handleRecordPayment(item, item.remainingDebt); }}
            className="p-2 dsr-chip bg-[var(--success-bg)] text-[var(--success)] hover:bg-[var(--success-bg)] transition-colors"
            title="تسجيل تحصيل كامل"
          >
            <DollarSign size={16} />
          </Button>
          <Button
            bare
            onClick={(e) => { e.stopPropagation(); setSelectedIds([item.id]); setBulkActionModal({ type: 'call' }); }}
            className="p-2 dsr-chip bg-[var(--success-bg)] text-[var(--success)] hover:bg-[var(--success-bg)] transition-colors"
            title="اتصال بالعميل"
          >
            <Phone size={16} />
          </Button>
          <Button
            bare
            onClick={(e) => { e.stopPropagation(); setSelectedIds([item.id]); setBulkActionModal({ type: 'message' }); }}
            className="p-2 dsr-chip bg-[var(--info-bg)] text-[var(--info)] hover:bg-[var(--info-bg)] transition-colors"
            title="مراسلة العميل"
          >
            <Mail size={16} />
          </Button>
          <Link
            href={`${base}/debts/${item.id}/collect`}
            className="p-2 dsr-chip bg-[var(--surface-hover)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] transition-colors"
          >
            <ArrowRight size={16} />
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div data-section="debts" style={moduleCssVars('debts')}>
      {/* الهيدر الموحّد */}
      <SectionHeaderBar
        title="تحصيل المديونيات"
        subtitle="متابعة وتحصيل مديونيات العملاء"
        icon={CreditCard}
        color={DBC_COLORS.rose600}
        colorLight={DBC_COLORS.pink100}
        search={{ value: searchQuery, onChange: setSearchQuery }}
        searchPlaceholder="ابحث بالعميل، الهاتف، المبلغ..."
        filtersOpen={showFilters}
        onToggleFilters={() => setShowFilters(!showFilters)}
        selectAction={
          <HeaderActionButton
            label={selectionMode ? 'إلغاء التحديد' : 'تحديد'}
            icon={<CheckSquare size={16} />}
            color={DBC_COLORS.rose600}
            colorLight={DBC_COLORS.pink100}
            index={1}
            active={selectionMode}
            onClick={() => { setSelectionMode(!selectionMode); setSelectedIds([]); }}
          />
        }
        hideImportExport
        statsActive={showStats}
        onToggleStats={() => setShowStats(!showStats)}
        extraActions={
          <>
            {selectedIds.length > 0 && selectionMode && (
              <HeaderActionButton
                label={`إجراءات (${selectedIds.length})`}
                icon={<Download size={16} />}
                color={DBC_COLORS.rose600}
                colorLight={DBC_COLORS.pink100}
                index={3}
                onClick={() => setBulkActionModal({ type: 'collect' })}
              />
            )}
          </>
        }
      />

      {/* الإحصائيات */}
      {showStats && (
        <StatRow>
          <StatCard label="إجمالي المديونيات" value=<MoneyAmount plain value={totalDebt} /> icon={<CreditCard size={20} />} color={DBC_COLORS.red600} colorLight={DBC_COLORS.red400} />
          <StatCard label="المتبقي للتحصيل" value=<MoneyAmount plain value={totalRemaining} /> icon={<DollarSign size={20} />} color={DBC_COLORS.amber500} colorLight={DBC_COLORS.amber400} />
          <StatCard label="المسدد" value=<MoneyAmount plain value={totalPaid} /> icon={<CheckCircle size={20} />} color={DBC_COLORS.green600} colorLight={DBC_COLORS.green400} />
          <StatCard label="معدل التحصيل" value={totalDebt > 0 ? `${Math.round((totalPaid / totalDebt) * 100)}%` : '0%'} icon={<BarChart3 size={20} />} color={DBC_COLORS.violet600} colorLight={DBC_COLORS.violet400} />
        </StatRow>
      )}

      {/* بطاقات الحالة */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="p-3 dsr-control bg-[var(--error-bg)] border border-[var(--error)] flex items-center gap-3">
          <div className="w-10 h-10 dsr-chip bg-[var(--error-bg)] flex items-center justify-center">
            <AlertTriangle size={20} className="text-[var(--error)]" />
          </div>
          <div>
            <p className="text-xs font-bold text-[var(--error)]">حالة حرجة</p>
            <p className="font-extrabold text-[var(--error)]">{criticalCount} عميل</p>
          </div>
        </div>
        <div className="p-3 dsr-control bg-[var(--warning-bg)] border border-[var(--warning)] flex items-center gap-3">
          <div className="w-10 h-10 dsr-chip bg-[var(--warning-bg)] flex items-center justify-center">
            <AlertTriangle size={20} className="text-[var(--warning)]" />
          </div>
          <div>
            <p className="text-xs font-bold text-[var(--warning)]">متأخر</p>
            <p className="font-extrabold text-[var(--warning)]">{warningCount} عميل</p>
          </div>
        </div>
        <div className="p-3 dsr-control bg-[var(--success-bg)] border border-[var(--success)] flex items-center gap-3">
          <div className="w-10 h-10 dsr-chip bg-[var(--success-bg)] flex items-center justify-center">
            <CheckCircle size={20} className="text-[var(--success)]" />
          </div>
          <div>
            <p className="text-xs font-bold text-[var(--success)]">منتظم</p>
            <p className="font-extrabold text-[var(--success)]">{normalCount} عميل</p>
          </div>
        </div>
      </div>

      {/* الفلاتر */}
      {showFilters && (
        <CardShell className="mb-6">
          <div className="card-body">
            <div className="flex flex-wrap items-center gap-4">
              <Select
                label="حالة التحصيل"
                placeholder="الكل"
                className="flex-1 min-w-[var(--p-px-160)]"
                value={statusFilter}
                onChange={(v) => setStatusFilter(v || '')}
                options={[
                  { value: '', label: 'الكل' },
                  { value: 'normal', label: 'سداد منتظم' },
                  { value: 'warning', label: 'متأخر' },
                  { value: 'critical', label: 'حرج' },
                ]}
              />
              <Select
                label="ترتيب حسب"
                placeholder="الأكبر مديونية"
                className="flex-1 min-w-[var(--p-px-170)]"
                value={sortBy}
                onChange={(v) => setSortBy(v || 'debt-desc')}
                options={[
                  { value: 'debt-desc', label: 'الأكبر مديونية' },
                  { value: 'debt-asc', label: 'الأصغر مديونية' },
                  { value: 'name-asc', label: 'الاسم (أ-ي)' },
                  { value: 'name-desc', label: 'الاسم (ي-أ)' },
                  { value: 'status', label: 'الحالة' },
                ]}
              />
            </div>
          </div>
        </CardShell>
      )}

      {/* جدول التحصيل */}
      <FinancialTable
        columns={debtColumns}
        data={filteredDebts}
        keyExtractor={(item) => item.id}
        emptyMessage="لا توجد مديونيات مطابقة للبحث"
        emptyIcon={<DollarSign />}
      />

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
            {/* معلومات العميل */}
            <div className="grid grid-cols-4 gap-3 p-4 dsr-control dbv-auto-11" >
              <div className="text-center p-3 dsr-chip bg-[color:var(--sys-surface)]">
                <p className="text-xs font-bold text-[var(--text-muted)]">إجمالي المديونية</p>
                <p className="font-extrabold text-2xl text-[var(--error)]"><Stable><MoneyAmount plain value={selectedCustomer.totalDebt} /></Stable></p>
              </div>
              <div className="text-center p-3 dsr-chip bg-[color:var(--sys-surface)]">
                <p className="text-xs font-bold text-[var(--text-muted)]">المسدد</p>
                <p className="font-extrabold text-2xl text-[var(--success)]"><Stable><MoneyAmount plain value={selectedCustomer.paidAmount} /></Stable></p>
              </div>
              <div className="text-center p-3 dsr-chip bg-[color:var(--sys-surface)]">
                <p className="text-xs font-bold text-[var(--text-muted)]">المتبقي</p>
                <p className="font-extrabold text-2xl text-[var(--warning)]"><Stable><MoneyAmount plain value={selectedCustomer.remainingDebt} /></Stable></p>
              </div>
              <div className="text-center p-3 dsr-chip bg-[color:var(--sys-surface)]">
                <p className="text-xs font-bold text-[var(--text-muted)]">نسبة التحصيل</p>
                <p className="font-extrabold text-2xl dbv-auto-12"  style={{ ['--dbv-dyn-1' as string]: selectedCustomer.totalDebt > 0 ? 'var(--dcv-green-600)' : 'var(--dcv-red-600)' }}>
                  {selectedCustomer.totalDebt > 0 ? Math.round((selectedCustomer.paidAmount / selectedCustomer.totalDebt) * 100) : 0}%
                </p>
              </div>
            </div>

            {/* معلومات العميل */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-3 dsr-chip bg-[var(--surface-hover)]">
                <p className="text-xs font-bold text-[var(--text-muted)]">العميل</p>
                <p className="font-bold">{selectedCustomer.customer}</p>
              </div>
              <div className="p-3 dsr-chip bg-[var(--surface-hover)]">
                <p className="text-xs font-bold text-[var(--text-muted)]">الهاتف</p>
                <p className="font-bold flex items-center gap-1"><Phone size={14} /> {formatDigits(selectedCustomer.phone)}</p>
              </div>
              <div className="p-3 dsr-chip bg-[var(--surface-hover)]">
                <p className="text-xs font-bold text-[var(--text-muted)]">البريد الإلكتروني</p>
                <p className="font-bold flex items-center gap-1"><Mail size={14} /> {selectedCustomer.email || '-'}</p>
              </div>
              <div className="p-3 dsr-chip bg-[var(--surface-hover)]">
                <p className="text-xs font-bold text-[var(--text-muted)]">الحد الائتماني</p>
                <p className="font-bold"><RMMoney value={selectedCustomer.creditLimit} /></p>
              </div>
            </div>

            {/* فواتير العميل */}
            <CardShell>
              <div className="card-header flex items-center justify-between">
                <h3 className="font-semibold flex items-center gap-2 dbv-auto-13" >
                  <FileText size={20} /> فواتير العميل ({selectedCustomer.invoices.length})
                </h3>
              </div>
              <div className="card-body p-0">
                <FinancialTable
                  data={selectedCustomer.invoices}
                  keyExtractor={(inv) => inv.id}
                  emptyMessage="لا توجد فواتير"
                  columns={[
                    { key: 'number', header: 'رقم الفاتورة', render: (inv) => <span className="font-mono font-bold text-center dbv-auto-13" >{inv.number}</span> },
                    { key: 'date', header: 'التاريخ', render: (inv) => <span className="font-semibold">{formatDate(inv.date)}</span> },
                    { key: 'dueDate', header: 'تاريخ الاستحقاق', render: (inv) => (
                      <span className="font-semibold dbv-auto-14"  style={{ ['--dbv-dyn-2' as string]: inv.status === 'overdue' ? 'var(--dcv-red-600)' : 'var(--dcv-slate-500)' }}>
                        {formatDate(inv.dueDate)}
                        {inv.status === 'overdue' && <span className="ml-1 text-[var(--error)]">(متأخر)</span>}
                      </span>
                    ) },
                    { key: 'total', header: 'الإجمالي', render: (inv) => <span className="font-bold dbv-auto-13" ><Stable><MoneyAmount plain value={inv.total} /></Stable></span> },
                    { key: 'paid', header: 'المسدد', render: (inv) => <span className="font-bold text-[var(--success)]"><Stable><MoneyAmount plain value={inv.paid} /></Stable></span> },
                    { key: 'remaining', header: 'المتبقي', render: (inv) => <span className="font-bold text-[var(--warning)]"><Stable><MoneyAmount plain value={inv.remaining} /></Stable></span> },
                    { key: 'status', header: 'الحالة', render: (inv) => getInvoiceStatusBadge(inv.status) },
                    { key: 'actions', header: 'الإجراءات', render: (inv) => (
                      <span>
                        {inv.remaining > 0 && (
                          <Button
                            bare
                            onClick={() => { void handleRecordPayment(selectedCustomer!, inv.remaining); }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 dsr-chip text-xs font-bold text-[color:var(--sys-surface)] transition-all dbv-auto-15"
                            
                          >
                            <DollarSign size={12} /> تحصيل كامل
                          </Button>
                        )}
                        {inv.remaining > 0 && (
                          <Button
                            bare
                            onClick={() => {
                              const amount = prompt(`مبلغ التحصيل الجزئي (المتبقي: ${formatCurrency(inv.remaining)}):`);
                              if (amount && !isNaN(Number(amount)) && Number(amount) > 0 && Number(amount) <= inv.remaining) {
                                void handleRecordPayment(selectedCustomer!, Number(amount));
                              }
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 dsr-chip text-xs font-bold text-[color:var(--sys-surface)] transition-all dbv-auto-16"
                            
                          >
                            <DollarSign size={12} /> جزئي
                          </Button>
                        )}
                      </span>
                    ) },
                  ]}
                />
              </div>
            </CardShell>

            {/* إجراءات سريعة */}
            <div className="flex gap-3">
              <Button
                bare
                onClick={() => { void handleRecordPayment(selectedCustomer, selectedCustomer.remainingDebt); }}
                className="flex-1 py-3 dsr-control font-extrabold text-lg flex items-center justify-center gap-2 dbv-auto-17"
                
              >
                <DollarSign size={20} /> تحصيل المبلغ المتبقي كاملاً (<MoneyAmount plain value={selectedCustomer.remainingDebt} />)
              </Button>
              <Button
                bare
                onClick={() => { setShowDetailModal(false); setSelectedCustomer(null); }}
                className="px-6 py-3 dsr-control font-extrabold border-2 dbv-auto-18"
                
              >
                <X size={18} /> إغلاق
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* مودال الإجراءات الجماعية: اتصال / رسالة / تحصيل */}
      <Modal
        isOpen={bulkActionModal !== null}
        onClose={() => setBulkActionModal(null)}
        title={
          bulkActionModal?.type === 'call'
            ? 'اتصال بالعملاء'
            : bulkActionModal?.type === 'message'
              ? 'إرسال رسائل للعملاء'
              : 'تحصيل جماعي'
        }
        subtitle={`عدد العملاء المحددين: ${selectedDebts.length}`}
        icon={bulkActionModal?.type === 'call' ? Phone : bulkActionModal?.type === 'message' ? Mail : DollarSign}
        size="lg"
        className="form-tinted"
      >
        <div className="space-y-4">
          {selectedDebts.length === 0 ? (
            <p className="text-center text-[var(--text-muted)]">لم يتم تحديد عملاء</p>
          ) : bulkActionModal?.type === 'collect' ? (
            <>
              <p className="text-[var(--text-secondary)]">
                سيتم تسجيل تحصيل كامل للمبالغ المتبقية للعملاء المحددين بالتسلسل.
              </p>
              <div className="space-y-2">
                {selectedDebts.map((debt) => (
                  <div key={debt.id} className="flex items-center justify-between p-3 dsr-chip bg-[var(--surface-hover)]">
                    <span className="font-bold">{debt.customer}</span>
                    <span className="font-extrabold text-[var(--warning)]"><MoneyAmount plain value={debt.remainingDebt} /></span>
                  </div>
                ))}
              </div>
              <div className="flex gap-3">
                <Button variant="primary"
                  bare
                  disabled={bulkSaving}
                  onClick={() => { void handleBulkCollect(); }}
                  className="flex-1"
                >
                  {bulkSaving ? 'جاري التحصيل...' : 'تأكيد التحصيل'}
                </Button>
                <Button variant="outline" bare onClick={() => setBulkActionModal(null)} >إلغاء</Button>
              </div>
              <div className="flex gap-3 justify-center">
                <Button variant="outline" bare onClick={() => setBulkActionModal({ type: 'call' })} className="inline-flex items-center gap-1">
                  <Phone size={14} /> اتصال
                </Button>
                <Button variant="outline" bare onClick={() => setBulkActionModal({ type: 'message' })} className="inline-flex items-center gap-1">
                  <Mail size={14} /> رسالة
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-[var(--text-secondary)]">
                {bulkActionModal?.type === 'call'
                  ? 'اضغط على رقم العميل للاتصال به مباشرة.'
                  : 'اضغط على رقم العميل لإرسال رسالة نصية.'}
              </p>
              <div className="space-y-2">
                {selectedDebts.map((debt) => (
                  <a
                    key={debt.id}
                    href={bulkActionModal?.type === 'call' ? `tel:${debt.phone}` : `sms:${debt.phone}`}
                    className="btn btn-outline flex items-center justify-between w-full"
                  >
                    <span className="font-bold">{debt.customer}</span>
                    <span className="flex items-center gap-2" dir="ltr">
                      {formatDigits(debt.phone)}
                      {bulkActionModal?.type === 'call' ? <Phone size={16} /> : <Mail size={16} />}
                    </span>
                  </a>
                ))}
              </div>
              {bulkActionModal?.type === 'call' ? (
                <Button variant="outline" bare onClick={() => setBulkActionModal({ type: 'message' })} className="inline-flex items-center gap-1">
                  <Mail size={14} /> رسالة بدلاً من الاتصال
                </Button>
              ) : (
                <Button variant="outline" bare onClick={() => setBulkActionModal({ type: 'call' })} className="inline-flex items-center gap-1">
                  <Phone size={14} /> اتصال بدلاً من الرسالة
                </Button>
              )}
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}