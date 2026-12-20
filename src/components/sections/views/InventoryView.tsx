'use client';
import { BlockRenderer } from '@/design/blocks';
import { ErrorState } from '@/design/primitives/feedback/Feedback';

import React, { useEffect, useState } from 'react';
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
import { StatCard as StatCard } from '@/design/primitives/Card';
import { InventoryPageTemplate } from '@/components/templates/DomainTemplates';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import { CurrencyBadge as CurrencyBadge } from '@/design/primitives/Badge';
import { RMStatusPill } from '@/design/primitives/Badge';
import { RMMoney } from '@/design/primitives/Text';
import { UnitBadge as UnitBadge } from '@/design/primitives/UnitBadge';
import Select from '@/design/primitives/field/Select';
import { Button } from '@/design/primitives/Button';
import { TR } from '@/design/primitives/Table';
import Modal from '@/design/primitives/overlay/Modal';
import { useToast } from '@/design/primitives/feedback/Toast';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import Stable from '@/design/primitives/StableSpan';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { IV_COLORS } from '@/design/palette/screens/inventory';
import { FilterRow } from '@/design/primitives/FilterBar';
import { loadInventoryList, totalKnownValue, type InventoryListItem } from '@/lib/inventory-list.mjs';

type InventoryItem = InventoryListItem;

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


/** أقسام المخزن: الخامات والعبوات والمنتجات جوّه المخزن مش أقسام منفصلة.
 *  كل بطاقة بصورة معبرة وتفتح شاشتها بنفس رابطها وبياناتها. */
function WarehouseHub({ base, inventory }: { base: string; inventory: InventoryItem[] }) {
  const rawCount = inventory.filter((i) => i.type === 'raw_material').length;
  const productCount = inventory.filter((i) => i.type === 'product').length;
  const cards = [
    { key: 'raw', label: 'مخزن الخامات', desc: rawCount ? `${formatNumber(rawCount, 0)} خامة مسجلة` : 'المواد الخام والمكونات', href: `${base}/raw-materials`, img: '/images/3d/raw.png', tone: 'blue' },
    { key: 'packaging', label: 'العبوات والتغليف', desc: 'أصناف التعبئة', href: `${base}/packaging`, img: '/images/3d/d-stock.png', tone: 'gold' },
    { key: 'products', label: 'مخزن المنتجات', desc: productCount ? `${formatNumber(productCount, 0)} منتج مسجل` : 'المنتجات الجاهزة', href: `${base}/products`, img: '/images/3d/allprod.png', tone: 'teal' },
  ];
  return (
    <section className="warehouse-hub" aria-label="أقسام المخزن">
      <h2 className="warehouse-hub-title">أقسام المخزن</h2>
      <div className="warehouse-hub-grid">
        {cards.map((c) => (
          <a key={c.key} href={c.href} className={`warehouse-hub-card tone-${c.tone}`}>
            <span className="warehouse-hub-img"><img src={c.img} alt="" loading="lazy" /></span>
            <b>{c.label}</b>
            <small>{c.desc}</small>
          </a>
        ))}
      </div>
    </section>
  );
}

/** صفحة المخزون - تعمل داخل نطاق أي قسم */
export default function InventoryView({ sectionId }: { sectionId?: SectionId }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [stockFilter, setStockFilter] = useState('');
  const [sortBy, setSortBy] = useState('name-asc');
  const [showFilters, setShowFilters] = useState(false);
  const [showStats, setShowStats] = useState(false);

  const toast = useToast();
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setLoadError(false); setInventory([]);
    void loadInventoryList(sectionId, {signal: controller.signal}).then(items => {
      if (!controller.signal.aborted) { setInventory(items); setLoading(false); }
    }).catch(() => { if (!controller.signal.aborted) { setLoadError(true); setLoading(false); } });
    return () => controller.abort();
  }, [sectionId, loadAttempt]);
  const handleExport = () => {
    downloadJson(filteredInventory, 'inventory.json');
    toast.success('المخزون', `تم تصدير ${filteredInventory.length} صنف معروض`);
  };
  const unavailable = () => toast.warning('غير متاح', 'لا يمكن تعديل أرصدة المخزون بالحذف أو الاستيراد؛ لم تتغير أي بيانات.');
  const totalValue = totalKnownValue(inventory);
  const rawMaterialsValue = totalKnownValue(inventory.filter(item => item.type === 'raw_material'));
  const productsValue = totalKnownValue(inventory.filter(item => item.type === 'product'));
  const lowStockCount = inventory.filter(item => item.currentQuantity - item.reservedQuantity <= item.minStock).length;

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
      case 'price-asc': return (a.unitPrice ?? Infinity) - (b.unitPrice ?? Infinity);
      case 'price-desc': return (b.unitPrice ?? -Infinity) - (a.unitPrice ?? -Infinity);
      case 'value-desc': return (b.totalValue ?? -Infinity) - (a.totalValue ?? -Infinity);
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
        item.totalValue === null ? <span>غير متاح</span> : <RMMoney value={item.totalValue} className="font-medium" />
      ),
    },

  ];

  // ألوان القسم - موحد مع نمط المواد الخام
  const sectionColor = IV_COLORS.red600;
  const sectionColorLight = IV_COLORS.red100;

  if (loading) return (<div data-section="inventory" style={moduleCssVars('inventory')}><WarehouseHub base={base} inventory={[]} /><div role="status">جاري تحميل المخزون...</div></div>);
  if (loadError) return <ErrorState description="تعذر تحميل أرصدة الخامات والمنتجات كاملة أو توجد بيانات ناقصة." onRetry={() => setLoadAttempt(n => n + 1)} />;

  return (
    <div data-section="inventory" style={moduleCssVars('inventory')}>
      <WarehouseHub base={base} inventory={inventory} />
      <InventoryPageTemplate
        title={t('inventory.title')}
        subtitle="الخامات والعبوات والمنتجات وأرصدتها"
        icon={Warehouse}
        color={sectionColor}
        colorLight={sectionColorLight}
        search={{ value: searchQuery, onChange: setSearchQuery }}
        searchPlaceholder="البحث بالاسم أو الكود..."
        filtersOpen={showFilters}
        onToggleFilters={() => setShowFilters(!showFilters)}
        importExport={
          <BlockRenderer id="list-selection-actions" slot="importExport" variant="standard"
            selectionMode={false} selectedCount={0} color={sectionColor} colorLight={sectionColorLight}
            onToggleSelection={unavailable} onBulkDelete={unavailable} onImport={unavailable} onExport={handleExport} />
        }
        showStats={showStats}
        stats={
          <>
            {[
              { label: 'قيمة المخزون', value: totalValue === null ? 'غير متاح' : <MoneyAmount plain value={totalValue} />, icon: <Warehouse size={20} /> },
              { label: 'المواد الخام', value: rawMaterialsValue === null ? 'غير متاح' : <MoneyAmount plain value={rawMaterialsValue} />, icon: <FlaskConical size={20} /> },
              { label: 'المنتجات', value: productsValue === null ? 'غير متاح' : <MoneyAmount plain value={productsValue} />, icon: <Package size={20} /> },
              { label: 'مخزون منخفض', value: formatNumber(lowStockCount, 0), icon: <AlertTriangle size={20} /> },
            ].map((c, i) => (
              <StatCard key={c.label} label={c.label} value={c.value} icon={c.icon} index={i} />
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
          <FilterRow>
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
          </FilterRow>
        }
        cardClassName="card rm-table-card"
        columns={inventoryColumns}
        data={filteredInventory}
        keyExtractor={(item) => item.id}
        emptyMessage="لا توجد أصناف في المخزون"
        emptyIcon={<Warehouse />}

      />
    </div>
  );
}
