'use client';
import { ButtonLink } from '@/design/primitives/Button';
import { BlockRenderer } from '@/design/blocks';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';

import FinancialPageTemplate from '@/components/templates/DomainTemplates';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import { RMStatusPill } from '@/design/primitives/Badge';
import { RMMoney } from '@/design/primitives/Text';
import { CurrencyBadge as CurrencyBadge } from '@/design/primitives/Badge';
import { t } from '@/lib/localization';
import { downloadJson } from '@/lib/download-file';
import { formatCurrency, formatNumber, formatDigits, formatDate } from '@/lib/utils';
import { useSectionList } from '@/lib/use-section-list';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import Select from '@/design/primitives/field/Select';
import { Checkbox, FileInput } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { TR } from '@/design/primitives/Table';
import Modal from '@/design/primitives/overlay/Modal';
import { useToast } from '@/design/primitives/feedback/Toast';
import { StatCard as StatCard } from '@/design/primitives/Card';
import {
  BarChart3,
  Download,
  Eye,
  FileText,
  Filter,
  Plus,
  Printer,
  Search,
  X,
} from 'lucide-react';
import Link from 'next/link';
import React, { useMemo, useRef, useState } from 'react';
import Stable from '@/design/primitives/StableSpan';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { INV_COLORS } from '@/design/inv-palette';

interface Invoice {
  id: string;
  invoiceNumber: string;
  customer: { ar: string };
  invoiceDate: string;
  dueDate?: string;
  subtotal: string;
  discountAmount: string;
  taxAmount: string;
  total: string;
  paidAmount: string;
  remainingAmount: string;
  status: 'draft' | 'confirmed' | 'paid' | 'partially_paid' | 'cancelled';
  itemsCount: number;
}

/** تنسيق آمن للتاريخ — يعيد شرطة عند قيمة غير صالحة */
function safeFormatDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : formatDate(d);
}

/** يحول صف قاعدة البيانات إلى شكل عرض الصفحة */
function mapApiInvoice(inv: Record<string, unknown>): Invoice {
  const status = inv.status as Invoice['status'];
  return {
    id: String(inv.id),
    invoiceNumber: (inv.invoiceNumber as string) || '',
    customer:
      (inv.customerName as Invoice['customer'] | null) || { ar: 'بدون عميل' },
    invoiceDate: (inv.invoiceDate as string) || '',
    dueDate: (inv.dueDate as string) || undefined,
    subtotal: (inv.subtotal as string) || '0',
    discountAmount: (inv.discountAmount as string) || '0',
    taxAmount: (inv.taxAmount as string) || '0',
    total: (inv.total as string) || '0',
    paidAmount: (inv.paidAmount as string) || '0',
    remainingAmount: (inv.remainingAmount as string) || '0',
    status: status || 'draft',
    itemsCount: typeof inv.itemsCount === 'number' ? inv.itemsCount : 0,
  };
}

/**
 * شارة حالة الفاتورة — من الملف الموحد rm-table (نفس StatusBadge في الخامات).
 */
function InvoiceStatusBadge({ status }: { status: Invoice['status'] | string }) {
  const palette: Record<string, { bg: string; border: string; label: string }> = {
    draft: { bg: INV_COLORS.slate500, border: INV_COLORS.slate600, label: 'مسودة' },
    confirmed: { bg: INV_COLORS.blue600, border: INV_COLORS.blue700, label: 'مؤكدة' },
    paid: { bg: INV_COLORS.green600, border: INV_COLORS.green700, label: 'مدفوعة' },
    partially_paid: { bg: INV_COLORS.orange600, border: INV_COLORS.orange700, label: 'مدفوعة جزئياً' },
    cancelled: { bg: INV_COLORS.red600, border: INV_COLORS.red700, label: 'ملغية' },
  };
  const active = palette[status] || { bg: INV_COLORS.slate500, border: INV_COLORS.slate600, label: status };
  return (
    <RMStatusPill bg={active.bg} border={active.border}>
      {active.label}
    </RMStatusPill>
  );
}

/**
 * صفحة الفواتير - تعمل داخل نطاق أي قسم
 * عند توفر sectionId تجلب البيانات الخاصة بذلك القسم من قاعدة البيانات
 */
export default function InvoicesView({ sectionId }: { sectionId?: SectionId }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const { data: fetchedInvoices, loading } = useSectionList<Record<string, unknown>>(
    '/api/invoices',
    sectionId
  );

  // فواتير قاعدة البيانات + الفواتير المضافة محلياً
  const [addedInvoices, setAddedInvoices] = useState<Invoice[]>([]);
  const invoices = useMemo<Invoice[]>(() => {
    const base = fetchedInvoices.map(mapApiInvoice);
    return [...addedInvoices, ...base];
  }, [fetchedInvoices, addedInvoices]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('date-desc');
  const [showFilters, setShowFilters] = useState(false);
  const [showStats, setShowStats] = useState(false);

  // التحديد المتعدد والحذف الجماعي
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteModal, setBulkDeleteModal] = useState(false);
  const toast = useToast();

  const openPrint = (invoice: Invoice, forPdf = false) => {
    const win = window.open(
      `/print/invoice/${invoice.id}`,
      '_blank',
      'noopener,width=1100,height=880'
    );
    if (!win) {
      toast.error('تعذّر فتح الطباعة', 'اسمح بالنوافذ المنبثقة ثم حاول مرة أخرى.');
      return;
    }
    toast.success(
      forPdf ? 'تحميل PDF' : 'طباعة الفاتورة',
      forPdf
        ? 'اختر "حفظ كـ PDF" من نافذة الطباعة.'
        : `تم فتح فاتورة ${invoice.invoiceNumber} للطباعة.`
    );
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const selectAllVisible = () => {
    setSelectedIds((prev) =>
      prev.length === filteredInvoices.length
        ? []
        : filteredInvoices.map((f) => f.id)
    );
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    const ids = [...selectedIds];
    setBulkDeleteModal(false);
    setDeletedIds((prev) => new Set([...prev, ...ids]));
    setSelectedIds([]);
    setSelectionMode(false);
    toast.success('تم الحذف', `تم حذف ${ids.length} فاتورة بنجاح.`);
  };

  // استيراد / تصدير الفواتير (JSON)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleExport = () => {
    const data = filteredInvoices;
    downloadJson(data, 'invoices.json');
    toast.success('الفواتير', `تم تصدير ${data.length} فاتورة إلى ملف JSON`);
  };
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        const items: Partial<Invoice>[] = Array.isArray(data) ? data : [data];
        const existing = new Set(invoices.map((i) => i.id));
        const statuses: Invoice['status'][] = ['draft', 'confirmed', 'paid', 'partially_paid', 'cancelled'];
        const incoming: Invoice[] = items
          .filter((i) => i && i.invoiceNumber && !existing.has(String(i.id ?? '')))
          .map((i, idx) => ({
            id: i.id ? String(i.id) : `imp-${Date.now()}-${idx}`,
            invoiceNumber: i.invoiceNumber || `INV-IMP-${idx + 1}`,
            customer: typeof i.customer === 'object' && i.customer ? i.customer : { ar: String(i.customer || 'عميل مستورد') },
            invoiceDate: i.invoiceDate || new Date().toISOString(),
            dueDate: i.dueDate,
            subtotal: i.subtotal || '0',
            discountAmount: i.discountAmount || '0',
            taxAmount: i.taxAmount || '0',
            total: i.total || '0',
            paidAmount: i.paidAmount || '0',
            remainingAmount: i.remainingAmount || '0',
            status: (statuses.includes((i.status || 'draft') as Invoice['status']) ? i.status : 'draft') as Invoice['status'],
            itemsCount: Number(i.itemsCount) || 0,
          }));
        if (incoming.length === 0) {
          toast.error('فشل الاستيراد', 'لا توجد فواتير جديدة أو ملف غير صالح');
          return;
        }
        setAddedInvoices((prev) => [...prev, ...incoming]);
        toast.success('الفواتير', `تم استيراد ${incoming.length} فاتورة بنجاح`);
      } catch {
        toast.error('فشل الاستيراد', 'تأكد أنه ملف JSON صالح');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // إحصائيات
  const totalInvoices = invoices.length;
  const totalAmount = invoices.reduce((sum, inv) => sum + parseFloat(inv.total), 0);
  const totalPaid = invoices.reduce((sum, inv) => sum + parseFloat(inv.paidAmount), 0);
  const totalRemaining = invoices.reduce((sum, inv) => sum + parseFloat(inv.remainingAmount), 0);

  // فلترة الفواتير (مع استبعاد المحذوفة محلياً)
  const filteredInvoices = invoices.filter((invoice) => {
    if (deletedIds.has(invoice.id)) return false;
    if (statusFilter && invoice.status !== statusFilter) return false;
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      invoice.invoiceNumber.toLowerCase().includes(query) ||
      invoice.customer.ar.includes(query)
    );
  }).sort((a, b) => {
    const numA = a.invoiceNumber.toLowerCase();
    const numB = b.invoiceNumber.toLowerCase();
    const custA = a.customer.ar.toLowerCase();
    const custB = b.customer.ar.toLowerCase();
    const totalA = parseFloat(a.total) || 0;
    const totalB = parseFloat(b.total) || 0;
    const dateA = a.invoiceDate || '';
    const dateB = b.invoiceDate || '';
    switch (sortBy) {
      case 'number-asc': return numA.localeCompare(numB);
      case 'number-desc': return numB.localeCompare(numA);
      case 'customer-asc': return custA.localeCompare(custB);
      case 'customer-desc': return custB.localeCompare(custA);
      case 'total-asc': return totalA - totalB;
      case 'total-desc': return totalB - totalA;
      case 'date-asc': return dateA.localeCompare(dateB);
      case 'date-desc': return dateB.localeCompare(dateA);
      case 'status': return a.status.localeCompare(b.status) || numA.localeCompare(numB);
      default: return dateB.localeCompare(dateA);
    }
  });

  const columns = [
    ...(selectionMode
      ? [
          {
key: 'select',
            header: (
              <Checkbox
                bare
                checked={selectedIds.length === filteredInvoices.length && filteredInvoices.length > 0}
                onChange={selectAllVisible}
                title="تحديد الكل"
              />
            ),
            render: (item: Invoice) => (
              <Checkbox
                bare
                checked={selectedIds.includes(item.id)}
                onChange={() => toggleSelect(item.id)}
                onClick={(e) => e.stopPropagation()}
                title={selectedIds.includes(item.id) ? 'إلغاء التحديد' : 'تحديد'}
              />
            ),
            className: 'w-12 text-center',
          },
        ]
      : []),

    {
      key: 'invoiceNumber',
      header: 'رقم الفاتورة',
      align: 'start',
      render: (item: Invoice) => (
        <Link href={`${base}/invoices/${item.id}`} className="font-mono rm-code text-sm text-[var(--sc)] hover:underline inv-auto-1" >
          {formatDigits(item.invoiceNumber)}
        </Link>
      ),
    },
    {
      key: 'customer',
      header: 'العميل',
      align: 'start',
      render: (item: Invoice) => (
        <span className="font-medium">{item.customer.ar}</span>
      ),
    },
    {
      key: 'date',
      header: 'التاريخ',
      render: (item: Invoice) => (
        <div>
          <p>{safeFormatDate(item.invoiceDate)}</p>
          {item.dueDate && (
            <p className="text-xs text-[var(--text-muted)]">
              الاستحقاق: {safeFormatDate(item.dueDate)}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'total',
      header: 'الإجمالي',
      render: (item: Invoice) => (
        <RMMoney value={item.total} className="font-medium" />
      ),
    },
    {
      key: 'paid',
      header: 'المدفوع',
      render: (item: Invoice) => (
        <RMMoney value={item.paidAmount} className="text-[color:var(--c-green-600)]" />
      ),
    },
    {
      key: 'remaining',
      header: 'المتبقي',
      render: (item: Invoice) => {
        const remaining = parseFloat(item.remainingAmount);
        return (
          <RMMoney value={remaining} className={remaining > 0 ? 'text-[color:var(--c-red-600)] font-medium' : 'text-[var(--text-muted)]'} />
        );
      },
    },
    {
      key: 'status',
      header: 'الحالة',
      render: (item: Invoice) => <InvoiceStatusBadge status={item.status} />,
    },
    {
      key: 'actions',
      header: 'الإجراءات',
      className: 'rm-col-actions',
      render: (item: Invoice) => (
        <div className="flex items-center justify-center gap-2">
          <ButtonLink variant="row"
            href={`${base}/invoices/${item.id}`}
            className="inv-auto-2"
            
            title="عرض"
           style={{ ['--inv-dyn-1' as string]: 'var(--ivv-blue-600)', ['--btn-c' as string]: 'var(--ivv-blue-600)' }}>
            <Eye size={17} />
            <span>عرض</span>
          </ButtonLink>
          <Button variant="row" bare
            type="button"
            className="inv-auto-3"
            
            title="طباعة"
            onClick={() => openPrint(item)}
           style={{ ['--inv-dyn-2' as string]: 'var(--ivv-cyan-600)', ['--btn-c' as string]: 'var(--ivv-cyan-600)' }}>
            <Printer size={17} />
            <span>طباعة</span>
          </Button>
          <Button variant="row" bare
            type="button"
            className="inv-auto-4"
            
            title="تحميل PDF"
            onClick={() => openPrint(item, true)}
           style={{ ['--inv-dyn-3' as string]: 'var(--ivv-green-600)', ['--btn-c' as string]: 'var(--ivv-green-600)' }}>
            <Download size={17} />
            <span>PDF</span>
          </Button>
        </div>
      ),
    },
  ];

  // ألوان القسم - موحد مع نمط المواد الخام
  const sectionColor = INV_COLORS.orange700;
  const sectionColorLight = INV_COLORS.orange100;

  return (
    <div data-section="invoices" style={moduleCssVars('invoices')}>
      <FinancialPageTemplate
        title={t('invoices.title')}
        subtitle="إدارة الفواتير والمبيعات"
        icon={FileText}
        color={sectionColor}
        colorLight={sectionColorLight}
        search={{ value: searchQuery, onChange: setSearchQuery }}
        searchPlaceholder="البحث برقم الفاتورة أو اسم العميل..."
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
        stats={
          <>
            {[
              { label: 'إجمالي الفواتير', value: formatNumber(totalInvoices), icon: <FileText size={20} />, color: INV_COLORS.orange700, colorLight: INV_COLORS.orange300 },
              { label: 'إجمالي المبالغ', value: <MoneyAmount plain value={totalAmount} />, icon: <FileText size={20} />, color: INV_COLORS.blue600, colorLight: INV_COLORS.blue400 },
              { label: 'إجمالي المدفوع', value: <MoneyAmount plain value={totalPaid} />, icon: <FileText size={20} />, color: INV_COLORS.green600, colorLight: INV_COLORS.green400 },
              { label: 'إجمالي المتبقي', value: <MoneyAmount plain value={totalRemaining} />, icon: <FileText size={20} />, color: INV_COLORS.red600, colorLight: INV_COLORS.red400 },
            ].map((s, i) => (
              <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} color={s.color} colorLight={s.colorLight} index={i} />
            ))}
          </>
        }
        onToggleStats={() => setShowStats(!showStats)}
        filtersCardClassName="card mb-6"
        filters={
          <div className="flex flex-wrap items-center gap-4">
            <Select
              label="الحالة"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-160)]"
              value={statusFilter}
              onChange={(v) => setStatusFilter(v || '')}
              options={[
                { value: '', label: 'الكل' },
                { value: 'draft', label: 'مسودة' },
                { value: 'confirmed', label: 'مؤكدة' },
                { value: 'paid', label: 'مدفوعة' },
                { value: 'partially_paid', label: 'مدفوعة جزئياً' },
                { value: 'cancelled', label: 'ملغية' },
              ]}
            />
            <Select
              label="ترتيب حسب"
              placeholder="التاريخ (الأحدث أولًا)"
              className="flex-1 min-w-[var(--p-px-170)]"
              value={sortBy}
              onChange={(v) => setSortBy(v || 'date-desc')}
              options={[
                { value: 'date-desc', label: 'التاريخ (الأحدث أولًا)' },
                { value: 'date-asc', label: 'التاريخ (الأقدم أولًا)' },
                { value: 'number-asc', label: 'رقم الفاتورة (تصاعدي)' },
                { value: 'number-desc', label: 'رقم الفاتورة (تنازلي)' },
                { value: 'customer-asc', label: 'العميل (أ-ي)' },
                { value: 'customer-desc', label: 'العميل (ي-أ)' },
                { value: 'total-asc', label: 'الإجمالي (الأقل أولًا)' },
                { value: 'total-desc', label: 'الإجمالي (الأعلى أولًا)' },
                { value: 'status', label: 'الحالة' },
              ]}
            />
            <Button variant="secondary" bare
              className="inv-auto-5" 
              onClick={() => {
                setStatusFilter('');
                setSortBy('date-desc');
              }}
             style={{ ['--inv-dyn-4' as string]: 'var(--ivv-c-4f46e5)', ['--inv-dyn-4' as string]: 'var(--ivv-c-4f46e5)', ['--inv-dyn-5' as string]: '0 var(--px-4) var(--px-12) -2px var(--ivv-c-4f46e5-35)' }}>
              إعادة تعيين
            </Button>
          </div>
        }
        primary={t('invoices.add_new')}
        primaryHref={`${base}/invoices/new`}
        cardClassName="card rm-table-card"
        columns={columns}
        data={filteredInvoices}
        keyExtractor={(item) => item.id}
        isLoading={loading}
        emptyMessage="لا توجد فواتير"
        emptyIcon={<FileText />}
        rowWrapper={({ children, item }) => {
          const selected = selectedIds.includes(item.id);
          return (
            <TR
              className={`bravo-inv-row transition-all duration-200 ease-out ${
                selected ? 'bg-[color:var(--c-blue-50)]' : ''
              }`}
              data-selected={selected ? 'true' : 'false'}
            >
              {children}
            </TR>
          );
        }}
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
        title={`حذف ${selectedIds.length} فاتورة`}
        headline={`${selectedIds.length} فاتورة`}
        effect={"هذه الفاتورات سيتم حذفها نهائيًا."}
        warning={"الإجراء ده ما بيتترجعش."}
      >
        <div
          className="rm-delete-card inv-auto-6"
          
         style={{ ['--inv-dyn-6' as string]: 'var(--px-1) solid var(--ivv-slate-200)' }}>
            {filteredInvoices
              .filter((f) => selectedIds.includes(f.id))
              .map((f) => (
                <div key={f.id}  className="inv-auto-7" style={{ ['--inv-dyn-7' as string]: 'var(--px-2) dashed var(--ivv-slate-300)' }}>
                  <div
                    className="w-12 h-12 flex items-center justify-center flex-shrink-0 inv-auto-8"
                    
                   style={{ ['--inv-dyn-8' as string]: 'var(--ivv-red-50)', ['--inv-dyn-9' as string]: 'var(--px-1-5) solid var(--ivv-red-100)' }}>
                    <FileText size={20} color={INV_COLORS.red600} />
                  </div>
                  <span  className="inv-auto-9" style={{ ['--inv-dyn-10' as string]: 'var(--ivv-slate-800)' }}>
                    {f.customer.ar}
                  </span>
                  <span  dir="ltr" className="inv-auto-10" style={{ ['--inv-dyn-11' as string]: 'var(--ivv-red-600)' }}>
                    {formatDigits(f.invoiceNumber)}
                  </span>
                </div>
              ))}
        
        </div>
      </DeleteConfirm>
    </div>
  );
}
