'use client';
import { BlockRenderer } from '@/design/blocks';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';

import React, { useEffect, useRef, useState } from 'react';
import {
  Search,
  BarChart3,
  Warehouse,
  Package,
  FlaskConical,
  AlertTriangle,
  Plus,
  X,
  Filter,
  History,
} from 'lucide-react';
import { t } from '@/lib/localization';
import { downloadJson } from '@/lib/download-file';
import { formatCurrency, formatNumber, formatDigits, formatDateTime } from '@/lib/utils';
import { getLocalizedName } from '@/lib/localization';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { InventoryPageTemplate } from '@/components/templates/DomainTemplates';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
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
import { IV_COLORS } from '@/design/iv-palette';

interface InventoryItem {
  id: string;
  type: 'raw_material' | 'product' | 'packaging';
  code: string;
  name: string;
  currentQuantity: number;
  reservedQuantity: number;
  minStock: number;
  unit: string;
  unitPrice: number;
  totalValue: number;
  lastMovement?: {
    type: 'in' | 'out';
    quantity: number;
    date: string;
  };
}

type MovementRow = Record<string, unknown>;

/** أحدث حركة لكل صنف — API بيرجّع الحركات مرتّبة تنازليًا حسب التاريخ. */
function buildLastMovementMap(
  rows: MovementRow[]
): Map<string, NonNullable<InventoryItem['lastMovement']>> {
  const map = new Map<string, NonNullable<InventoryItem['lastMovement']>>();
  for (const row of rows) {
    const createdAt = row.createdAt ? String(row.createdAt) : '';
    if (!createdAt) continue;
    const key = `${String(row.itemType ?? '')}:${String(row.itemId ?? '')}`;
    if (map.has(key)) continue;
    const before = Number(row.quantityBefore ?? 0);
    const after = Number(row.quantityAfter ?? 0);
    map.set(key, {
      type: after >= before ? 'in' : 'out',
      quantity: Number(row.quantity ?? 0) || 0,
      date: createdAt,
    });
  }
  return map;
}

// بيانات تجريبية
const sampleInventory: InventoryItem[] = [];

/** شارة حالة مخزون — من الملف الموحد rm-table (نفس StatusBadge في الخامات). */
function StockStatusPill({ available, minStock }: { available: number; minStock: number }) {
  const label = available <= 0 ? 'نفذ المخزون' : available <= minStock ? 'مخزون منخفض' : 'متوفر';
  const active =
    available <= 0
      ? { bg: IV_COLORS.red600, border: IV_COLORS.red700 }
      : available <= minStock
        ? { bg: IV_COLORS.amber500, border: IV_COLORS.amber600 }
        : { bg: IV_COLORS.green600, border: IV_COLORS.green700 };
  return (
    <RMStatusPill bg={active.bg} border={active.border}>
      {label}
    </RMStatusPill>
  );
}

/** صفحة المخزون - تعمل داخل نطاق أي قسم */
export default function InventoryView({ sectionId }: { sectionId?: SectionId }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const [localInventory, setLocalInventory] = useState<InventoryItem[] | null>(null);
  const [fetched, setFetched] = useState<InventoryItem[] | null>(null);
  const inventory = localInventory ?? fetched ?? sampleInventory;
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [stockFilter, setStockFilter] = useState('');
  const [sortBy, setSortBy] = useState('name-asc');
  const [showFilters, setShowFilters] = useState(false);
  const [showStats, setShowStats] = useState(false);

  // التحديد المتعدد والحذف الجماعي
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteModal, setBulkDeleteModal] = useState(false);
  const toast = useToast();

  // جلب المخزون الحقيقي: المواد الخام + المنتجات من قاعدة البيانات
  useEffect(() => {
    let cancelled = false;
    const qs = sectionId ? `?section=${sectionId}` : '';
    Promise.all([
      fetch(`/api/raw-materials${qs}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
      fetch(`/api/products${qs}`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
      fetch('/api/inventory/movements?limit=500', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
    ]).then(([rmRes, prRes, mvRes]) => {
      if (cancelled) return;
      const lastMovements = buildLastMovementMap(
        (mvRes?.data as MovementRow[]) || []
      );
      const items: InventoryItem[] = [];
      for (const m of (rmRes?.data as Array<Record<string, unknown>>) || []) {
        const current = parseFloat(String(m.currentQuantity ?? '0'));
        const price = parseFloat(String(m.currentPrice ?? '0'));
        items.push({
          id: `rm-${String(m.id)}`,
          type: 'raw_material',
          code: String(m.code ?? ''),
          name: getLocalizedName(m.name as { ar: string }),
          currentQuantity: current,
          reservedQuantity: parseFloat(String(m.reservedQuantity ?? '0')),
          minStock: parseFloat(String(m.minStock ?? '0')),
          unit: String(m.unitSymbol ?? ''),
          unitPrice: price,
          totalValue: current * price,
          lastMovement: lastMovements.get(`raw_material:${String(m.id)}`),
        });
      }
      for (const p of (prRes?.data as Array<Record<string, unknown>>) || []) {
        const current = parseFloat(String(p.currentQuantity ?? '0'));
        const price = parseFloat(String(p.retailPrice ?? p.wholesalePrice ?? '0'));
        items.push({
          id: `pr-${String(p.id)}`,
          type: 'product',
          code: String(p.code ?? ''),
          name: getLocalizedName(p.name as { ar: string }),
          currentQuantity: current,
          reservedQuantity: parseFloat(String(p.reservedQuantity ?? '0')),
          minStock: parseFloat(String(p.minStock ?? '0')),
          unit: 'قطعة',
          unitPrice: price,
          totalValue: current * price,
          lastMovement: lastMovements.get(`product:${String(p.id)}`),
        });
      }
      setFetched(items);
    }).catch(() => {
      if (!cancelled) setFetched(null);
    });
    return () => {
      cancelled = true;
    };
  }, [sectionId]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const selectAllVisible = () => {
    setSelectedIds((prev) =>
      prev.length === filteredInventory.length
        ? []
        : filteredInventory.map((i) => i.id)
    );
  };
  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    const idSet = new Set(selectedIds);
    const count = selectedIds.length;
    setLocalInventory((inventory ?? []).filter((i) => !idSet.has(i.id)));
    setSelectedIds([]);
    setSelectionMode(false);
    setBulkDeleteModal(false);
    toast.success('تم الحذف', `تم حذف ${count} صنف بنجاح.`);
  };

  // استيراد / تصدير المخزون (JSON)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleExport = () => {
    const data = filteredInventory;
    downloadJson(data, 'inventory.json');
    toast.success('المخزون', `تم تصدير ${data.length} صنف إلى ملف JSON`);
  };
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        const items: Partial<InventoryItem>[] = Array.isArray(data) ? data : [data];
        const existing = new Set((localInventory ?? []).map((i) => i.id));
        const incoming: InventoryItem[] = items
          .filter((i) => i && i.name && !existing.has(String(i.id ?? '')))
          .map((i, idx) => ({
            id: i.id ? String(i.id) : `imp-${Date.now()}-${idx}`,
            type: i.type === 'product' || i.type === 'packaging' ? i.type : 'raw_material',
            code: i.code || `INV-IMP-${idx + 1}`,
            name: String(i.name),
            currentQuantity: Number(i.currentQuantity) || 0,
            reservedQuantity: Number(i.reservedQuantity) || 0,
            minStock: Number(i.minStock) || 0,
            unit: i.unit || 'قطعة',
            unitPrice: Number(i.unitPrice) || 0,
            totalValue: Number(i.totalValue) || 0,
            lastMovement: i.lastMovement?.date
              ? {
                  type: i.lastMovement.type === 'out' ? 'out' : 'in',
                  quantity: Number(i.lastMovement.quantity) || 0,
                  date: String(i.lastMovement.date),
                }
              : undefined,
          }));
        if (incoming.length === 0) {
          toast.error('فشل الاستيراد', 'لا توجد أصناف جديدة أو ملف غير صالح');
          return;
        }
        setLocalInventory((prev) => [...(prev ?? []), ...incoming]);
        toast.success('المخزون', `تم استيراد ${incoming.length} صنف بنجاح`);
      } catch {
        toast.error('فشل الاستيراد', 'تأكد أنه ملف JSON صالح');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // إحصائيات
  const totalValue = inventory.reduce((sum, item) => sum + item.totalValue, 0);
  const lowStockCount = inventory.filter(
    (item) => item.currentQuantity - item.reservedQuantity <= item.minStock
  ).length;
  const rawMaterialsValue = inventory
    .filter((item) => item.type === 'raw_material')
    .reduce((sum, item) => sum + item.totalValue, 0);
  const productsValue = inventory
    .filter((item) => item.type === 'product')
    .reduce((sum, item) => sum + item.totalValue, 0);

  // فلترة المخزون
  const filteredInventory = inventory.filter((item) => {
    if (activeTab !== 'all' && item.type !== activeTab) return false;
    const available = item.currentQuantity - item.reservedQuantity;
    if (stockFilter === 'low' && !(available <= item.minStock)) return false;
    if (stockFilter === 'available' && available <= item.minStock) return false;
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      item.name.toLowerCase().includes(query) ||
      item.code.toLowerCase().includes(query)
    );
  }).sort((a, b) => {
    const nameA = a.name.toLowerCase();
    const nameB = b.name.toLowerCase();
    switch (sortBy) {
      case 'name-desc': return nameB.localeCompare(nameA);
      case 'code': return a.code.localeCompare(b.code);
      case 'type': return a.type.localeCompare(b.type) || nameA.localeCompare(nameB);
      case 'stock-asc': return (a.currentQuantity - a.reservedQuantity) - (b.currentQuantity - b.reservedQuantity);
      case 'stock-desc': return (b.currentQuantity - b.reservedQuantity) - (a.currentQuantity - a.reservedQuantity);
      case 'price-asc': return a.unitPrice - b.unitPrice;
      case 'price-desc': return b.unitPrice - a.unitPrice;
      case 'value-desc': return b.totalValue - a.totalValue;
      default: return nameA.localeCompare(nameB);
    }
  });

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'raw_material':
        return <FlaskConical size={16} className="text-[color:var(--c-blue-600)]" />;
      case 'product':
        return <Package size={16} className="text-[color:var(--c-green-600)]" />;
      case 'packaging':
        return <Package size={16} className="text-[color:var(--c-purple-600)]" />;
      default:
        return <Warehouse size={16} />;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'raw_material':
        return 'مادة خام';
      case 'product':
        return 'منتج';
      case 'packaging':
        return 'تعبئة';
      default:
        return type;
    }
  };

  const inventoryColumns = [
    ...(selectionMode
      ? [
          {
            key: 'select',
            header: (
              <Checkbox
                bare
                checked={selectedIds.length > 0 && selectedIds.length === filteredInventory.length}
                onChange={selectAllVisible}
                title="تحديد الكل"
              />
            ),
            render: (item: InventoryItem) => (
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
      key: 'code',
      header: 'الكود',
      className: 'rm-col-code',
      render: (item: InventoryItem) => (
        <span className="font-mono rm-code font-black">{formatDigits(item.code)}</span>
      ),
    },
    {
      key: 'name',
      header: 'الصنف',
      align: 'start',
      render: (item: InventoryItem) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 dsr-chip bg-[var(--surface-hover)] flex items-center justify-center">
            {getTypeIcon(item.type)}
          </div>
          <p className="font-medium">{item.name}</p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'النوع',
      render: (item: InventoryItem) => (
        <StatusBadge
          label={getTypeLabel(item.type)}
          tone={item.type === 'raw_material' ? 'blue' : item.type === 'product' ? 'green' : 'indigo'}
        />
      ),
    },
    {
      key: 'quantity',
      header: 'الكمية',
      render: (item: InventoryItem) => (
        <span className="font-medium">
          <Stable className="num-text">{formatNumber(item.currentQuantity)}</Stable> <UnitBadge symbol={item.unit} size="xs" />
        </span>
      ),
    },
    {
      key: 'reserved',
      header: 'المحجوز',
      render: (item: InventoryItem) => (
        <span className="text-[color:var(--c-orange-600)]">
          {item.reservedQuantity > 0 ? (<><Stable className="num-text">{formatNumber(item.reservedQuantity)}</Stable> <UnitBadge symbol={item.unit} size="xs" /></>) : '-'}
        </span>
      ),
    },
    {
      key: 'available',
      header: 'المتاح',
      render: (item: InventoryItem) => (
        <span className="font-medium">
          <Stable className="num-text">{formatNumber(item.currentQuantity - item.reservedQuantity)}</Stable> <UnitBadge symbol={item.unit} size="xs" />
        </span>
      ),
    },
    {
      key: 'status',
      header: 'الحالة',
      render: (item: InventoryItem) => (
        <StockStatusPill available={item.currentQuantity - item.reservedQuantity} minStock={item.minStock} />
      ),
    },
    {
      key: 'value',
      header: 'القيمة',
      render: (item: InventoryItem) => (
        <RMMoney value={item.totalValue} className="font-medium" />
      ),
    },
    {
      key: 'lastMovement',
      header: 'آخر حركة',
      className: 'rm-col-last-movement',
      render: (item: InventoryItem) => (
        item.lastMovement?.date ? (
          <span className="text-sm font-medium whitespace-nowrap num-text">
            {formatDateTime(item.lastMovement.date)}
          </span>
        ) : (
          <span className="text-[var(--text-muted)]">-</span>
        )
      ),
    },
  ];

  // ألوان القسم - موحد مع نمط المواد الخام
  const sectionColor = IV_COLORS.red600;
  const sectionColorLight = IV_COLORS.red100;

  return (
    <div data-section="inventory" style={moduleCssVars('inventory')}>
      <InventoryPageTemplate
        title={t('inventory.title')}
        subtitle="إدارة المخازن والمستودعات وحركاتها"
        icon={Warehouse}
        color={sectionColor}
        colorLight={sectionColorLight}
        search={{ value: searchQuery, onChange: setSearchQuery }}
        searchPlaceholder="البحث بالاسم أو الكود..."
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
            dangerColorLight={IV_COLORS.red400}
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
            dangerColorLight={IV_COLORS.red400}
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
              { label: 'قيمة المخزون', value: <MoneyAmount plain value={totalValue} />, icon: <Warehouse size={20} />, color: IV_COLORS.red600, colorLight: IV_COLORS.red400 },
              { label: 'المواد الخام', value: <MoneyAmount plain value={rawMaterialsValue} />, icon: <FlaskConical size={20} />, color: IV_COLORS.purple600, colorLight: IV_COLORS.purple500 },
              { label: 'المنتجات', value: <MoneyAmount plain value={productsValue} />, icon: <Package size={20} />, color: IV_COLORS.green600, colorLight: IV_COLORS.green400 },
              { label: 'مخزون منخفض', value: formatNumber(lowStockCount, 0), icon: <AlertTriangle size={20} />, color: IV_COLORS.orange600, colorLight: IV_COLORS.orange400 },
            ].map((c, i) => (
              <StatCard key={c.label} label={c.label} value={c.value} icon={c.icon} color={c.color} colorLight={c.colorLight} index={i} />
            ))}
          </>
        }
        onToggleStats={() => setShowStats(!showStats)}
        extraActions={
          <>
            <HeaderActionButton
              label="حركات المخازن"
              icon={<History size={18} />}
              color={sectionColor}
              colorLight={sectionColorLight}
              index={4}
              href={`${base}/inventory/movements`}
            />
          </>
        }
        primary="إضافة حركة"
        primaryHref={`${base}/inventory/add`}
        filtersCardClassName="card mb-6"
        filters={
          <div className="flex flex-wrap items-center gap-4">
            <Select
              label="النوع"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-160)]"
              value={activeTab}
              onChange={(v) => setActiveTab(v || 'all')}
              options={[
                { value: 'all', label: 'الكل' },
                { value: 'raw_material', label: 'المواد الخام' },
                { value: 'product', label: 'المنتجات' },
                { value: 'packaging', label: 'التعبئة' },
              ]}
            />
            <Select
              label="حالة المخزون"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-160)]"
              value={stockFilter}
              onChange={(v) => setStockFilter(v || '')}
              options={[
                { value: '', label: 'الكل' },
                { value: 'low', label: 'مخزون منخفض' },
                { value: 'available', label: 'متوفر' },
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
                { value: 'type', label: 'النوع' },
                { value: 'stock-asc', label: 'المتاح (الأقل أولًا)' },
                { value: 'stock-desc', label: 'المتاح (الأعلى أولًا)' },
                { value: 'price-asc', label: 'السعر (الأقل أولًا)' },
                { value: 'price-desc', label: 'السعر (الأعلى أولًا)' },
                { value: 'value-desc', label: 'القيمة (الأعلى أولًا)' },
              ]}
            />
            <Button variant="secondary" bare
              className="bravo-btn-reset-stock"
              onClick={() => {
                setStockFilter('');
                setActiveTab('all');
                setSortBy('name-asc');
              }}
            >
              إعادة تعيين
            </Button>
          </div>
        }
        cardClassName="card rm-table-card"
        columns={inventoryColumns}
        data={filteredInventory}
        keyExtractor={(item) => item.id}
        emptyMessage="لا توجد أصناف في المخزون"
        emptyIcon={<Warehouse />}
        rowWrapper={({ children, item }) => {
          const available = item.currentQuantity - item.reservedQuantity;
          const isLowStock = available <= item.minStock;
          const isSelected = selectedIds.includes(item.id);
          return (
            <TR
              className={`rm-manual-row ${isLowStock ? 'bg-[color:var(--c-orange-50)]' : ''} ${isSelected ? 'bg-[color:var(--c-blue-50)]' : ''} ${selectionMode ? 'iv-row-selectable' : ''}`}
              onClick={selectionMode ? () => toggleSelect(item.id) : undefined}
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
        title={`حذف ${selectedIds.length} صنف`}
        headline={`${selectedIds.length} صنف`}
        effect={"هذه الأصناف سيتم حذفها نهائيًا."}
        warning={"الإجراء ده ما بيتترجعش."}
      >
        <div className="rm-delete-card bravo-delete-list">
            {inventory.filter((i) => selectedIds.includes(i.id)).map((i) => (
                <div key={i.id} className="bravo-delete-list-row">
                  <div className="bravo-delete-list-visual">
                    <span className="bravo-delete-list-icon">{getTypeIcon(i.type)}</span>
                  </div>
                  <div className="bravo-delete-list-body">
                    <p className="bravo-delete-list-name">{i.name}</p>
                    <p className="font-mono bravo-delete-list-code" lang="en" dir="ltr">{i.code}</p>
                  </div>
                </div>
              ))}

        </div>
      </DeleteConfirm>
    </div>
  );
}
