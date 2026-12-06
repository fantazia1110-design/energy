'use client';
import { BlockRenderer } from '@/design/blocks';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  ShoppingCart,
  BarChart3,
  TrendingUp,
  CreditCard,
  Search,
  Calendar,
  Filter,
  X,
  AlertTriangle,
} from 'lucide-react';
import { formatCurrency, formatNumber, formatDigits, formatDate } from '@/lib/utils';
import { downloadJson } from '@/lib/download-file';
import { StatCard as StatCard } from '@/design/primitives/Card';
import FinancialPageTemplate from '@/components/templates/DomainTemplates';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import { CurrencyBadge as CurrencyBadge } from '@/design/primitives/Badge';
import { RMStatusPill } from '@/design/primitives/Badge';
import { RMMoney } from '@/design/primitives/Text';
import { UnitBadge as UnitBadge } from '@/design/primitives/UnitBadge';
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
import { getLocalizedName } from '@/lib/localization';
import { SLS_COLORS } from '@/design/sls-palette';
import { CardShell } from '@/design/primitives/Card';

interface Sale {
  id: string;
  invoiceNumber: string;
  customer: string;
  products: { name: string; quantity: number; price: number }[];
  subtotal: number;
  discount: number;
  total: number;
  paid: number;
  remaining: number;
  status: string;
  paymentMethod: string;
  date: string;
}

/** يحول فاتورة من قاعدة البيانات إلى صف مبيعات */
function mapApiSale(inv: Record<string, unknown>): Sale {
  return {
    id: String(inv.id),
    invoiceNumber: String(inv.invoiceNumber || ''),
    customer: getLocalizedName(inv.customerName as { ar: string } | string | null),
    products: [],
    subtotal: Number(inv.subtotal) || 0,
    discount: Number(inv.discountAmount) || 0,
    total: Number(inv.total) || 0,
    paid: Number(inv.paidAmount) || 0,
    remaining: Number(inv.remainingAmount) || 0,
    status: String(inv.status || 'confirmed'),
    paymentMethod: String(inv.paymentMethod || ''),
    date: String(inv.invoiceDate || ''),
  };
}

/** شارة حالة فاتورة — من الملف الموحد rm-table (نفس StatusBadge في الخامات). */
function InvoiceStatusPill({ status }: { status: string }) {
  const map: Record<string, { label: string; bg: string; border: string }> = {
    draft: { label: 'مسودة', bg: SLS_COLORS.slate500, border: SLS_COLORS.slate600 },
    confirmed: { label: 'مؤكدة', bg: SLS_COLORS.blue600, border: SLS_COLORS.blue800 },
    paid: { label: 'مدفوعة', bg: SLS_COLORS.green600, border: SLS_COLORS.green700 },
    partially_paid: { label: 'مدفوعة جزئياً', bg: SLS_COLORS.amber500, border: SLS_COLORS.amber700 },
    cancelled: { label: 'ملغية', bg: SLS_COLORS.red600, border: SLS_COLORS.red700 },
  };
  const active = map[status] || { label: status, bg: SLS_COLORS.slate500, border: SLS_COLORS.slate600 };
  return (
    <RMStatusPill bg={active.bg} border={active.border}>
      {active.label}
    </RMStatusPill>
  );
}

/** صفحة المبيعات - تعمل داخل نطاق أي قسم */
export default function SalesView({ sectionId }: { sectionId?: SectionId }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());
  const [addedSales, setAddedSales] = useState<Sale[]>([]);
  const { data: apiInvoices, usingFallback } = useSectionList<Record<string, unknown>>(
    '/api/invoices',
    sectionId
  );
  const sales = useMemo<Sale[]>(
    () => (usingFallback ? [] : apiInvoices.map(mapApiSale)),
    [apiInvoices, usingFallback]
  );
  const displaySales = [...addedSales, ...sales];

  // المنتجات الأكثر مبيعاً اليوم — من ملخص التقارير لنفس اليوم
  const [todayTopProducts, setTodayTopProducts] = useState<{ name: string; quantity: number; emoji?: string }[]>([]);
  useEffect(() => {
    let cancelled = false;
    const now = new Date();
    const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const params = new URLSearchParams({ from: day, to: day });
    if (sectionId) params.set('section', sectionId);
    fetch(`/api/reports/summary?${params.toString()}`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((json) => {
        if (cancelled || !json?.success || !Array.isArray(json.data?.topProducts)) return;
        setTodayTopProducts(
          json.data.topProducts.map((p: { name: { ar: string; en?: string } | null; quantity: number }) => ({
            name: getLocalizedName(p.name),
            quantity: Number(p.quantity) || 0,
          }))
        );
      })
      .catch(() => {
        /* ignore */
      });
    return () => {
      cancelled = true;
    };
  }, [sectionId]);

  const salesStats = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekStart = todayStart - 6 * 24 * 60 * 60 * 1000;
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const sum = (list: Sale[]) => list.reduce((total, sale) => total + sale.total, 0);
    const todaySales = sales.filter((sale) => new Date(sale.date).getTime() >= todayStart);
    const weekSales = sales.filter((sale) => new Date(sale.date).getTime() >= weekStart);
    const monthSales = sales.filter((sale) => new Date(sale.date).getTime() >= monthStart);
    const topCustomer =
      sales
        .slice()
        .sort((a, b) => b.total - a.total)
        .map((sale) => sale.customer)[0] || '-';
    return {
      todaySales: sum(todaySales),
      weekSales: sum(weekSales),
      monthSales: sum(monthSales),
      todayOrders: todaySales.length,
      avgOrderValue: todaySales.length ? sum(todaySales) / todaySales.length : 0,
      topCustomer,
    };
  }, [sales]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [sortBy, setSortBy] = useState('date-desc');
  const [showFilters, setShowFilters] = useState(false);
  const [showStats, setShowStats] = useState(false);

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
      prev.length === filteredSales.length
        ? []
        : filteredSales.map((s) => s.id)
    );
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    const ids = [...selectedIds];
    setBulkDeleteModal(false);
    setDeletedIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.add(id));
      return next;
    });
    setSelectedIds([]);
    setSelectionMode(false);
    toast.success('تم الحذف', `تم حذف ${ids.length} عملية بيع بنجاح.`);
  };

  // استيراد / تصدير المبيعات (JSON)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleExport = () => {
    const data = filteredSales;
    downloadJson(data, 'sales.json');
    toast.success('المبيعات', `تم تصدير ${data.length} عملية بيع إلى ملف JSON`);
  };
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        const items: Partial<Sale>[] = Array.isArray(data) ? data : [data];
        const existing = new Set(displaySales.map((s) => s.id));
        const incoming: Sale[] = items
          .filter((s) => s && s.invoiceNumber && !existing.has(String(s.id ?? '')))
          .map((s, idx) => ({
            id: s.id ? String(s.id) : `imp-${Date.now()}-${idx}`,
            invoiceNumber: s.invoiceNumber || `SALE-IMP-${idx + 1}`,
            customer: String(s.customer || 'عميل مستورد'),
            products: Array.isArray(s.products) ? s.products : [],
            subtotal: Number(s.subtotal) || 0,
            discount: Number(s.discount) || 0,
            total: Number(s.total) || 0,
            paid: Number(s.paid) || 0,
            remaining: Number(s.remaining) || 0,
            status: s.status || 'confirmed',
            paymentMethod: s.paymentMethod || 'cash',
            date: s.date || new Date().toISOString(),
          }));
        if (incoming.length === 0) {
          toast.error('فشل الاستيراد', 'لا توجد مبيعات جديدة أو ملف غير صالح');
          return;
        }
        setAddedSales((prev) => [...prev, ...incoming]);
        toast.success('المبيعات', `تم استيراد ${incoming.length} عملية بيع بنجاح`);
      } catch {
        toast.error('فشل الاستيراد', 'تأكد أنه ملف JSON صالح');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const filteredSales = displaySales.filter((sale) => {
    if (deletedIds.has(sale.id)) return false;
    if (statusFilter && sale.status !== statusFilter) return false;
    if (methodFilter && sale.paymentMethod !== methodFilter) return false;
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      sale.invoiceNumber.toLowerCase().includes(query) ||
      sale.customer.toLowerCase().includes(query)
    );
  }).sort((a, b) => {
    switch (sortBy) {
      case 'name-asc': return a.customer.localeCompare(b.customer);
      case 'name-desc': return b.customer.localeCompare(a.customer);
      case 'invoice': return a.invoiceNumber.localeCompare(b.invoiceNumber);
      case 'status': return a.status.localeCompare(b.status) || (b.date.localeCompare(a.date));
      case 'total-asc': return a.total - b.total;
      case 'total-desc': return b.total - a.total;
      case 'date-asc': return a.date.localeCompare(b.date);
      default: return b.date.localeCompare(a.date);
    }
  });

  const saleColumns = [
    ...(selectionMode
      ? [
          {
            key: 'select',
            header: (
              <Checkbox
                bare
                checked={selectedIds.length > 0 && selectedIds.length === filteredSales.length}
                onChange={selectAllVisible}
                title="تحديد الكل"
              />
            ),
            render: (item: Sale) => (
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
      key: 'invoiceNumber',
      header: 'رقم الفاتورة',
      align: 'start',
      render: (item: Sale) => (
        <Link href={`${base}/invoices/${item.id}`} className="font-mono font-bold rm-code text-[var(--sc)] hover:underline">
          {formatDigits(item.invoiceNumber)}
        </Link>
      ),
    },
    {
      key: 'customer',
      header: 'العميل',
      align: 'start',
      render: (item: Sale) => (
        <span className="font-bold">{item.customer}</span>
      ),
    },
    {
      key: 'products',
      header: 'المنتجات',
      render: (item: Sale) => (
        <div className="flex flex-wrap gap-1">
          {item.products.slice(0, 2).map((p, i) => (
            <span key={i} className="text-xs bg-[color:var(--c-gray-100)] px-2 py-1 rounded font-semibold inline-flex items-center gap-1">
              {p.name.split(' ')[0]} (<Stable>{formatNumber(p.quantity)}</Stable>) <UnitBadge symbol="قطعة" size="xs" />
            </span>
          ))}
          {item.products.length > 2 && (
            <span className="text-xs bg-[color:var(--c-blue-100)] text-[color:var(--c-blue-700)] px-2 py-1 rounded font-bold">
              +<Stable>{formatNumber(item.products.length - 2)}</Stable>
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'total',
      header: 'الإجمالي',
      render: (item: Sale) => (
        <RMMoney value={item.total} className="font-bold" />
      ),
    },
    {
      key: 'paid',
      header: 'المدفوع',
      render: (item: Sale) => (
        <RMMoney value={item.paid} className="font-bold text-[color:var(--c-green-600)]" />
      ),
    },
    {
      key: 'status',
      header: 'الحالة',
      render: (item: Sale) => <InvoiceStatusPill status={item.status} />,
    },
    {
      key: 'date',
      header: 'التاريخ',
      render: (item: Sale) => (
        <span className="text-[var(--text-muted)] font-semibold">{formatDate(item.date)}</span>
      ),
    },
  ];

  // ألوان القسم - موحد مع نمط المواد الخام
  const sectionColor = SLS_COLORS.green600;
  const sectionColorLight = SLS_COLORS.green200;

  return (
    <div data-section="sales" style={moduleCssVars('sales')}>
      <FinancialPageTemplate
        title="المبيعات"
        subtitle="إدارة عمليات البيع والفواتير"
        icon={ShoppingCart}
        color={sectionColor}
        colorLight={sectionColorLight}
        search={{ value: searchQuery, onChange: setSearchQuery }}
        searchPlaceholder="ابحث برقم الفاتورة أو اسم العميل..."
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
              { label: 'مبيعات اليوم', value: <MoneyAmount plain value={salesStats.todaySales} />, icon: <TrendingUp size={20} />, color: SLS_COLORS.green600, colorLight: SLS_COLORS.green400 },
              { label: 'مبيعات الأسبوع', value: <MoneyAmount plain value={salesStats.weekSales} />, icon: <Calendar size={20} />, color: SLS_COLORS.blue600, colorLight: SLS_COLORS.blue400 },
              { label: 'طلبات اليوم', value: formatNumber(salesStats.todayOrders), icon: <ShoppingCart size={20} />, color: SLS_COLORS.violet600, colorLight: SLS_COLORS.violet400 },
              { label: 'متوسط قيمة الطلب', value: <MoneyAmount plain value={salesStats.avgOrderValue} />, icon: <CreditCard size={20} />, color: SLS_COLORS.amber600, colorLight: SLS_COLORS.amber400 },
            ].map((c, i) => (
              <StatCard key={c.label} label={c.label} value={c.value} icon={c.icon} color={c.color} colorLight={c.colorLight} index={i} />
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
                { value: 'paid', label: 'مدفوعة' },
                { value: 'partially_paid', label: 'مدفوعة جزئيًا' },
                { value: 'confirmed', label: 'مؤكدة' },
              ]}
            />
            <Select
              label="طريقة الدفع"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-160)]"
              value={methodFilter}
              onChange={(v) => setMethodFilter(v || '')}
              options={[
                { value: '', label: 'الكل' },
                { value: 'نقدي', label: 'نقدي' },
                { value: 'تحويل بنكي', label: 'تحويل بنكي' },
                { value: 'فودافون كاش', label: 'فودافون كاش' },
                { value: 'آجل', label: 'آجل' },
              ]}
            />
            <Select
              label="ترتيب حسب"
              placeholder="التاريخ (الأحدث)"
              className="flex-1 min-w-[var(--p-px-170)]"
              value={sortBy}
              onChange={(v) => setSortBy(v || 'date-desc')}
              options={[
                { value: 'date-desc', label: 'التاريخ (الأحدث)' },
                { value: 'date-asc', label: 'التاريخ (الأقدم)' },
                { value: 'name-asc', label: 'العميل (أ-ي)' },
                { value: 'name-desc', label: 'العميل (ي-أ)' },
                { value: 'invoice', label: 'رقم الفاتورة' },
                { value: 'status', label: 'الحالة' },
                { value: 'total-asc', label: 'الإجمالي (الأقل أولًا)' },
                { value: 'total-desc', label: 'الإجمالي (الأعلى أولًا)' },
              ]}
            />
            <Button variant="secondary"
              bare
              className="sls-auto-1" 
              onClick={() => {
                setStatusFilter('');
                setMethodFilter('');
                setSortBy('date-desc');
              }}
             style={{ ['--sls-dyn-1' as string]: 'var(--slv-green-600)', ['--sls-dyn-1' as string]: 'var(--slv-green-600)', ['--sls-dyn-2' as string]: '0 var(--px-4) var(--px-12) -2px var(--slv-green-600-35)' }}>
              إعادة تعيين
            </Button>
          </div>
        }
        primary="عملية بيع جديدة"
        primaryHref={`${base}/sales/new`}
        cardClassName="card rm-table-card"
        columns={saleColumns}
        data={filteredSales}
        keyExtractor={(item) => item.id}
        emptyMessage="لا توجد عمليات بيع"
        emptyIcon={<ShoppingCart />}
        rowWrapper={({ children, item }) => (
          <TR
            className="rm-manual-row"
            style={selectedIds.includes(item.id) ? { background: 'var(--slv-blue-50)' } : undefined}
          >
            {children}
          </TR>
        )}
      />
      <FileInput
        accept="application/json,.json"
        inputRef={fileInputRef}
        onChange={handleImport}
      />

      {/* المنتجات الأكثر مبيعاً اليوم — محفوظة بعد الجدول (القالب لا يتوسط الجدول) */}
      <CardShell className="mb-8">
        <div className="card-header">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <TrendingUp className="text-[color:var(--c-green-500)]" size={22} />
            الأكثر مبيعاً اليوم
          </h2>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-4 gap-4">
            {todayTopProducts.map((product, index) => (
              <div key={index} className="flex items-center gap-3 p-3 bg-[color:var(--c-gray-50)] dsr-control">
                <span className="text-3xl">{product.emoji}</span>
                <div>
                  <p className="font-bold text-sm">{product.name}</p>
                  <p className="text-[color:var(--c-green-600)] font-extrabold"><Stable>{formatNumber(product.quantity)}</Stable> وحدة</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardShell>

      {/* مودال تأكيد الحذف الجماعي */}
            <DeleteConfirm
        isOpen={bulkDeleteModal}
        onCancel={() => setBulkDeleteModal(false)}
        onConfirm={handleBulkDelete}
        title={`حذف ${selectedIds.length} عملية بيع`}
        headline={`${selectedIds.length} عملية بيع`}
        effect={"هذه العمليات سيتم حذفها نهائيًا."}
        warning={"الإجراء ده ما بيتترجعش."}
      >
        <div className="rm-delete-card sls-auto-2"  style={{ ['--sls-dyn-3' as string]: 'var(--px-1) solid var(--slv-slate-200)' }}>
            {filteredSales.filter((s) => selectedIds.includes(s.id)).map((s) => (
              <div key={s.id}  className="sls-auto-3" style={{ ['--sls-dyn-4' as string]: 'var(--px-2) dashed var(--slv-slate-300)' }}>
                <div  className="sls-auto-4" style={{ ['--sls-dyn-5' as string]: 'linear-gradient(135deg, var(--slv-red-100), var(--slv-red-200))' }}>
                  <ShoppingCart size={26} color={SLS_COLORS.red600} />
                </div>
                <div  className="sls-auto-5">
                  <p  className="sls-auto-6" style={{ ['--sls-dyn-6' as string]: 'var(--slv-slate-800)' }}>{s.customer}</p>
                  <p className="font-mono sls-auto-7"  lang="en" dir="ltr" style={{ ['--sls-dyn-7' as string]: 'var(--slv-red-600)', ['--sls-dyn-8' as string]: 'var(--slv-red-600-10)', ['--sls-dyn-9' as string]: 'var(--px-1) solid var(--slv-red-600-25)', ['--sls-dyn-10' as string]: 'inline-block' }}>{s.invoiceNumber}</p>
                </div>
                <span  className="sls-auto-8" style={{ ['--sls-dyn-7' as string]: 'var(--slv-red-600)' }}><Stable><MoneyAmount plain value={s.total} /></Stable></span>
              </div>
            ))}
        
        </div>
      </DeleteConfirm>
    </div>
  );
}
