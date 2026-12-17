'use client';
import { useRouter } from 'next/navigation';
import { BlockRenderer } from '@/design/blocks';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';

import React, { useRef, useState } from 'react';
import {
  X,
  Receipt,
  TrendingDown,
  Zap,
  Droplet,
  Truck,
  Wrench,
  Users,
  Building,
  Calendar,
  Megaphone,
  FileText,
} from 'lucide-react';
import { formatCurrency, formatNumber, formatDate } from '@/lib/utils';
import { MODULE_COLORS } from '@/config/sections';
import { CurrencyBadge as CurrencyBadge } from '@/design/primitives/Badge';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import FinancialPageTemplate from '@/components/templates/DomainTemplates';
import { RMMoney } from '@/design/primitives/Text';
import { RMStatusPill } from '@/design/primitives/Badge';
import Select from '@/design/primitives/field/Select';
import { Checkbox, FileInput } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { TR } from '@/design/primitives/Table';
import Modal from '@/design/primitives/overlay/Modal';
import TabsDock from '@/components/shell/TabsDock';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { useToast } from '@/design/primitives/feedback/Toast';
import { useSectionList } from '@/lib/use-section-list';
import { sectionHref } from '@/lib/section-api';
import { getCsrfToken } from '@/lib/client-csrf';
import { createExpenseImportBatch } from '@/lib/expense-import-batch.mjs';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import Stable from '@/design/primitives/StableSpan';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { EXPV_COLORS } from '@/design/palette/screens/expenses';
import { useExpenseCategories } from '@/lib/use-expense-categories';
import { FilterRow } from '@/design/primitives/FilterBar';

/** تسميات طرق الدفع في قاعدة البيانات */
const paymentMethodLabels: Record<string, string> = {
  cash: 'نقدي',
  bank_transfer: 'تحويل بنكي',
  vodafone_cash: 'فودافون كاش',
  instapay: 'إنستا باي',
  other: 'أخرى',
};

interface Expense {
  id: string;
  category: string;
  categoryIcon: React.ReactNode;
  categoryColor: string;
  description: string;
  amount: number;
  date: string;
  paymentMethod: string;
  reference?: string;
}

const categoryIconMap: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  Zap, Droplet, Users, Truck, Building, Wrench, Megaphone, FileText,
};

/** تصنيف مصروف جاي من الإعدادات (جدول categories) مع أيقونته للعرض */
interface ExpenseCategoryView {
  id: string;
  name: string;
  icon: React.ReactNode;
}

/** يحول صف قاعدة البيانات إلى شكل عرض الصفحة */
function mapApiExpense(e: Record<string, unknown>, index: number): Expense {
  const joined = e.categoryName;
  const joinedName = typeof joined === 'string'
    ? joined
    : ((joined as { ar?: string } | null)?.ar || '');
  const categoryId = e.categoryId as string | null | undefined;
  const categoryName = joinedName || 'غير مصنف';
  const pm = e.paymentMethod as string | null;
  return {
    id: String(e.id ?? index),
    category: categoryName,
    categoryIcon: <FileText size={18} />,
    categoryColor: 'bg-[color:var(--c-slate-100)] text-[color:var(--c-slate-700)]',
    description: (e.description as string) || 'مصروف بدون وصف',
    amount: parseFloat((e.amount as string) || '0') || 0,
    date: (e.expenseDate as string) || new Date().toISOString(),
    paymentMethod: pm ? paymentMethodLabels[pm] || pm : 'غير محدد',
    reference: (e.referenceNumber as string) || undefined,
  };
}

export default function ExpensesView({ sectionId }: { sectionId?: SectionId }) {
  const router = useRouter();
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const { data: fetchedExpenses, refresh } = useSectionList<Record<string, unknown>>(
    '/api/expenses',
    sectionId
  );

  const { categories: settingsCategories } = useExpenseCategories(sectionId);
  const expenseCategories: ExpenseCategoryView[] = settingsCategories.map((c) => {
    const Icon = categoryIconMap[c.iconKey ?? ''] ?? FileText;
    return { id: c.id, name: c.name, icon: <Icon size={18} /> };
  });
  const baseExpenses = fetchedExpenses.map(mapApiExpense);
  const [addedExpenses, setAddedExpenses] = useState<Expense[]>([]);
  const expenses = [...addedExpenses, ...baseExpenses];
  const toast = useToast();
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('');
  const [amountFilter, setAmountFilter] = useState('');
  const [sortBy, setSortBy] = useState('date-desc');
  const [showFilters, setShowFilters] = useState(false);
  const [showStats, setShowStats] = useState(false);

/* لون الوحدة — من المصدر الموحد MODULE_COLORS في sections.ts */
  const sectionColor = MODULE_COLORS['expenses'].main;
  const sectionColorLight = MODULE_COLORS['expenses'].light;

  // التحديد المتعدد والحذف الجماعي
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteModal, setBulkDeleteModal] = useState(false);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const selectAllVisible = () => {
    setSelectedIds((prev) =>
      prev.length === filteredExpenses.length
        ? []
        : filteredExpenses.map((e) => e.id)
    );
  };
  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    const ids = [...selectedIds];
    setBulkDeleteModal(false);
    const csrf = await getCsrfToken();
    if (!csrf) { toast.error('فشل الحذف', 'تعذر التحقق من الجلسة'); return; }
    const results = await Promise.all(
      ids.map(async (id) => {
        try {
          const res = await fetch(`/api/expenses/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'x-csrf-token': csrf } });
          const json = await res.json();
          return { ok: res.ok && !!json?.success, error: json?.error as string | undefined };
        } catch {
          return { ok: false, error: 'تعذر الاتصال بالخادم' };
        }
      })
    );
    const deletedIdsBatch = ids.filter((_, i) => results[i].ok);
    const failedIds = ids.filter((_, i) => !results[i].ok);
    if (deletedIdsBatch.length > 0) {
      setDeletedIds((prev) => {
        const next = new Set(prev);
        deletedIdsBatch.forEach((id) => next.add(id));
        return next;
      });
      setAddedExpenses((prev) => prev.filter((e) => !deletedIdsBatch.includes(e.id)));
      refresh();
    }
    setSelectedIds(failedIds);
    setSelectionMode(false);
    if (failedIds.length === 0) {
      toast.success('تم الحذف', `تم حذف ${deletedIdsBatch.length} مصروف بنجاح.`);
    } else if (deletedIdsBatch.length > 0) {
      toast.warning('حذف جزئي', `تم حذف ${deletedIdsBatch.length} وفشل ${failedIds.length} مصروف.`);
    } else {
      const firstError = results.find((r) => !r.ok)?.error;
      toast.error('فشل الحذف', firstError || `تعذر حذف ${failedIds.length} مصروف.`);
    }
  };

  // استيراد / تصدير المصروفات (JSON)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleExport = () => {
    const data = filteredExpenses;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'expenses.json';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('المصروفات', `تم تصدير ${data.length} مصروف إلى ملف JSON`);
  };
  const importBatch = useRef(createExpenseImportBatch<{ key: string; body: string }>());
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 1_000_000) { toast.error('فشل الاستيراد', 'حجم الملف أكبر من المسموح'); return; }
    const reader = new FileReader();
    reader.onerror = () => toast.error('فشل الاستيراد', 'تعذر قراءة الملف');
    reader.onload = async () => {
      let started = false;
      try {
        const source = String(reader.result);
        const entries = importBatch.current.begin(source, sectionId || 'detergents', () => {
          const data: unknown = JSON.parse(source);
          const items: Partial<Expense>[] = Array.isArray(data) ? data : [data as Partial<Expense>];
          if (items.length > 200) throw new Error('الحد الأقصى 200 مصروف في الملف');
          if (items.some(x => !x || typeof x !== 'object' || !x.description)) throw new Error('الملف يحتوي مصروفًا بلا وصف');
          return items.map(x => {
            const cat = expenseCategories.find(c => c.name === x.category || c.id === x.category);
            const rawPm = String(x.paymentMethod || '');
            const pmEntry = Object.entries(paymentMethodLabels).find(([, label]) => label === rawPm);
            const key = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `expense-${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
            return { key, body: JSON.stringify({
              section: sectionId || 'detergents', category: cat?.name || String(x.category || 'أخرى'),
              amount: Number(x.amount) || 0, expenseDate: x.date || new Date().toISOString(),
              description: String(x.description), referenceNumber: x.reference ? String(x.reference) : undefined,
              paymentMethod: pmEntry?.[0] || (paymentMethodLabels[rawPm] ? rawPm : 'cash'),
            }) };
          });
        });
        started = true;
        const csrf = await getCsrfToken();
        if (!csrf) throw new Error('تعذر التحقق من الجلسة');
        // Sequential requests avoid flooding the local server. Uncertain outcomes
        // reuse the exact same keys and bodies when this file is retried.
        const results = [];
        for (const entry of entries) {
          try {
            const res = await fetch('/api/expenses', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf, 'idempotency-key': entry.key }, body: entry.body });
            const json = await res.json() as { success?: boolean; duplicated?: boolean; error?: string };
            results.push({ ok: res.ok && json.success === true, duplicated: json.duplicated === true, error: json.error });
          } catch { results.push({ ok: false, duplicated: false, error: 'تعذر الاتصال بالخادم' }); }
        }
        const failedCount = results.filter(r => !r.ok).length;
        const created = results.filter(r => r.ok && !r.duplicated).length;
        const repeated = results.filter(r => r.ok && r.duplicated).length;
        importBatch.current.finish(failedCount === 0); started = false;
        if (created > 0) refresh();
        if (!failedCount) toast.success('تم الاستيراد', `أضيف ${created}، واستُعيدت نتيجة ${repeated} عملية سابقة.`);
        else toast.warning('استيراد غير مكتمل', `أضيف ${created}، واستُعيد ${repeated}، وفشل ${failedCount}. أعد اختيار نفس الملف دون إغلاق الصفحة.`);
      } catch (error) {
        if (started) importBatch.current.finish(false);
        toast.error('فشل الاستيراد', error instanceof SyntaxError ? 'تأكد أنه ملف JSON صالح' : error instanceof Error ? error.message : 'تعذر الاستيراد');
      }
    };
    reader.readAsText(file);
  };

  const visibleExpenses = expenses.filter((e) => !deletedIds.has(e.id));

  const totalExpenses = visibleExpenses.reduce((sum, e) => sum + e.amount, 0);
  const expensesByCategory = expenseCategories.map((cat) => ({
    ...cat,
    total: visibleExpenses.filter((e) => e.category === cat.name).reduce((sum, e) => sum + e.amount, 0),
  }));
  const topExpenseCategory = expensesByCategory.reduce(
    (best, cat) => (cat.total > best.total ? cat : best),
    expensesByCategory[0] ?? { name: '', total: 0 }
  );

  const filteredExpenses = visibleExpenses.filter((expense) => {
    if (selectedCategory !== 'all' && expense.category !== selectedCategory) return false;
    if (paymentMethodFilter && expense.paymentMethod !== paymentMethodFilter) return false;
    if (amountFilter) {
      const a = expense.amount;
      if (amountFilter === 'lt1000' && a >= 1000) return false;
      if (amountFilter === '1to5k' && (a < 1000 || a > 5000)) return false;
      if (amountFilter === '5to15k' && (a < 5000 || a > 15000)) return false;
      if (amountFilter === 'gt15k' && a <= 15000) return false;
    }
    if (!searchQuery) return true;
    return expense.description.toLowerCase().includes(searchQuery.toLowerCase());
  }).sort((a, b) => {
    const descA = a.description.toLowerCase();
    const descB = b.description.toLowerCase();
    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();
    switch (sortBy) {
      case 'name-asc': return descA.localeCompare(descB);
      case 'name-desc': return descB.localeCompare(descA);
      case 'category': return a.category.localeCompare(b.category);
      case 'amount-asc': return a.amount - b.amount;
      case 'amount-desc': return b.amount - a.amount;
      case 'date-asc': return dateA - dateB;
      case 'date-desc': return dateB - dateA;
      default: return dateB - dateA;
    }
  });

  const expenseColumns = [
    ...(selectionMode
      ? [
{
      key: 'select',
      header: (
        <Checkbox
          bare
          checked={selectedIds.length > 0 && selectedIds.length === filteredExpenses.length}
          onChange={selectAllVisible}
          title="تحديد الكل"
        />
      ),
      render: (item: Expense) => (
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
      key: 'category',
      header: 'التصنيف',
      className: 'ops-col-sm',
render: (item: Expense) => (
        <RMStatusPill bg={sectionColor} border={`color-mix(in srgb, ${sectionColor} 72%, ${EXPV_COLORS.black})`}>
          {item.categoryIcon}
          {item.category}
        </RMStatusPill>
      ),
    },
    {
      key: 'description',
      header: 'الوصف',
      className: 'ops-col-lead',
      align: 'start',
      render: (item: Expense) => (
        <span className="font-bold">{item.description}</span>
      ),
    },
    {
      key: 'amount',
      header: 'المبلغ',
      className: 'ops-col-num',
      render: (item: Expense) => (
        <RMMoney value={item.amount} className="font-extrabold text-[color:var(--c-red-600)]" />
      ),
    },
    {
      key: 'date',
      header: 'التاريخ',
      className: 'ops-col-sm',
      render: (item: Expense) => (
        <span className="font-semibold">{formatDate(item.date)}</span>
      ),
    },
    {
      key: 'paymentMethod',
      header: 'طريقة الدفع',
      className: 'ops-col-sm',
      render: (item: Expense) => (
        <RMStatusPill bg={EXPV_COLORS.sky600} border={EXPV_COLORS.sky700}>
          {item.paymentMethod}
        </RMStatusPill>
      ),
    },
    {
      key: 'reference',
      header: 'المرجع',
      className: 'ops-col-sm',
      render: (item: Expense) => (
        <span className="font-mono text-sm rm-code text-[var(--text-muted)]">
          {item.reference || '-'}
        </span>
      ),
    },
  ];

  return (
    <div data-section="expenses" style={moduleCssVars('expenses')}>
      <FinancialPageTemplate
        title="المصروفات"
        subtitle="تسجيل ومتابعة المصروفات"
        icon={Receipt}
        color={sectionColor}
        colorLight={sectionColorLight}
        search={{ value: searchQuery, onChange: setSearchQuery }}
        searchPlaceholder="ابحث في المصروفات..."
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
            <StatCard label="إجمالي المصروفات" value={<MoneyAmount plain value={totalExpenses} />} icon={<TrendingDown size={20} />} index={0} />
            <StatCard label="عدد المصروفات" value={formatNumber(visibleExpenses.length)} icon={<Receipt size={20} />} index={1} />
            <StatCard label="متوسط المصروف" value={<MoneyAmount plain value={visibleExpenses.length ? totalExpenses / visibleExpenses.length : 0} />} icon={<FileText size={20} />} index={2} />
            <StatCard label="أعلى تصنيف" subtitle={topExpenseCategory.name} value={<MoneyAmount plain value={topExpenseCategory.total} />} icon={<Megaphone size={20} />} index={3} />
          </>
        }
        onToggleStats={() => setShowStats(!showStats)}
        filtersCardClassName="card mb-6"
        filters={
          <FilterRow>
            <Select
              label="التصنيف"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-160)]"
              value={selectedCategory}
              onChange={(v) => setSelectedCategory(v || 'all')}
              options={[
                { value: 'all', label: 'الكل' },
                ...expenseCategories.map((c) => ({ value: c.name, label: c.name })),
              ]}
            />
            <Select
              label="طريقة الدفع"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-160)]"
              value={paymentMethodFilter}
              onChange={(v) => setPaymentMethodFilter(v || '')}
              options={[
                { value: '', label: 'الكل' },
                ...Object.values(paymentMethodLabels).map((label) => ({ value: label, label })),
              ]}
            />
            <Select
              label="المبلغ"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-160)]"
              value={amountFilter}
              onChange={(v) => setAmountFilter(v || '')}
              options={[
                { value: '', label: 'الكل' },
                { value: 'lt1000', label: 'أقل من 1,000' },
                { value: '1to5k', label: 'من 1,000 إلى 5,000' },
                { value: '5to15k', label: 'من 5,000 إلى 15,000' },
                { value: 'gt15k', label: 'أكثر من 15,000' },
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
                { value: 'name-asc', label: 'الاسم (أ-ي)' },
                { value: 'name-desc', label: 'الاسم (ي-أ)' },
                { value: 'category', label: 'التصنيف' },
                { value: 'amount-asc', label: 'المبلغ (الأقل أولًا)' },
                { value: 'amount-desc', label: 'المبلغ (الأعلى أولًا)' },
              ]}
            />
            <Button variant="secondary"
              bare
              className="expv-auto-3" 
              onClick={() => {
                setSelectedCategory('all');
                setPaymentMethodFilter('');
                setAmountFilter('');
                setSortBy('date-desc');
              }}
             style={{ ['--bu-c' as string]: sectionColor }}>
              إعادة تعيين
            </Button>
          </FilterRow>
        }
        primary="إضافة مصروف"
        primaryHref={`${base}/expenses/new`}
        cardClassName="card rm-table-card"
        tableClassName="ops-table"
        columns={expenseColumns}
        data={filteredExpenses}
        keyExtractor={(item) => item.id}
        emptyMessage="لا توجد مصروفات"
        emptyIcon={<Receipt />}
        rowWrapper={({ children, item }) => (
          <TR
            className="rm-manual-row cursor-pointer"
            onClick={() => { if (!selectionMode) router.push(`${base}/expenses/${item.id}/edit`); }}
            style={selectedIds.includes(item.id) ? { background: 'var(--exp-blue-50)' } : undefined}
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

      {/* تصنيفات المصروفات — فوق الجدول مباشرة (تتحط في مكان التبويبات) */}
      <TabsDock><div className="mb-6">
        <div className="flex flex-wrap gap-3">
          <Button
            bare
            onClick={() => setSelectedCategory('all')}
            className={`bravo-chip expv-category-chip px-4 py-2 dsr-control font-bold ${selectedCategory === 'all' ? 'is-active' : ''}`}
            style={{ ['--bu-c' as string]: sectionColor }}
          >
            الكل
          </Button>
          {expenseCategories.map((cat) => (
            <Button
              bare
              key={cat.id}
              onClick={() => setSelectedCategory(cat.name)}
              className={`bravo-chip expv-category-chip px-4 py-2 dsr-control font-bold ${selectedCategory === cat.name ? 'is-active' : ''}`}
              style={{ ['--bu-c' as string]: sectionColor }}
            >
              <span className="ml-2">{cat.icon}</span>
              {cat.name}
            </Button>
          ))}
        </div>
      </div></TabsDock>

      {/* مودال تأكيد الحذف الجماعي */}
            <DeleteConfirm
        isOpen={bulkDeleteModal}
        onCancel={() => setBulkDeleteModal(false)}
        onConfirm={handleBulkDelete}
        title={`حذف ${selectedIds.length} مصروف`}
        headline={`${selectedIds.length} مصروف`}
        effect={"هؤولاء المصروفات سيتم حذفها نهائيًا."}
        warning={"الإجراء ده ما بيتترجعش."}
      >
        <div className="rm-delete-card expv-auto-4">
            {selectedIds.map((id) => {
              const ex = visibleExpenses.find((e) => e.id === id);
              if (!ex) return null;
              return (
                <div key={ex.id}  className="expv-auto-5">
  <span
            className="inline-flex items-center gap-2 px-3 py-1 dsr-chip font-bold text-sm flex-shrink-0"
            style={{
              /* كل التصنيفات بلون وحدة المصروفات.
                 التمييز بين التصنيفات بالأيقونة والاسم لا باللون. */
              background: 'color-mix(in srgb, var(--sc) 14%, var(--exp-white))',
              color: 'var(--sc)',
              border: 'var(--px-1-5) solid color-mix(in srgb, var(--sc) 35%, transparent)',
            }}
          >
            <span  className="expv-auto-1" style={{ ['--expv-dyn-1' as string]: 'var(--sc)' }}>{ex.categoryIcon}</span>
            {ex.category}
          </span>
                  <span className="expv-auto-6">
                    {ex.description}
                  </span>
                  <span className="font-mono expv-auto-7">
                    <Stable><MoneyAmount plain value={ex.amount} /></Stable>
                  </span>
                </div>
              );
            })}
        
        </div>
      </DeleteConfirm>
    </div>
  );
}
