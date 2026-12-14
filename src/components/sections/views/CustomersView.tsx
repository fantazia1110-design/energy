'use client';
import { detailSurface } from '@/lib/detail-surface';
import { useRouter } from 'next/navigation';
import { ButtonLink } from '@/design/primitives/Button';
import { BlockRenderer } from '@/design/blocks';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';

import ListPageTemplate from '@/components/templates/ListPageTemplate';
import NumberField from '@/design/primitives/field/NumberField';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import Modal from '@/design/primitives/overlay/Modal';
import { Field as Field } from '@/design/primitives/field/Field';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import { useToast } from '@/design/primitives/feedback/Toast';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import { t, getLocalizedName } from '@/lib/localization';
import { formatCurrency, formatNumber, formatDigits } from '@/lib/utils';
import { useSectionList } from '@/lib/use-section-list';
import { downloadJson } from '@/lib/download-file';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import {
  AlertTriangle,
  CreditCard,
  Edit,
  Eye,
  FileText,
  Mail,
  MapPin,
  Phone,
  Save,
  User,
  Users,
  Trash2,
  X,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Select from '@/design/primitives/field/Select';
import { TextField, Checkbox, FileInput } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { CurrencyBadge as CurrencyBadge } from '@/design/primitives/Badge';
import { RMMoney } from '@/design/primitives/Text';
import { RMCode } from '@/design/primitives/Table';
import Stable from '@/design/primitives/StableSpan';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { CUS_COLORS } from '@/design/palette/screens/customers';
import { FilterRow } from '@/design/primitives/FilterBar';

interface Customer {
  id: string;
  code: string;
  name: { ar: string };
  phone: string;
  email?: string;
  address?: string;
  creditLimit: string;
  balance: string;
  totalPurchases: string;
  totalPayments: string;
  isActive: boolean;
}

function mapApiCustomer(c: Record<string, unknown>): Customer {
  return {
    id: String(c.id),
    code: (c.code as string) || '',
    name: (c.name as Customer['name']) || { ar: 'بدون اسم' },
    phone: (c.phone as string) || '',
    email: (c.email as string) || undefined,
    address: (c.address as string) || undefined,
    creditLimit: (c.creditLimit as string) || '0',
    balance: (c.balance as string) || '0',
    totalPurchases: (c.totalPurchases as string) || '0',
    totalPayments: (c.totalPayments as string) || '0',
    isActive: (c.isActive as boolean) ?? true,
  };
}

export default function CustomersView({ sectionId }: { sectionId?: SectionId }) {
  const router = useRouter();
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const { data: fetchedCustomers, loading } = useSectionList<Record<string, unknown>>(
    '/api/customers',
    sectionId
  );

  const toast = useToast();

  const apiCustomers = useMemo<Customer[]>(() => {
    return fetchedCustomers.map(mapApiCustomer);
  }, [fetchedCustomers]);

  const [addedCustomers, setAddedCustomers] = useState<Customer[]>([]);

  const customers = useMemo<Customer[]>(
    () => [...apiCustomers, ...addedCustomers],
    [apiCustomers, addedCustomers]
  );

  const [localDeletable, setLocalDeletable] = useState<Set<string> | null>(null);

  const displayCustomers = useMemo(() =>
    localDeletable ? customers.filter((c) => !localDeletable.has(c.id)) : customers,
    [customers, localDeletable]
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [debtFilter, setDebtFilter] = useState('');
  const [sortBy, setSortBy] = useState('name-asc');
  const [showFilters, setShowFilters] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    nameAr: '',
    phone: '',
    email: '',
    address: '',
    creditLimit: '',
    notes: '',
  });

  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteModal, setBulkDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const [deleting, setDeleting] = useState(false);

  /* ربط القائمة الجانبية: /customers?new=1 يفتح نافذة إضافة عميل مباشرة. */
  const params = useSearchParams();
  useEffect(() => {
    if (params.get('new') === '1') queueMicrotask(() => setShowAddModal(true));
  }, [params]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const selectAllVisible = () => {
    setSelectedIds((prev) =>
      prev.length === filteredCustomers.length
        ? []
        : filteredCustomers.map((c) => c.id)
    );
  };

  const deleteCustomers = async (ids: string[]) => {
    if (deleting || !ids.length) return;
    setDeleting(true);
    const removed: string[] = [];
    try {
      for (const id of ids) {
        const response = await fetch(`/api/customers/${encodeURIComponent(id)}`, { method: 'DELETE' });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.error || 'تعذر حذف العميل');
        removed.push(id);
      }
      setDeleteTarget(null);
      setBulkDeleteModal(false);
      setSelectionMode(false);
      toast.success('تم الحذف', 'تم إلغاء تفعيل العميل مع الاحتفاظ بالفواتير والحركات.');
    } catch (error) {
      toast.error('تعذر إتمام الحذف', error instanceof Error ? error.message : 'حاول مرة أخرى.');
    } finally {
      if (removed.length) {
        setLocalDeletable(prev => new Set([...(prev ?? []), ...removed]));
        setSelectedIds(prev => prev.filter(id => !removed.includes(id)));
      }
      setDeleting(false);
    }
  };
  const handleBulkDelete = () => { void deleteCustomers([...selectedIds]); };


  // استيراد / تصدير العملاء (JSON)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleExport = () => {
    downloadJson(filteredCustomers, 'customers.json');
    toast.success('العملاء', `تم تصدير ${filteredCustomers.length} عميل إلى ملف JSON`);
  };
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        const items: Partial<Customer>[] = Array.isArray(data) ? data : [data];
        const existing = new Set(customers.map((c) => c.id));
        const incoming: Customer[] = items
          .filter((c) => c && c.name && !existing.has(String(c.id ?? '')))
          .map((c, i) => ({
            id: c.id ? String(c.id) : `imp-${Date.now()}-${i}`,
            code: c.code || `CUS-IMP-${i + 1}`,
            name: typeof c.name === 'object' && c.name ? c.name : { ar: String(c.name || 'عميل مستورد') },
            phone: c.phone || '',
            email: c.email || undefined,
            address: c.address || undefined,
            creditLimit: c.creditLimit || '0',
            balance: c.balance || '0',
            totalPurchases: c.totalPurchases || '0',
            totalPayments: c.totalPayments || '0',
            isActive: c.isActive ?? true,
          }));
        if (incoming.length === 0) {
          toast.error('فشل الاستيراد', 'لا توجد عملاء جدد أو ملف غير صالح');
          return;
        }
        setAddedCustomers((prev) => [...prev, ...incoming]);
        toast.success('العملاء', `تم استيراد ${incoming.length} عميل بنجاح`);
      } catch {
        toast.error('فشل الاستيراد', 'تأكد أنه ملف JSON صالح');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const totalCustomers = displayCustomers.length;
  const totalDebt = displayCustomers.reduce((sum, c) => sum + parseFloat(c.balance), 0);
  const totalPurchases = displayCustomers.reduce((sum, c) => sum + parseFloat(c.totalPurchases), 0);

  const filteredCustomers = displayCustomers.filter((customer) => {
    if (activeFilter === 'active' && !customer.isActive) return false;
    if (activeFilter === 'inactive' && customer.isActive) return false;
    const hasDebt = parseFloat(customer.balance) > 0;
    if (debtFilter === 'debt' && !hasDebt) return false;
    if (debtFilter === 'clean' && hasDebt) return false;
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      getLocalizedName(customer.name).toLowerCase().includes(query) ||
      customer.code.toLowerCase().includes(query) ||
      customer.phone.includes(query)
    );
  }).sort((a, b) => {
    const nameA = getLocalizedName(a.name).toLowerCase();
    const nameB = getLocalizedName(b.name).toLowerCase();
    switch (sortBy) {
      case 'name-desc': return nameB.localeCompare(nameA);
      case 'code': return a.code.localeCompare(b.code);
      case 'debt-desc': return parseFloat(b.balance) - parseFloat(a.balance);
      case 'debt-asc': return parseFloat(a.balance) - parseFloat(b.balance);
      case 'purchases-desc': return parseFloat(b.totalPurchases) - parseFloat(a.totalPurchases);
      default: return nameA.localeCompare(nameB);
    }
  });

  const tableColumns = [

    {
      key: 'code',
      header: 'الكود',
      align: 'start',
      render: (item: Customer) => (
        <RMCode>{formatDigits(item.code)}</RMCode>
      ),
    },
    {
      key: 'name',
      header: 'اسم العميل',
      align: 'start',
      render: (item: Customer) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 dsr-pill bg-[color:var(--c-blue-100)] text-[color:var(--c-blue-600)] flex items-center justify-center font-bold">
            {getLocalizedName(item.name).charAt(0)}
          </div>
          <div>
            <p className="font-medium">{getLocalizedName(item.name)}</p>
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] whitespace-nowrap">
              <Phone size={12} />
              <span className="num-text">{formatDigits(item.phone)}</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'address',
      header: 'العنوان',
      align: 'start',
      render: (item: Customer) => (
        <span className="text-sm text-[var(--text-secondary)]">
          {item.address || '-'}
        </span>
      ),
    },
    {
      key: 'totalPurchases',
      header: 'إجمالي المشتريات',
      render: (item: Customer) => (
        <RMMoney value={item.totalPurchases} className="font-medium" />
      ),
    },
    {
      key: 'balance',
      header: 'المديونية',
      render: (item: Customer) => {
        const balance = parseFloat(item.balance);
        return (
          <RMMoney value={balance} className={`font-medium ${balance > 0 ? 'text-[color:var(--c-red-600)]' : 'text-[color:var(--c-green-600)]'}`} />
        );
      },
    },
    {
      key: 'creditLimit',
      header: 'الحد الائتماني',
      render: (item: Customer) => (
        <div>
          <RMMoney value={item.creditLimit} className="font-medium" />
          <div className="progress-bar mt-1 h-1">
            <div
              className={`progress-fill ${
                parseFloat(item.balance) > parseFloat(item.creditLimit) * 0.8
                  ? 'bg-[color:var(--c-red-500)]'
                  : parseFloat(item.balance) > parseFloat(item.creditLimit) * 0.5
                  ? 'bg-[color:var(--c-orange-500)]'
                  : 'bg-[color:var(--c-green-500)]'
              } cus-auto-1`}

             style={{ ['--cus-dyn-1' as string]: `${Math.min(
                  (parseFloat(item.balance) / parseFloat(item.creditLimit)) * 100,
                  100
                )}%` }} />
          </div>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'الإجراءات',
      className: 'rm-col-actions',
      render: (item: Customer) => (
        <div className="flex items-center justify-center gap-2">

          <ButtonLink variant="row"
            href={`${base}/customers/${item.id}/statement`}
            className="cus-auto-3 customer-action customer-action--statement"

            title="كشف الحساب"
           style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}>
            <FileText size={17} />
            <span>كشف</span>
          </ButtonLink>
          <ButtonLink variant="row"
            href={`${base}/customers/${item.id}/payment`}
            className="cus-auto-4 customer-action customer-action--payment"

            title="إضافة دفعة"
           style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}>
            <CreditCard size={17} />
            <span>دفعة</span>
          </ButtonLink>
          <ButtonLink variant="row"
            href={`${base}/customers/${item.id}/edit`}
            className="cus-auto-5 customer-action customer-action--edit"

            title="تعديل"
           style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}>
            <Edit size={17} />
            <span>تعديل</span>
          </ButtonLink>
          <Button bare variant="row" type="button" title="حذف" ariaLabel={`حذف ${getLocalizedName(item.name)}`}
            className="customer-action customer-action--delete" onClick={() => setDeleteTarget(item)}>
            <Trash2 size={17} /><span>حذف</span>
          </Button>
        </div>
      ),
    },
  ];

  const selectColumn = {
    key: 'select',
    header: (
      <Checkbox
        bare
        checked={selectedIds.length > 0 && selectedIds.length === filteredCustomers.length}
        onChange={selectAllVisible}
        title="تحديد الكل"
      />
    ),
    render: (item: Customer) => (
      <Checkbox
        bare
        checked={selectedIds.includes(item.id)}
        onChange={() => { if (selectionMode) toggleSelect(item.id); }}
        onClick={(e) => e.stopPropagation()}
        title="تحديد"
      />
    ),
    className: 'w-12 text-center',
  };
  if (selectionMode) {
    (tableColumns as unknown[]).unshift(selectColumn);
  }

  const handleAddCustomer = () => {
    const newCustomer: Customer = {
      id: `${Date.now()}`,
      code: `CUS-${String(customers.length + 1).padStart(3, '0')}`,
      name: { ar: formData.nameAr },
      phone: formData.phone,
      email: formData.email || undefined,
      address: formData.address || undefined,
      creditLimit: formData.creditLimit || '0',
      balance: '0',
      totalPurchases: '0',
      totalPayments: '0',
      isActive: true,
    };
    setAddedCustomers([...addedCustomers, newCustomer]);
    setShowAddModal(false);
    setFormData({ nameAr: '', phone: '', email: '', address: '', creditLimit: '', notes: '' });
  };

  // ألوان القسم - موحد مع نمط المواد الخام
  const sectionColor = CUS_COLORS.sky500;
  const sectionColorLight = CUS_COLORS.sky100;

  return (
    <div data-section="customers" style={moduleCssVars('customers')}>
      <ListPageTemplate
        title={t('customers.title')}
        subtitle="إدارة بيانات العملاء والمديونيات"
        icon={Users}
        color={sectionColor}
        colorLight={sectionColorLight}
        search={{ value: searchQuery, onChange: setSearchQuery }}
        searchPlaceholder="البحث بالاسم، الكود، رقم الهاتف..."
        filtersOpen={showFilters}
        onToggleFilters={() => setShowFilters(!showFilters)}
        selectAction={
          <BlockRenderer
            id="list-selection-actions"
            slot="select"
            variant="bulk-in-select"
            selectionMode={selectionMode}
            selectedCount={selectedIds.length}
            color={sectionColor}
            colorLight={sectionColorLight}
            indexBase={0}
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
            variant="bulk-in-select"
            selectionMode={selectionMode}
            selectedCount={selectedIds.length}
            color={sectionColor}
            colorLight={sectionColorLight}
            indexBase={0}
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
              { label: 'إجمالي العملاء', value: formatNumber(totalCustomers), icon: <Users size={20} /> },
              { label: 'إجمالي المبيعات', value: <MoneyAmount plain value={totalPurchases} />, icon: <CreditCard size={20} /> },
              { label: 'إجمالي المديونيات', value: <MoneyAmount plain value={totalDebt} />, icon: <CreditCard size={20} /> },
              { label: 'عملاء لديهم مديونية', value: formatNumber(displayCustomers.filter((c) => parseFloat(c.balance) > 0).length), icon: <Users size={20} /> },
            ].map((s, i) => (
              <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} index={i} />
            ))}
          </>
        }
        onToggleStats={() => setShowStats(!showStats)}
        filtersCardClassName="card mb-6"
        filters={
          <FilterRow>
            <Select
              label="الحالة"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-160)]"
              value={activeFilter}
              onChange={(v) => setActiveFilter(v || '')}
              options={[
                { value: '', label: 'الكل' },
                { value: 'active', label: 'نشط' },
                { value: 'inactive', label: 'غير نشط' },
              ]}
            />
            <Select
              label="المديونية"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-160)]"
              value={debtFilter}
              onChange={(v) => setDebtFilter(v || '')}
              options={[
                { value: '', label: 'الكل' },
                { value: 'debt', label: 'لديه مديونية' },
                { value: 'clean', label: 'بدون مديونية' },
              ]}
            />
            <Select
              label="ترتيب حسب"
              placeholder="الاسم (أ-ي)"
              className="flex-1 min-w-[var(--p-px-170)]"
              value={sortBy}
              onChange={(v) => setSortBy(v || 'name-asc')}
              options={[
                { value: 'name-asc', label: 'الاسم (أ-ي)' },
                { value: 'name-desc', label: 'الاسم (ي-أ)' },
                { value: 'code', label: 'الكود' },
                { value: 'debt-desc', label: 'المديونية (الأعلى أولًا)' },
                { value: 'debt-asc', label: 'المديونية (الأقل أولًا)' },
                { value: 'purchases-desc', label: 'المشتريات (الأعلى أولًا)' },
              ]}
            />
            <Button variant="secondary"
              bare
              className="cus-auto-6"
              onClick={() => {
                setActiveFilter('');
                setDebtFilter('');
                setSortBy('name-asc');
              }}
            >
              إعادة تعيين
            </Button>
          </FilterRow>
        }
        primary={t('customers.add_new')}
        primaryOnClick={() => setShowAddModal(true)}
        cardClassName="card rm-table-card"
        columns={tableColumns}
        onRowClick={(item) => router.push(`${base}/customers/${item.id}`)}
        data={filteredCustomers}
        keyExtractor={(item) => item.id}
        isLoading={loading}
        emptyMessage="لا يوجد عملاء"
        emptyIcon={<Users />}
      />
      <FileInput
        accept="application/json,.json"
        inputRef={fileInputRef}
        onChange={handleImport}
      />

      {/* مودال إضافة عميل */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title={t('customers.add_new')}
        subtitle="بيانات العميل الأساسية"
        icon={Users}
        size="lg"
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton
              label="حفظ"
              icon={<Save size={20} />}
              color={sectionColor}
              colorLight={sectionColorLight}
              index={0}
              onClick={handleAddCustomer}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color={CUS_COLORS.red600}
              colorLight={CUS_COLORS.red100}
              index={1}
              onClick={() => setShowAddModal(false)}
            />
          </>
        }
      >
        <div className="grid grid-cols-2 gap-x-6 gap-y-5">
          <Field label={<><FieldIcon><User size={15} /></FieldIcon>اسم العميل</>} required htmlFor="fld-customersview-1" className="col-span-2">
            <TextField bare id="fld-customersview-1"
              type="text"
              placeholder="اسم العميل أو الشركة"
              value={formData.nameAr}
              onChange={(v) => setFormData({ ...formData, nameAr: v })}
            />
          </Field>
          <Field label={<><FieldIcon><Phone size={15} /></FieldIcon>رقم الهاتف</>} required htmlFor="fld-customersview-2">
            <TextField bare id="fld-customersview-2"
              type="tel"
              placeholder="01xxxxxxxxx"
              value={formData.phone}
              onChange={(v) => setFormData({ ...formData, phone: v })}
            />
          </Field>
          <Field label={<><FieldIcon><Mail size={15} /></FieldIcon>البريد الإلكتروني</>} htmlFor="fld-customersview-3">
            <TextField bare id="fld-customersview-3"
              type="email"
              placeholder="example@email.com"
              value={formData.email}
              onChange={(v) => setFormData({ ...formData, email: v })}
            />
          </Field>
          <Field label={<><FieldIcon><MapPin size={15} /></FieldIcon>العنوان</>} htmlFor="fld-customersview-4" className="col-span-2">
            <TextField bare id="fld-customersview-4"
              type="text"
              placeholder="المدينة - المنطقة"
              value={formData.address}
              onChange={(v) => setFormData({ ...formData, address: v })}
            />
          </Field>
          <Field label={<><FieldIcon><CreditCard size={15} /></FieldIcon>الحد الائتماني</>} htmlFor="fld-customersview-5">
            <NumberField
              id="fld-customersview-5"
              placeholder="0"
              value={formData.creditLimit}
              onChange={(v) => setFormData({ ...formData, creditLimit: v })}
            />
          </Field>
          <Field label={<><FieldIcon><FileText size={15} /></FieldIcon>ملاحظات</>} htmlFor="fld-customersview-6">
            <TextField bare id="fld-customersview-6"
              type="text"
              placeholder="ملاحظات إضافية"
              value={formData.notes}
              onChange={(v) => setFormData({ ...formData, notes: v })}
            />
          </Field>
        </div>
      </Modal>

      <DeleteConfirm
        isOpen={!!deleteTarget}
        title="حذف العميل"
        headline={deleteTarget ? `إلغاء تفعيل «${getLocalizedName(deleteTarget.name)}»` : ''}
        effect="سيختفي العميل من القائمة النشطة مع الاحتفاظ بفواتيره وحركاته المالية."
        warning="هذا الإجراء يلغي تفعيل العميل ولا يحذف سجلاته المالية."
        confirmLabel="تأكيد حذف العميل"
        deleting={deleting}
        onCancel={() => { if (!deleting) setDeleteTarget(null); }}
        onConfirm={() => { if (deleteTarget) void deleteCustomers([deleteTarget.id]); }}
      />
      {/* مودال تأكيد الحذف الجماعي */}
            <DeleteConfirm
        isOpen={bulkDeleteModal}
        onCancel={() => { if (!deleting) setBulkDeleteModal(false); }}
        deleting={deleting}
        onConfirm={handleBulkDelete}
        title={`حذف ${selectedIds.length} عميل`}
        headline={`${selectedIds.length} عميل`}
        effect="سيتم إلغاء تفعيل العملاء المحددين مع الاحتفاظ بفواتيرهم وحركاتهم المالية."
        warning="لا يتم حذف السجلات المالية."
        confirmLabel="تأكيد حذف العملاء"
      >
        <div className="rm-delete-card cus-auto-7" >
            {customers.filter((c) => selectedIds.includes(c.id)).map((c) => (
              <div key={c.id}  className="cus-auto-8">
                <div  className="cus-auto-9">
                  <Users size={26} color={CUS_COLORS.red600} />
                </div>
                <div  className="cus-auto-10">
                  <p  className="cus-auto-11">{getLocalizedName(c.name)}</p>
                  <p className="font-mono cus-auto-12"  lang="en" dir="ltr" style={{ ['--cus-dyn-2' as string]: 'inline-block' }}>{c.code}</p>
                </div>
              </div>
            ))}

        </div>
      </DeleteConfirm>
    </div>
  );
}
