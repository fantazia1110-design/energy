'use client';
import StatRow from '@/design/primitives/StatRow';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Warehouse,
  Plus,
  ArrowLeftRight,
  ClipboardList,
  Package,
  FlaskConical,
  MapPin,
  User,
  Phone,
  Pencil,
  Trash2,
  Eye,
  Star,
  Boxes,
  CheckCircle2,
  Send,
  Save,
  X,
} from 'lucide-react';
import SectionHeaderBar from '@/components/shell/SectionHeaderBar';
import PageTabs from '@/design/primitives/PageTabs';
import { StatCard as StatCard } from '@/design/primitives/Card';
import Modal from '@/design/primitives/overlay/Modal';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import Select from '@/design/primitives/field/Select';
import { Field as Field } from '@/design/primitives/field/Field';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';
import { InventoryTable } from '@/design/table/TablePresets';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import { useToast } from '@/design/primitives/feedback/Toast';
import { DataTable, TR, TD } from '@/design/primitives/Table';
import { TextField, Textarea, Checkbox } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { sectionHref, fetchAllListJson } from '@/lib/section-api';
import { useSearchParams } from 'next/navigation';
import { formatNumber, formatDate } from '@/lib/utils';
import { WH_COLORS } from '@/design/palette/screens/inventory';
import { CardShell } from '@/design/primitives/Card';
import { MoneyAmount } from '@/design/primitives/Text';
import EmptyState from '@/design/primitives/feedback/EmptyState';

/* ============================================================
   الأنواع
   ============================================================ */

interface WarehouseStats {
  itemsCount: number;
  totalQuantity: string;
  totalValue: string;
}

interface WarehouseRow {
  id: string;
  code: string | null;
  name: unknown;
  type: string;
  section: string | null;
  address: string | null;
  manager: string | null;
  phone: string | null;
  notes: string | null;
  isDefault: boolean;
  isActive: boolean;
  stats: WarehouseStats;
}

interface StockLine {
  id: string;
  itemType: 'raw_material' | 'product' | 'packaging';
  itemId: string;
  name: string;
  code: string;
  unit: string;
  quantity: string;
  reservedQuantity: string;
  available: string;
  minStock: string;
  location: string | null;
}

interface TransferRow {
  id: string;
  transferNumber: string;
  status: string;
  notes: string | null;
  transferredAt: string;
  fromWarehouseId: string;
  toWarehouseId: string;
  fromName: string;
  toName: string;
  linesCount: number;
}

interface StocktakeRow {
  id: string;
  stocktakeNumber: string;
  status: string;
  countDate: string;
  notes: string | null;
  warehouseId: string;
  warehouseName: string;
  linesCount: number;
}

const WAREHOUSE_TYPES = [
  { value: 'main', label: 'مستودع رئيسي' },
  { value: 'branch', label: 'مستودع فرع' },
  { value: 'raw', label: 'مواد خام' },
  { value: 'finished', label: 'منتجات تامة' },
  { value: 'transit', label: 'عبور' },
];

const MAIN_COLOR = WH_COLORS.indigo600;
const LIGHT_COLOR = WH_COLORS.indigo50;

function whTypeLabel(v: string): string {
  return WAREHOUSE_TYPES.find((t) => t.value === v)?.label ?? v;
}

function itemTypeLabel(t: string): string {
  if (t === 'raw_material') return 'مادة خام';
  if (t === 'product') return 'منتج';
  if (t === 'packaging') return 'تعبئة';
  return t;
}

function itemTypeTone(t: string): 'blue' | 'green' | 'indigo' {
  if (t === 'raw_material') return 'blue';
  if (t === 'product') return 'green';
  return 'indigo';
}

function stocktakeLabel(s: string): string {
  if (s === 'posted') return 'مُرحّل';
  if (s === 'counting') return 'قيد الجرد';
  if (s === 'cancelled') return 'ملغى';
  return 'مسودة';
}

function stocktakeTone(s: string): 'blue' | 'green' | 'red' | 'indigo' {
  if (s === 'posted') return 'green';
  if (s === 'cancelled') return 'red';
  if (s === 'counting') return 'indigo';
  return 'blue';
}

function displayName(name: unknown): string {
  if (!name) return 'بدون اسم';
  if (typeof name === 'string') return name;
  if (typeof name === 'object') {
    const n = name as { ar?: string; en?: string };
    return n.ar || n.en || 'بدون اسم';
  }
  return 'بدون اسم';
}

/* ============================================================
   الصفحة
   ============================================================ */

export default function WarehousesView({
  sectionId,
  initialTab,
  hideTabs,
}: {
  sectionId?: SectionId;
  /** التاب اللي يفتح عليه — تستخدمه صفحة المخازن الموحّدة */
  initialTab?: 'warehouses' | 'transfers' | 'stocktakes';
  /** إخفاء التابات الداخلية لما الصفحة الأب بتعرض تابات موحّدة */
  hideTabs?: boolean;
}) {
  const toast = useToast();
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const params = useSearchParams();

  const [tab, setTab] = useState<'warehouses' | 'transfers' | 'stocktakes'>(initialTab ?? 'warehouses');
  const [warehouses, setWarehouses] = useState<WarehouseRow[]>([]);
  const [transfers, setTransfers] = useState<TransferRow[]>([]);
  const [stocktakes, setStocktakes] = useState<StocktakeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showStats, setShowStats] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  /* نوافذ */
  const [editOpen, setEditOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [stocktakeOpen, setStocktakeOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WarehouseRow | null>(null);

  /* نموذج المستودع */
  const emptyForm = useMemo(
    () => ({
      id: '',
      code: '',
      nameAr: '',
      nameEn: '',
      type: 'main',
      address: '',
      manager: '',
      phone: '',
      notes: '',
      isDefault: false,
    }),
    [],
  );
  const [form, setForm] = useState(emptyForm);

  /* تفاصيل الرصيد */
  const [viewStock, setViewStock] = useState<StockLine[]>([]);
  const [viewWarehouse, setViewWarehouse] = useState<WarehouseRow | null>(null);
  const [stockLoading, setStockLoading] = useState(false);

  /* نموذج التحويل */
  const [transferFrom, setTransferFrom] = useState('');
  const [transferTo, setTransferTo] = useState('');
  const [transferNotes, setTransferNotes] = useState('');
  const [sourceStock, setSourceStock] = useState<StockLine[]>([]);
  const [transferQty, setTransferQty] = useState<Record<string, string>>({});

  /* نموذج الجرد */
  const [countWarehouse, setCountWarehouse] = useState('');
  const [countStock, setCountStock] = useState<StockLine[]>([]);
  const [counted, setCounted] = useState<Record<string, string>>({});
  const [countNotes, setCountNotes] = useState('');

  const qs = sectionId ? `?section=${sectionId}` : '';

  const loadWarehouses = useCallback(async () => {
    const res = await fetch(`/api/warehouses${qs}`, { cache: 'no-store' }).then((r) =>
      r.ok ? r.json() : null
    );
    setWarehouses((res?.data as WarehouseRow[]) || []);
  }, [qs]);

  const loadTransfers = useCallback(async () => {
    const res = await fetchAllListJson('/api/warehouses/transfers').catch(() => null);
    setTransfers((res?.data as TransferRow[]) || []);
  }, []);

  const loadStocktakes = useCallback(async () => {
    const res = await fetchAllListJson('/api/warehouses/stocktakes').catch(() => null);
    setStocktakes((res?.data as StocktakeRow[]) || []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch(`/api/warehouses${qs}`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetchAllListJson('/api/warehouses/transfers').catch(() => null),
      fetchAllListJson('/api/warehouses/stocktakes').catch(() => null),
    ]).then(([w, t, s]) => {
      if (cancelled) return;
      setWarehouses((w?.data as WarehouseRow[]) || []);
      setTransfers((t?.data as TransferRow[]) || []);
      setStocktakes((s?.data as StocktakeRow[]) || []);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [qs]);

  // جلب أصناف المستودع المصدر عند اختياره في التحويل
  useEffect(() => {
    if (!transferFrom) return;
    let cancelled = false;
    fetch(`/api/warehouses/${transferFrom}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (cancelled) return;
        setSourceStock((res?.data?.stock as StockLine[]) || []);
        setTransferQty({});
      })
      .catch(() => {
        if (!cancelled) setSourceStock([]);
      });
    return () => {
      cancelled = true;
    };
  }, [transferFrom]);

  useEffect(() => {
    if (!countWarehouse) return;
    let cancelled = false;
    fetch(`/api/warehouses/${countWarehouse}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (cancelled) return;
        const stock = (res?.data?.stock as StockLine[]) || [];
        setCountStock(stock);
        const defaults: Record<string, string> = {};
        for (const s of stock) defaults[`${s.itemType}:${s.itemId}`] = s.quantity;
        setCounted(defaults);
      })
      .catch(() => {
        if (!cancelled) setCountStock([]);
      });
    return () => {
      cancelled = true;
    };
  }, [countWarehouse]);

  const handleTransferFromChange = (v: string) => {
    setTransferFrom(v);
    setSourceStock([]);
    setTransferQty({});
  };

  const handleCountWarehouseChange = (v: string) => {
    setCountWarehouse(v);
    setCountStock([]);
    setCounted({});
  };

  const filteredWarehouses = useMemo(() => {
    return warehouses.filter((w) => {
      if (typeFilter && w.type !== typeFilter) return false;
      if (!search) return true;
      const q = search.toLowerCase();
      const name = displayName(w.name).toLowerCase();
      return name.includes(q) || (w.code ?? '').toLowerCase().includes(q) || (w.manager ?? '').toLowerCase().includes(q);
    });
  }, [warehouses, typeFilter, search]);

  /* ============================================================
     أفعال المستودع
     ============================================================ */

  const openCreate = useCallback(() => {
    setForm({ ...emptyForm });
    setEditOpen(true);
  }, [emptyForm]);

  /* ربط القائمة الجانبية بالصفحة: ?tab= يفتح التبويب، و?new=1 يفتح نموذج إضافة مستودع. */
  useEffect(() => {
    if (initialTab) return; /* التاب جاي من الصفحة الأب */
    const requestedTab = params.get('tab');
    const openFromUrl = params.get('new') === '1';
    if (!requestedTab && !openFromUrl) return;
    queueMicrotask(() => {
      if (requestedTab === 'warehouses' || requestedTab === 'transfers' || requestedTab === 'stocktakes') {
        setTab(requestedTab);
      }
      if (openFromUrl) openCreate();
    });
  }, [params, openCreate, initialTab]);

  const openEdit = (w: WarehouseRow) => {
    setForm({
      id: w.id,
      code: w.code ?? '',
      nameAr: displayName(w.name),
      nameEn: '',
      type: w.type,
      address: w.address ?? '',
      manager: w.manager ?? '',
      phone: w.phone ?? '',
      notes: w.notes ?? '',
      isDefault: w.isDefault,
    });
    setEditOpen(true);
  };

  const saveWarehouse = async () => {
    if (!form.nameAr.trim()) {
      toast.error('خطأ', 'اسم المستودع مطلوب');
      return;
    }
    const payload = {
      code: form.code.trim() || null,
      name: { ar: form.nameAr.trim(), en: form.nameEn.trim() || undefined },
      type: form.type,
      section: sectionId ?? null,
      address: form.address.trim() || null,
      manager: form.manager.trim() || null,
      phone: form.phone.trim() || null,
      notes: form.notes.trim() || null,
      isDefault: form.isDefault,
    };
    const isEdit = Boolean(form.id);
    const res = await fetch(isEdit ? `/api/warehouses/${form.id}` : '/api/warehouses', {
      method: isEdit ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then((r) => r.json().catch(() => null));
    if (res?.success) {
      toast.success('تم', isEdit ? 'تم تحديث المستودع' : 'تم إضافة المستودع');
      setEditOpen(false);
      loadWarehouses();
    } else {
      toast.error('فشل', res?.error || 'تعذر حفظ المستودع');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/warehouses/${deleteTarget.id}`, { method: 'DELETE' }).then((r) =>
      r.json().catch(() => null)
    );
    if (res?.success) {
      toast.success('تم', 'تم تعطيل المستودع');
      setDeleteTarget(null);
      loadWarehouses();
    } else {
      toast.error('فشل', res?.error || 'تعذر تعطيل المستودع');
    }
  };

  const seedStock = async (id: string) => {
    const res = await fetch(`/api/warehouses/${id}/seed`, { method: 'POST' }).then((r) =>
      r.json().catch(() => null)
    );
    if (res?.success) {
      toast.success('تم', `تم توزيع ${res.data?.assignedCount ?? 0} صنف على المستودع`);
      loadWarehouses();
    } else {
      toast.error('فشل', res?.error || 'تعذر توزيع الرصيد');
    }
  };

  const openView = async (w: WarehouseRow) => {
    setViewWarehouse(w);
    setViewStock([]);
    setViewOpen(true);
    setStockLoading(true);
    const res = await fetch(`/api/warehouses/${w.id}`, { cache: 'no-store' }).then((r) =>
      r.ok ? r.json() : null
    );
    setViewStock((res?.data?.stock as StockLine[]) || []);
    setStockLoading(false);
  };

  /* ============================================================
     التحويل
     ============================================================ */

  const openTransfer = () => {
    setTransferFrom('');
    setTransferTo('');
    setTransferNotes('');
    setSourceStock([]);
    setTransferQty({});
    setTransferOpen(true);
  };

  const submitTransfer = async () => {
    if (!transferFrom || !transferTo) {
      toast.error('خطأ', 'اختر المستودع المصدر والهدف');
      return;
    }
    if (transferFrom === transferTo) {
      toast.error('خطأ', 'لا يمكن التحويل إلى نفس المستودع');
      return;
    }
    const lines = sourceStock
      .map((s) => ({
        itemType: s.itemType,
        itemId: s.itemId,
        quantity: parseFloat(transferQty[`${s.itemType}:${s.itemId}`] || '0') || 0,
      }))
      .filter((l) => l.quantity > 0);
    if (lines.length === 0) {
      toast.error('خطأ', 'أدخل كمية أكبر من صفر لصنف واحد على الأقل');
      return;
    }
    const res = await fetch('/api/warehouses/transfers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fromWarehouseId: transferFrom,
        toWarehouseId: transferTo,
        lines,
        notes: transferNotes.trim() || null,
        section: sectionId ?? null,
      }),
    }).then((r) => r.json().catch(() => null));
    if (res?.success) {
      toast.success('تم', 'تم تنفيذ التحويل بنجاح');
      setTransferOpen(false);
      loadWarehouses();
      loadTransfers();
    } else {
      toast.error('فشل', res?.error || 'تعذر تنفيذ التحويل');
    }
  };

  /* ============================================================
     الجرد
     ============================================================ */

  const openStocktake = () => {
    setCountWarehouse('');
    setCountStock([]);
    setCounted({});
    setCountNotes('');
    setStocktakeOpen(true);
  };

  const submitStocktake = async () => {
    if (!countWarehouse) {
      toast.error('خطأ', 'اختر المستودع');
      return;
    }
    const lines = countStock.map((s) => ({
      itemType: s.itemType,
      itemId: s.itemId,
      countedQuantity: parseFloat(counted[`${s.itemType}:${s.itemId}`] ?? s.quantity) || 0,
    }));
    if (lines.length === 0) {
      toast.error('خطأ', 'لا توجد أصناف في هذا المستودع');
      return;
    }
    const res = await fetch('/api/warehouses/stocktakes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        warehouseId: countWarehouse,
        lines,
        notes: countNotes.trim() || null,
        section: sectionId ?? null,
      }),
    }).then((r) => r.json().catch(() => null));
    if (res?.success) {
      toast.success('تم', 'تم إنشاء الجرد — يمكنك ترحيله الآن');
      setStocktakeOpen(false);
      setTab('stocktakes');
      loadStocktakes();
    } else {
      toast.error('فشل', res?.error || 'تعذر إنشاء الجرد');
    }
  };

  const postStocktakeNow = async (id: string) => {
    const res = await fetch(`/api/warehouses/stocktakes/${id}/post`, { method: 'POST' }).then((r) =>
      r.json().catch(() => null)
    );
    if (res?.success) {
      toast.success('تم', 'تم ترحيل الجرد ومواءمة الأرصدة');
      loadWarehouses();
      loadStocktakes();
    } else {
      toast.error('فشل', res?.error || 'تعذر ترحيل الجرد');
    }
  };

  /* ============================================================
     الإحصائيات
     ============================================================ */

  const totals = useMemo(() => {
    const items = warehouses.reduce((s, w) => s + (w.stats?.itemsCount || 0), 0);
    const qty = warehouses.reduce((s, w) => s + (parseFloat(w.stats?.totalQuantity || '0') || 0), 0);
    const value = warehouses.reduce((s, w) => s + (parseFloat(w.stats?.totalValue || '0') || 0), 0);
    return { count: warehouses.length, items, qty, value };
  }, [warehouses]);

  /* ============================================================
     أعمدة الجداول
     ============================================================ */

  const transferColumns = [
    {
      key: 'number',
      header: 'رقم التحويل',
      render: (t: TransferRow) => <span className="font-mono font-bold">{t.transferNumber}</span>,
    },
    {
      key: 'route',
      header: 'المسار',
      render: (t: TransferRow) => (
        <span className="inline-flex items-center gap-2 text-sm">
          <span className="font-medium">{t.fromName}</span>
          <ArrowLeftRight size={14} className="text-[var(--text-muted)]" />
          <span className="font-medium">{t.toName}</span>
        </span>
      ),
    },
    { key: 'lines', header: 'الأصناف', render: (t: TransferRow) => formatNumber(t.linesCount, 0) },
    {
      key: 'date',
      header: 'التاريخ',
      render: (t: TransferRow) => <span className="text-sm">{formatDate(t.transferredAt)}</span>,
    },
    {
      key: 'status',
      header: 'الحالة',
      render: (t: TransferRow) => <StatusBadge label="مكتمل" tone="green" />,
    },
  ];

  const stocktakeColumns = [
    {
      key: 'number',
      header: 'رقم الجرد',
      render: (s: StocktakeRow) => <span className="font-mono font-bold">{s.stocktakeNumber}</span>,
    },
    {
      key: 'warehouse',
      header: 'المستودع',
      render: (s: StocktakeRow) => <span className="font-medium">{s.warehouseName}</span>,
    },
    { key: 'lines', header: 'الأصناف', render: (s: StocktakeRow) => formatNumber(s.linesCount, 0) },
    {
      key: 'date',
      header: 'التاريخ',
      render: (s: StocktakeRow) => <span className="text-sm">{formatDate(s.countDate)}</span>,
    },
    {
      key: 'status',
      header: 'الحالة',
      render: (s: StocktakeRow) => (
        <StatusBadge label={stocktakeLabel(s.status)} tone={stocktakeTone(s.status)} />
      ),
    },
    {
      key: 'actions',
      header: 'إجراءات',
      className: 'rm-col-actions',
      render: (s: StocktakeRow) =>
        s.status === 'counting' || s.status === 'draft' ? (
          <Button variant="row" bare className="wh-auto-1"  onClick={() => postStocktakeNow(s.id)} title="ترحيل الجرد" style={{ ['--wh-dyn-1' as string]: 'var(--whv-green-600)', ['--btn-c' as string]: 'var(--whv-green-600)' }}>
            <Send size={17} />
            <span>ترحيل</span>
          </Button>
        ) : (
          <span className="inline-flex items-center gap-1 text-[color:var(--c-green-600)] text-sm">
            <CheckCircle2 size={14} /> تم
          </span>
        ),
    },
  ];

  const warehouseOptions = warehouses.map((w) => ({ value: w.id, label: displayName(w.name) }));

  const primaryLabel =
    tab === 'warehouses' ? 'إضافة مستودع' : tab === 'transfers' ? 'تحويل جديد' : 'جرد جديد';
  const onPrimary = tab === 'warehouses' ? openCreate : tab === 'transfers' ? openTransfer : openStocktake;

  /* ============================================================
     العرض
     ============================================================ */

  return (
    <div data-section="warehouses" style={moduleCssVars('warehouses')}>
      <SectionHeaderBar
        title="المستودعات"
        subtitle="إدارة المستودعات والتحويلات بينها والجرد"
        icon={Warehouse}
        color={MAIN_COLOR}
        colorLight={LIGHT_COLOR}
        search={{ value: search, onChange: setSearch }}
        searchPlaceholder="البحث بالاسم أو الكود..."
        hideSearch={tab !== 'warehouses'}
        filtersOpen={showFilters}
        onToggleFilters={() => setShowFilters(!showFilters)}
        hideSelect
        hideImportExport
        extraActions={
          <HeaderActionButton
            label="المخازن"
            icon={<Boxes size={18} />}
            color={MAIN_COLOR}
            colorLight={LIGHT_COLOR}
            index={5}
            href={`${base}/inventory`}
          />
        }
        statsActive={showStats}
        onToggleStats={() => setShowStats(!showStats)}
        primary={primaryLabel}
        primaryOnClick={onPrimary}
      />

      {/* الإحصائيات */}
      {showStats && (
        <StatRow>
          <StatCard label="المستودعات" value={formatNumber(totals.count, 0)} icon={<Warehouse size={20} />} index={0} />
          <StatCard label="الأصناف" value={formatNumber(totals.items)} icon={<Boxes size={20} />} index={1} />
          <StatCard label="إجمالي الكميات" value={formatNumber(totals.qty)} icon={<Package size={20} />} index={2} />
          <StatCard label="قيمة المخزون" value={<MoneyAmount plain value={totals.value} />} icon={<FlaskConical size={20} />} index={3} />
        </StatRow>
      )}

      {/* لوحة الفلترة */}
      {showFilters && tab === 'warehouses' && (
        <CardShell className="mb-6">
          <div className="card-body">
            <div className="flex flex-wrap items-center gap-4">
              <Select
                label="نوع المستودع"
                placeholder="الكل"
                className="flex-1 min-w-[var(--p-px-180)]"
                value={typeFilter}
                onChange={(v) => setTypeFilter(v || '')}
                options={[{ value: '', label: 'الكل' }, ...WAREHOUSE_TYPES]}
              />
              <Button variant="secondary"
                bare
                
                onClick={() => {
                  setTypeFilter('');
                  setSearch('');
                }}
              >
                إعادة تعيين
              </Button>
            </div>
          </div>
        </CardShell>
      )}

      <div data-tabs-slot className="tabs-slot" />
      {/* التبويبات */}
      {!hideTabs && (
        <PageTabs
          dock={false}
          active={tab}
          onChange={(k) => setTab(k as 'warehouses' | 'transfers' | 'stocktakes')}
          tabs={[
            { key: 'warehouses', label: 'المستودعات', icon: <Warehouse size={18} /> },
            { key: 'transfers', label: 'التحويلات', icon: <ArrowLeftRight size={18} /> },
            { key: 'stocktakes', label: 'الجرد', icon: <ClipboardList size={18} /> },
          ]}
        />
      )}

      {/* ===== تبويب المستودعات ===== */}
      {tab === 'warehouses' && (
        <>
          {loading ? (
            <CardShell><div className="card-body">جارٍ التحميل...</div></CardShell>
          ) : filteredWarehouses.length === 0 ? (
            <EmptyState
              icon={<Warehouse />}
              title="لا توجد مستودعات"
              action={
                <Button variant="primary" bare className="mt-4" onClick={openCreate}>
                  <Plus size={18} /> إضافة مستودع
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredWarehouses.map((w) => (
                <div key={w.id} className="card wh-auto-2"  style={{ ['--wh-dyn-2' as string]: `var(--px-4) solid ${MAIN_COLOR}` }}>
                  <div className="card-body">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-11 h-11 dsr-control flex items-center justify-center text-[color:var(--sys-surface)] shrink-0 wh-auto-3"
                          
                         style={{ ['--wh-dyn-3' as string]: `linear-gradient(145deg, var(--whv-indigo-400), ${MAIN_COLOR})` }}>
                          <Warehouse size={22} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold flex flex-wrap items-center gap-2 [overflow-wrap:anywhere]">
                            {displayName(w.name)}
                            {w.isDefault && (
                              <span className="inline-flex items-center gap-1 text-xs text-[color:var(--c-amber-600)]">
                                <Star size={12} fill="currentColor" /> افتراضي
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-[var(--text-muted)] font-mono">{w.code || '—'}</p>
                        </div>
                      </div>
                      <StatusBadge label={whTypeLabel(w.type)} tone="indigo" />
                    </div>

                    <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                      <div>
                        <p className="text-xs text-[var(--text-muted)]">الأصناف</p>
                        <p className="font-bold">{formatNumber(w.stats?.itemsCount || 0)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[var(--text-muted)]">الكميات</p>
                        <p className="font-bold">{formatNumber(parseFloat(w.stats?.totalQuantity || '0'))}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[var(--text-muted)]">القيمة</p>
                        <p className="font-bold"><MoneyAmount plain value={parseFloat(w.stats?.totalValue || '0')} /></p>
                      </div>
                    </div>

                    {(w.manager || w.phone || w.address) && (
                      <div className="mt-3 space-y-1 text-xs text-[var(--text-muted)]">
                        {w.manager && <p className="flex items-center gap-1.5"><User size={13} /> {w.manager}</p>}
                        {w.phone && <p className="flex items-center gap-1.5"><Phone size={13} /> <span className="num-text">{w.phone}</span></p>}
                        {w.address && <p className="flex items-center gap-1.5"><MapPin size={13} /> {w.address}</p>}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2 mt-4">
                      <Button variant="row" bare className="wh-auto-4"  onClick={() => openView(w)} style={{ ['--wh-dyn-4' as string]: 'var(--whv-blue-600)', ['--btn-c' as string]: 'var(--whv-blue-600)' }}>
                        <Eye size={17} />
                        <span>الأصناف</span>
                      </Button>
                      <Button variant="row" bare className="wh-auto-5"  onClick={() => seedStock(w.id)} title="توزيع الرصيد العام الحالي على هذا المستودع" style={{ ['--wh-dyn-5' as string]: 'var(--whv-cyan-600)', ['--btn-c' as string]: 'var(--whv-cyan-600)' }}>
                        <Boxes size={17} />
                        <span>توزيع الرصيد</span>
                      </Button>
                      <Button variant="row" bare className="wh-auto-6"  onClick={() => openEdit(w)} style={{ ['--wh-dyn-6' as string]: 'var(--whv-amber-600)', ['--btn-c' as string]: 'var(--whv-amber-600)' }}>
                        <Pencil size={17} />
                        <span>تعديل</span>
                      </Button>
                      <Button variant="row" bare className="wh-auto-7"  onClick={() => setDeleteTarget(w)} style={{ ['--wh-dyn-7' as string]: 'var(--whv-red-600)', ['--btn-c' as string]: 'var(--whv-red-600)' }}>
                        <Trash2 size={17} />
                        <span>تعطيل</span>
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ===== تبويب التحويلات ===== */}
      {tab === 'transfers' && (
        <CardShell className="rm-table-card">
          <InventoryTable
            columns={transferColumns}
            data={transfers}
            keyExtractor={(t) => t.id}
            isLoading={loading}
            emptyMessage="لا توجد تحويلات بعد"
            emptyIcon={<ArrowLeftRight />}
          />
        </CardShell>
      )}

      {/* ===== تبويب الجرد ===== */}
      {tab === 'stocktakes' && (
        <CardShell className="rm-table-card">
          <InventoryTable
            columns={stocktakeColumns}
            data={stocktakes}
            keyExtractor={(s) => s.id}
            isLoading={loading}
            emptyMessage="لا توجد عمليات جرد بعد"
            emptyIcon={<ClipboardList />}
          />
        </CardShell>
      )}

      {/* ===== نافذة إضافة/تعديل مستودع ===== */}
      <Modal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        title={form.id ? 'تعديل مستودع' : 'إضافة مستودع جديد'}
  subtitle="الاسم والموقع والسعة"
        icon={Warehouse}
        size="lg"
        className="form-tinted"
        accent={{ main: MAIN_COLOR, light: WH_COLORS.indigo400, soft: WH_COLORS.indigo100 }}
        footer={
          <>
            <HeaderActionButton
              label="حفظ"
              icon={<Save size={20} />}
              color={MAIN_COLOR}
              colorLight={WH_COLORS.indigo400}
              index={0}
              onClick={saveWarehouse}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color={WH_COLORS.red600}
              colorLight={WH_COLORS.red100}
              index={1}
              onClick={() => setEditOpen(false)}
            />
          </>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="اسم المستودع" htmlFor="wh-form-name-ar" required>
            <TextField id="wh-form-name-ar" bare value={form.nameAr} onChange={(v) => setForm({ ...form, nameAr: v })} placeholder="مثال: المستودع الرئيسي" />
          </Field>
          <Field label="الاسم بالإنجليزية" htmlFor="wh-form-name-en">
            <TextField id="wh-form-name-en" bare value={form.nameEn} onChange={(v) => setForm({ ...form, nameEn: v })} placeholder="Main Warehouse" dir="ltr" />
          </Field>
          <Field label="الكود" htmlFor="wh-form-code">
            <TextField id="wh-form-code" bare value={form.code} onChange={(v) => setForm({ ...form, code: v })} placeholder="WH-001" dir="ltr" />
          </Field>
          <Field label="النوع">
            <Select
              value={form.type}
              onChange={(v) => setForm({ ...form, type: v || 'main' })}
              options={WAREHOUSE_TYPES}
            />
          </Field>
          <Field label="أمين المستودع" htmlFor="wh-form-manager">
            <TextField id="wh-form-manager" bare value={form.manager} onChange={(v) => setForm({ ...form, manager: v })} />
          </Field>
          <Field label="الهاتف" htmlFor="wh-form-phone">
            <TextField id="wh-form-phone" bare value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} dir="ltr" />
          </Field>
          <Field label="العنوان" htmlFor="wh-form-address" className="md:col-span-2">
            <TextField id="wh-form-address" bare value={form.address} onChange={(v) => setForm({ ...form, address: v })} />
          </Field>
          <Field label="ملاحظات" htmlFor="wh-form-notes" className="md:col-span-2">
            <Textarea id="wh-form-notes" bare rows={2} value={form.notes} onChange={(v) => setForm({ ...form, notes: v })} />
          </Field>
          <label className="flex items-center gap-2 md:col-span-2 cursor-pointer">
            <Checkbox bare checked={form.isDefault} onChange={(v) => setForm({ ...form, isDefault: v })} />
            <span className="text-sm">تعيين كمستودع افتراضي</span>
          </label>
        </div>
      </Modal>

      {/* ===== نافذة أصناف المستودع ===== */}
      <Modal
        isOpen={viewOpen}
        onClose={() => setViewOpen(false)}
        title={`أصناف: ${viewWarehouse ? displayName(viewWarehouse.name) : ''}`}
        subtitle="الأصناف والأرقام وتوافرها"
        icon={Boxes}
        size="full"
        className="form-tinted"
        accent={{ main: MAIN_COLOR, light: WH_COLORS.indigo400, soft: WH_COLORS.indigo100 }}
      >
        <DataTable
          variant="plain"
          wrapperClassName="table-container"
          data={stockLoading ? [] : viewStock}
          keyExtractor={(s) => s.id}
          emptyRow={
            stockLoading ? (
              <TR><TD colSpan={6}>جارٍ التحميل...</TD></TR>
            ) : (
              <TR><TD colSpan={6} className="text-center">لا توجد أصناف في هذا المستودع</TD></TR>
            )
          }
          columns={[
            {
              key: 'name',
              header: 'الصنف',
              render: (s) => (
                <>
                  <span className="font-medium">{s.name}</span>
                  <span className="block text-xs text-[var(--text-muted)] font-mono">{s.code}</span>
                </>
              ),
            },
            { key: 'type', header: 'النوع', render: (s) => <StatusBadge label={itemTypeLabel(s.itemType)} tone={itemTypeTone(s.itemType)} /> },
            { key: 'quantity', header: 'الكمية', className: 'font-bold', render: (s) => <span className="rm-measure-cell"><span className="num-text">{formatNumber(parseFloat(s.quantity))}</span><span className="unit-badge">{s.unit}</span></span> },
            { key: 'reserved', header: 'المحجوز', render: (s) => <span className="rm-measure-cell"><span className="num-text">{formatNumber(parseFloat(s.reservedQuantity))}</span><span className="unit-badge">{s.unit}</span></span> },
            { key: 'available', header: 'المتاح', render: (s) => <span className="rm-measure-cell"><span className="num-text">{formatNumber(parseFloat(s.available))}</span><span className="unit-badge">{s.unit}</span></span> },
            { key: 'location', header: 'الموقع', render: (s) => s.location || '—' },
          ]}
        />
      </Modal>

      {/* ===== نافذة التحويل ===== */}
      <Modal
        isOpen={transferOpen}
        onClose={() => setTransferOpen(false)}
        title="تحويل بين المستودعات"
        subtitle="نقل الأصناف والأرقام والمواقع"
        icon={ArrowLeftRight}
        size="full"
        className="form-tinted"
        accent={{ main: MAIN_COLOR, light: WH_COLORS.indigo400, soft: WH_COLORS.indigo100 }}
        footer={
          <>
            <HeaderActionButton
              label="تنفيذ التحويل"
              icon={<ArrowLeftRight size={20} />}
              color={MAIN_COLOR}
              colorLight={WH_COLORS.indigo400}
              index={0}
              onClick={submitTransfer}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color={WH_COLORS.red600}
              colorLight={WH_COLORS.red100}
              index={1}
              onClick={() => setTransferOpen(false)}
            />
          </>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <Field label="من مستودع" required>
            <Select value={transferFrom} onChange={handleTransferFromChange} placeholder="اختر المستودع المصدر" options={warehouseOptions} searchable />
          </Field>
          <Field label="إلى مستودع" required>
            <Select value={transferTo} onChange={setTransferTo} placeholder="اختر المستودع الهدف" options={warehouseOptions} searchable />
          </Field>
        </div>

        {transferFrom && (
          <DataTable
            variant="plain"
            wrapperClassName="table-container mb-4"
            data={sourceStock}
            keyExtractor={(s) => s.id}
            emptyRow={<TR><TD colSpan={4} className="text-center">لا توجد أصناف في المستودع المصدر</TD></TR>}
            columns={[
              {
                key: 'name',
                header: 'الصنف',
                render: (s) => (
                  <>
                    <span className="font-medium">{s.name}</span>
                    <span className="block text-xs text-[var(--text-muted)] font-mono">{s.code}</span>
                  </>
                ),
              },
              { key: 'type', header: 'النوع', render: (s) => <StatusBadge label={itemTypeLabel(s.itemType)} tone={itemTypeTone(s.itemType)} /> },
              { key: 'available', header: 'المتاح', render: (s) => <span className="rm-measure-cell"><span className="num-text">{formatNumber(parseFloat(s.available))}</span><span className="unit-badge">{s.unit}</span></span> },
              {
                key: 'transferQty',
                header: 'كمية التحويل',
                render: (s) => {
                  const key = `${s.itemType}:${s.itemId}`;
                  return (
                    <TextField
                      bare
                      className="max-w-[var(--p-px-140)]"
                      type="number"
                      value={transferQty[key] ?? ''}
                      onChange={(v) => setTransferQty({ ...transferQty, [key]: v })}
                    />
                  );
                },
              },
            ]}
          />
        )}

        <Field label="ملاحظات">
          <TextField bare value={transferNotes} onChange={setTransferNotes} />
        </Field>
      </Modal>

      {/* ===== نافذة الجرد ===== */}
      <Modal
        isOpen={stocktakeOpen}
        onClose={() => setStocktakeOpen(false)}
        title="جرد مستودع"
        subtitle="العد الفعلي مقابل رصيد النظام"
        icon={ClipboardList}
        size="full"
        className="form-tinted"
        accent={{ main: MAIN_COLOR, light: WH_COLORS.indigo400, soft: WH_COLORS.indigo100 }}
        footer={
          <>
            <HeaderActionButton
              label="إنشاء الجرد"
              icon={<ClipboardList size={20} />}
              color={MAIN_COLOR}
              colorLight={WH_COLORS.indigo400}
              index={0}
              onClick={submitStocktake}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color={WH_COLORS.red600}
              colorLight={WH_COLORS.red100}
              index={1}
              onClick={() => setStocktakeOpen(false)}
            />
          </>
        }
      >
        <div className="mb-4">
          <Field label="المستودع" required>
            <Select value={countWarehouse} onChange={handleCountWarehouseChange} placeholder="اختر المستودع" options={warehouseOptions} searchable />
          </Field>
        </div>

        {countWarehouse && (
          <DataTable
            variant="plain"
            wrapperClassName="table-container mb-4"
            data={countStock}
            keyExtractor={(s) => s.id}
            emptyRow={<TR><TD colSpan={5} className="text-center">لا توجد أصناف في هذا المستودع</TD></TR>}
            columns={[
              {
                key: 'name',
                header: 'الصنف',
                render: (s) => (
                  <>
                    <span className="font-medium">{s.name}</span>
                    <span className="block text-xs text-[var(--text-muted)] font-mono">{s.code}</span>
                  </>
                ),
              },
              { key: 'type', header: 'النوع', render: (s) => <StatusBadge label={itemTypeLabel(s.itemType)} tone={itemTypeTone(s.itemType)} /> },
              { key: 'system', header: 'الرصيد الدفتري', render: (s) => <span className="rm-measure-cell"><span className="num-text">{formatNumber(parseFloat(s.quantity) || 0)}</span><span className="unit-badge">{s.unit}</span></span> },
              {
                key: 'counted',
                header: 'الكمية المجرودة',
                render: (s) => {
                  const key = `${s.itemType}:${s.itemId}`;
                  return (
                    <TextField
                      bare
                      className="max-w-[var(--p-px-140)]"
                      type="number"
                      value={counted[key] ?? s.quantity}
                      onChange={(v) => setCounted({ ...counted, [key]: v })}
                    />
                  );
                },
              },
              {
                key: 'diff',
                header: 'الفرق',
                render: (s) => {
                  const key = `${s.itemType}:${s.itemId}`;
                  const system = parseFloat(s.quantity) || 0;
                  const countedVal = parseFloat(counted[key] ?? s.quantity);
                  const diff = (Number.isNaN(countedVal) ? 0 : countedVal) - system;
                  return (
                    <span className={diff === 0 ? '' : diff > 0 ? 'text-[color:var(--c-green-600)] font-bold' : 'text-[color:var(--c-red-600)] font-bold'}>
                      {diff > 0 ? '+' : ''}{formatNumber(diff)}
                    </span>
                  );
                },
              },
            ]}
          />
        )}

        <Field label="ملاحظات">
          <TextField bare value={countNotes} onChange={setCountNotes} />
        </Field>
      </Modal>

      {/* ===== تأكيد تعطيل المستودع ===== */}
      <DeleteConfirm
        isOpen={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="تعطيل المستودع"
        headline={deleteTarget ? displayName(deleteTarget.name) : ''}
        confirmLabel="تعطيل المستودع"
        cancelLabel="رجوع"
        effect="لن يظهر المستودع في القوائم بعد التعطيل."
        warning="الأرصدة والحركات المرتبطة به ستبقى محفوظة."
      >
        <div  className="wh-auto-8" style={{ ['--wh-dyn-8' as string]: 'var(--whv-slate-600)' }}>
          هل تريد تعطيل هذا المستودع؟
        </div>
      </DeleteConfirm>
    </div>
  );
}
