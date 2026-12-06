'use client';
import { ButtonLink } from '@/design/primitives/Button';
import { BlockRenderer } from '@/design/blocks';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';

import React, { useRef, useState } from 'react';
import {
  Search,
  CreditCard,
  BarChart3,
  FileText,
  Users,
  AlertTriangle,
  TrendingDown,
  Plus,
  Phone,
  Filter,
  X,
} from 'lucide-react';
import { formatNumber, formatDigits, formatCurrency, formatDate } from '@/lib/utils';
import { StatCard as StatCard } from '@/design/primitives/Card';
import ListPageTemplate from '@/components/templates/ListPageTemplate';
import { CurrencyBadge as CurrencyBadge } from '@/design/primitives/Badge';
import { RMStatusPill } from '@/design/primitives/Badge';
import { RMMoney } from '@/design/primitives/Text';
import Select from '@/design/primitives/field/Select';
import { Checkbox, FileInput } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { TR } from '@/design/primitives/Table';
import Modal from '@/design/primitives/overlay/Modal';
import { useToast } from '@/design/primitives/feedback/Toast';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import Stable from '@/design/primitives/StableSpan';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { useSectionList } from '@/lib/use-section-list';
import { DBV_COLORS } from '@/design/dbv-palette';

interface CustomerDebt {
  id: string;
  customer: string;
  phone: string;
  totalDebt: number;
  // Phase 1d: المتبقي الفعلي (من API) — يُعرض بدل الإجمالي الإجمالي.
  remainingDebt: number;
  oldestInvoice: string;
  invoicesCount: number;
  lastPayment?: string;
  creditLimit: number;
  status: 'normal' | 'warning' | 'critical';
}

// المديونيات تُحسب من حسابات العملاء في قاعدة البيانات — القائمة فارغة افتراضياً
const sampleDebts: CustomerDebt[] = [];

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'normal':
      return <RMStatusPill bg={DBV_COLORS.green600} border={DBV_COLORS.green700}>طبيعي</RMStatusPill>;
    case 'warning':
      return <RMStatusPill bg={DBV_COLORS.amber500} border={DBV_COLORS.amber600}>متأخر</RMStatusPill>;
    case 'critical':
      return <RMStatusPill bg={DBV_COLORS.red600} border={DBV_COLORS.red700}>حرج</RMStatusPill>;
    default:
      return null;
  }
};

const getCountBadge = (children: React.ReactNode) => (
  <RMStatusPill bg={DBV_COLORS.sky600} border={DBV_COLORS.sky700}>
    {children}
  </RMStatusPill>
);

/** صفحة المديونيات - تعمل داخل نطاق أي قسم */
export default function DebtsView({ sectionId }: { sectionId?: SectionId }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const [addedDebts, setAddedDebts] = useState<CustomerDebt[]>([]);
  const { data: apiDebts } = useSectionList<CustomerDebt>('/api/debts', sectionId, sampleDebts);
  const debts = [...addedDebts, ...apiDebts];
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('debt-desc');

  // التحديد المتعدد والحذف الجماعي
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteModal, setBulkDeleteModal] = useState(false);
  const toast = useToast();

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
  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    const ids = [...selectedIds];
    setBulkDeleteModal(false);
    setDeletedIds((prev) => { const next = new Set(prev); ids.forEach((id) => next.add(id)); return next; });
    setSelectedIds([]);
    setSelectionMode(false);
    toast.success('تم الحذف', `تم حذف ${ids.length} مديونية بنجاح.`);
  };

  // استيراد / تصدير المديونيات (JSON)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleExport = () => {
    const data = filteredDebts;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'debts.json';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('المديونيات', `تم تصدير ${data.length} مديونية إلى ملف JSON`);
  };
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        const items: Partial<CustomerDebt>[] = Array.isArray(data) ? data : [data];
        const existing = new Set(debts.map((d) => d.id));
        const statuses: CustomerDebt['status'][] = ['normal', 'warning', 'critical'];
        const incoming: CustomerDebt[] = items
          .filter((d) => d && d.customer && !existing.has(String(d.id ?? '')))
          .map((d, idx) => ({
            id: d.id ? String(d.id) : `imp-${Date.now()}-${idx}`,
            customer: String(d.customer),
            phone: d.phone || '',
            totalDebt: Number(d.totalDebt) || 0,
            remainingDebt: Number(d.remainingDebt ?? d.totalDebt) || 0,
            oldestInvoice: d.oldestInvoice || new Date().toISOString(),
            invoicesCount: Number(d.invoicesCount) || 0,
            lastPayment: d.lastPayment,
            creditLimit: Number(d.creditLimit) || 0,
            status: (statuses.includes((d.status || 'normal') as CustomerDebt['status']) ? d.status : 'normal') as CustomerDebt['status'],
          }));
        if (incoming.length === 0) {
          toast.error('فشل الاستيراد', 'لا توجد مديونيات جديدة أو ملف غير صالح');
          return;
        }
        setAddedDebts((prev) => [...prev, ...incoming]);
        toast.success('المديونيات', `تم استيراد ${incoming.length} مديونية بنجاح`);
      } catch {
        toast.error('فشل الاستيراد', 'تأكد أنه ملف JSON صالح');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Phase 1d: إجمالي المتبقي (لا الإجمالي الإجمالي).
  const totalDebt = debts.reduce((sum, d) => sum + d.remainingDebt, 0);
  const criticalCount = debts.filter((d) => d.status === 'critical').length;
  const warningCount = debts.filter((d) => d.status === 'warning').length;
  const customersWithDebt = debts.length;

  const filteredDebts = debts.filter((debt) => {
    if (deletedIds.has(debt.id)) return false;
    if (statusFilter && debt.status !== statusFilter) return false;
    if (!searchQuery) return true;
    return debt.customer.toLowerCase().includes(searchQuery.toLowerCase());
  }).sort((a, b) => {
    const nameA = a.customer.toLowerCase();
    const nameB = b.customer.toLowerCase();
    switch (sortBy) {
      case 'debt-asc': return a.remainingDebt - b.remainingDebt;
      case 'name-asc': return nameA.localeCompare(nameB, 'ar');
      case 'name-desc': return nameB.localeCompare(nameA, 'ar');
      case 'status': return a.status.localeCompare(b.status) || nameA.localeCompare(nameB, 'ar');
      case 'debt-desc':
      default: return b.remainingDebt - a.remainingDebt;
    }
  });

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
      align: 'start',
      render: (item: CustomerDebt) => (
        <div>
          <p className="font-bold">{item.customer}</p>
          <p className="text-sm text-[var(--text-muted)] flex items-center gap-1">
            <Phone size={12} />
            <span className="num-text">{formatDigits(item.phone)}</span>
          </p>
        </div>
      ),
    },
    {
      key: 'totalDebt',
      header: 'إجمالي المتبقي',
      render: (item: CustomerDebt) => (
        <RMMoney value={item.remainingDebt} className="font-extrabold text-[color:var(--c-red-600)]" />
      ),
    },
    {
      key: 'invoicesCount',
      header: 'عدد الفواتير',
      render: (item: CustomerDebt) => getCountBadge(<><Stable className="num-text">{formatNumber(item.invoicesCount, 0)}</Stable> فاتورة</>),
    },
    {
      key: 'oldestInvoice',
      header: 'أقدم فاتورة',
      render: (item: CustomerDebt) => (
        <span className="font-semibold">{formatDate(item.oldestInvoice)}</span>
      ),
    },
    {
      key: 'lastPayment',
      header: 'آخر دفعة',
      render: (item: CustomerDebt) => (
        <span className="font-semibold">
          {item.lastPayment ? formatDate(item.lastPayment) : '-'}
        </span>
      ),
    },
    {
      key: 'creditLimit',
      header: 'الحد الائتماني',
      render: (item: CustomerDebt) => (
        <div>
          <p className="font-bold"><RMMoney value={item.creditLimit} /></p>
          <div className="progress-bar h-2 mt-1">
            <div
              className={`progress-fill ${
                (item.remainingDebt / item.creditLimit) > 0.9 ? '!bg-[color:var(--c-red-500)]' :
                (item.remainingDebt / item.creditLimit) > 0.7 ? '!bg-[color:var(--c-orange-500)]' : ''
              } dbv-auto-1`}
              
             style={{ ['--dbv-dyn-1' as string]: `${Math.min((item.remainingDebt / item.creditLimit) * 100, 100)}%` }} />
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'الحالة',
      render: (item: CustomerDebt) => getStatusBadge(item.status),
    },
    {
      key: 'actions',
      header: 'الإجراءات',
      className: 'rm-col-actions',
      render: (item: CustomerDebt) => (
        <div className="flex items-center justify-center gap-2">
          <ButtonLink variant="row"
            href={`${base}/customers/${item.id}/statement`}
            className="dbv-auto-2"
            data-tooltip="كشف الحساب"
            
           style={{ ['--btn-c' as string]: 'var(--dbv-cyan-600)' }}>
            <FileText size={17} />
            <span>كشف</span>
          </ButtonLink>
          <ButtonLink variant="row"
            href={`${base}/debts/${item.id}/collect`}
            className="dbv-auto-3"
            data-tooltip="تحصيل الدفعة"
            
           style={{ ['--btn-c' as string]: 'var(--dbv-green-600)' }}>
            <CreditCard size={17} />
            <span>تحصيل</span>
          </ButtonLink>
        </div>
      ),
    },
  ];

  // ألوان القسم - موحد مع نمط المواد الخام
  const sectionColor = DBV_COLORS.rose600;
  const sectionColorLight = DBV_COLORS.pink100;

  const statsContent = (
    <>
      {[
        { label: 'إجمالي المديونيات', value: <MoneyAmount plain value={totalDebt} />, icon: <TrendingDown size={20} />, color: DBV_COLORS.rose600, colorLight: DBV_COLORS.rose300 },
        { label: 'عملاء لديهم مديونية', value: formatNumber(customersWithDebt), icon: <Users size={20} />, color: DBV_COLORS.blue600, colorLight: DBV_COLORS.blue400 },
        { label: 'حالات متأخرة', value: formatNumber(warningCount, 0), icon: <AlertTriangle size={20} />, color: DBV_COLORS.orange600, colorLight: DBV_COLORS.orange400 },
        { label: 'حالات حرجة', value: formatNumber(criticalCount, 0), icon: <AlertTriangle size={20} />, color: DBV_COLORS.red600, colorLight: DBV_COLORS.red400 },
      ].map((c, i) => (
        <StatCard key={c.label} label={c.label} value={c.value} icon={c.icon} color={c.color} colorLight={c.colorLight} index={i} />
      ))}
    </>
  );

  const filtersContent = (
    <>
      <Select
        label="الحالة"
        placeholder="الكل"
        className="flex-1 min-w-[var(--p-px-160)]"
        value={statusFilter}
        onChange={(v) => setStatusFilter(v || '')}
        options={[
          { value: '', label: 'الكل' },
          { value: 'normal', label: 'طبيعي' },
          { value: 'warning', label: 'متأخر' },
          { value: 'critical', label: 'حرج' },
        ]}
      />
      <Select
        label="ترتيب حسب"
        placeholder="إجمالي المديونية (الأعلى أولًا)"
        className="flex-1 min-w-[var(--p-px-170)]"
        value={sortBy}
        onChange={(v) => setSortBy(v || 'debt-desc')}
        options={[
          { value: 'debt-desc', label: 'إجمالي المديونية (الأعلى أولًا)' },
          { value: 'debt-asc', label: 'إجمالي المديونية (الأقل أولًا)' },
          { value: 'name-asc', label: 'اسم العميل (أ-ي)' },
          { value: 'name-desc', label: 'اسم العميل (ي-أ)' },
          { value: 'status', label: 'الحالة' },
        ]}
      />
      <Button variant="secondary"
        bare
        className="dbv-auto-4" 
        onClick={() => {
          setStatusFilter('');
          setSortBy('debt-desc');
        }}
      >
        إعادة تعيين
      </Button>
    </>
  );

  return (
    <div data-section="debts" style={moduleCssVars('debts')}>
      {/* الهيدر الموحّد */}
      {/* الهيدر + الإحصائيات + الفلترة + الجدول — موحّد عبر ListPageTemplate */}
      <ListPageTemplate
        title="المديونيات"
        subtitle="متابعة مديونيات العملاء"
        icon={CreditCard}
        color={sectionColor}
        colorLight={sectionColorLight}
        search={{ value: searchQuery, onChange: setSearchQuery }}
        searchPlaceholder="ابحث عن عميل..."
        filtersOpen={showFilters}
        onToggleFilters={() => setShowFilters(!showFilters)}
        selectAction={
          <BlockRenderer
            id="list-selection-actions"
            slot="select"
            variant="standard"
            selectionMode={selectionMode}
            selectedCount={selectedIds.length}
            color={sectionColor}
            colorLight={sectionColorLight}
            onToggleSelection={() => { setSelectionMode(!selectionMode); setSelectedIds([]); }}
            onBulkDelete={() => setBulkDeleteModal(true)}
            onImport={() => fileInputRef.current?.click()}
            onExport={handleExport}
          />
        }
        importExport={
          <BlockRenderer
            id="list-selection-actions"
            slot="importExport"
            variant="standard"
            selectionMode={selectionMode}
            selectedCount={selectedIds.length}
            color={sectionColor}
            colorLight={sectionColorLight}
            onToggleSelection={() => { setSelectionMode(!selectionMode); setSelectedIds([]); }}
            onBulkDelete={() => setBulkDeleteModal(true)}
            onImport={() => fileInputRef.current?.click()}
            onExport={handleExport}
          />
        }
        showStats={showStats}
        stats={statsContent}
        onToggleStats={() => setShowStats(!showStats)}
        filtersCardClassName="card mb-6"
        filters={
          <div className="flex flex-wrap items-center gap-4">
            {filtersContent}
          </div>
        }
        primary="تسجيل دفعة"
        primaryHref={`${base}/debts/collect`}
        columns={debtColumns}
        data={filteredDebts}
        keyExtractor={(item) => item.id}
        emptyMessage="لا توجد مديونيات"
        emptyIcon={<TrendingDown />}
        cardClassName="card rm-table-card"
        rowWrapper={({ children, item }) => (
          <TR className={`rm-manual-row ${item.status === 'critical' ? 'bg-[color:var(--c-red-50)]' : item.status === 'warning' ? 'bg-[color:var(--c-orange-50)]' : ''}${selectionMode && selectedIds.includes(item.id) ? ' !bg-[color:var(--c-blue-50)] !border-r-4 !border-[color:var(--c-blue-500)]' : ''}`}>
            {children}
          </TR>
        )}
      />
      <FileInput
        accept="application/json,.json"
        inputRef={fileInputRef}
        onChange={handleImport}
      />

      {/* مودال تأكيد الحذف الجماعي */}
      <DeleteConfirm
        isOpen={bulkDeleteModal}
        onCancel={() => setBulkDeleteModal(false)}
        onConfirm={handleBulkDelete}
        title={`حذف ${selectedIds.length} مديونية`}
        headline={`${selectedIds.length} مديونية`}
        effect="هؤلاء العملاء سيُحذف من القائمة نهائيًا."
        warning="الإجراء ده ما بيتترجعش."
        confirmLabel={`حذف نهائي (${selectedIds.length})`}
      >
        <div className="rm-delete-card dbv-auto-5" >
          {selectedIds.map((id) => {
            const debt = debts.find((d) => d.id === id);
            if (!debt) return null;
            return (
              <div key={id}  className="dbv-auto-6">
                <div  className="dbv-auto-7">
                  <CreditCard size={18} color={DBV_COLORS.red600} />
                </div>
                <div  className="dbv-auto-8">
                  <p  className="dbv-auto-9">{debt.customer}</p>
                  <p  className="dbv-auto-10"><Stable><MoneyAmount plain value={debt.remainingDebt} /></Stable></p>
                </div>
                {getStatusBadge(debt.status)}
              </div>
            );
          })}
        </div>
      </DeleteConfirm>
    </div>
  );
}
