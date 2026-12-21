'use client';
import { BlockRenderer } from '@/design/blocks';
import { ErrorState } from '@/design/primitives/feedback/Feedback';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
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
  Tag,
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
import { TabBar, TabItem } from '@/design/primitives/TabBar';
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
import dynamic from 'next/dynamic';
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


/** أقسام المخزن فقط: كل قسم ببطاقة فاخرة وصورة كبيرة واضحة تفتح شاشته. */
type CustomSection = { id: string; name: string; desc: string; img: string; tone: string; itemType: string };
function WarehouseHub({ base, inventory, sectionId }: { base: string; inventory: InventoryItem[]; sectionId?: SectionId }) {
  const [custom, setCustom] = useState<CustomSection[]>([]);
  const [editing, setEditing] = useState<CustomSection | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formImg, setFormImg] = useState('/images/3d/d-stock.png');
  const [formPreset, setFormPreset] = useState('');
  const [formItemType, setFormItemType] = useState('all');
  const [formTone, setFormTone] = useState('blue');
  const openSectionForm = (c: CustomSection | null) => {
    setEditing(c);
    setFormImg(c?.img || '/images/3d/d-stock.png');
    setFormPreset('');
    setFormItemType(c?.itemType || 'all');
    setFormTone(c?.tone || 'blue');
    setFormOpen(true);
  };
  useEffect(() => {
    fetch(`/api/warehouse-sections?section=${sectionId || ''}`).then((r) => r.json()).then((j) => { if (Array.isArray(j.data)) setCustom(j.data); }).catch(() => {});
  }, [sectionId]);
  const saveCustom = async (list: CustomSection[]) => {
    setSaving(true);
    try {
      const r = await fetch('/api/warehouse-sections', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ section: sectionId || '', data: list }) });
      const j = await r.json();
      if (!r.ok || !j.success) throw new Error(j.error || 'save failed');
      setCustom(j.data); setFormOpen(false); setEditing(null);
    } catch { alert('تعذر حفظ القسم، حاول مرة أخرى'); } finally { setSaving(false); }
  };
  const submitForm = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const item: CustomSection = {
      id: editing?.id || `sec-${Date.now()}`,
      name: String(fd.get('name') || '').trim(),
      desc: String(fd.get('desc') || '').trim(),
      img: formImg || '/images/3d/d-stock.png',
      tone: formTone || 'blue',
      itemType: formItemType || 'all',
    };
    if (!item.name) return;
    void saveCustom(editing ? custom.map((c) => (c.id === item.id ? item : c)) : [...custom, item]);
  };
  const onImageFile = (file: File | undefined, form: HTMLFormElement | null) => {
    if (!file || !form) return;
    const reader = new FileReader();
    reader.onload = () => { setFormImg(String(reader.result)); setFormPreset(''); };
    reader.readAsDataURL(file);
  };
  const rawCount = inventory.filter((i) => i.type === 'raw_material').length;
  const productCount = inventory.filter((i) => i.type === 'product').length;
  const lowCount = inventory.filter((i) => i.currentQuantity - i.reservedQuantity <= i.minStock).length;
  const cards = [
    { key: 'raw', label: 'مخزن الخامات', desc: rawCount ? `${formatNumber(rawCount, 0)} خامة مسجلة` : 'المواد الخام والمكونات', href: `${base}/inventory?view=section&kind=raw_material&name=${encodeURIComponent('مخزن الخامات')}&manage=${encodeURIComponent('/raw-materials')}`, img: '/images/3d/raw.png', tone: 'blue' },
    { key: 'packaging', label: 'العبوات والتغليف', desc: 'أصناف التعبئة والتغليف', href: `${base}/inventory?view=section&kind=packaging&name=${encodeURIComponent('العبوات والتغليف')}&manage=${encodeURIComponent('/packaging')}`, img: '/images/3d/d-stock.png', tone: 'fuchsia' },
    { key: 'products', label: 'مخزن المنتجات', desc: productCount ? `${formatNumber(productCount, 0)} منتج مسجل` : 'المنتجات الجاهزة', href: `${base}/inventory?view=section&kind=product&name=${encodeURIComponent('مخزن المنتجات')}&manage=${encodeURIComponent('/products')}`, img: '/images/3d/allprod.png', tone: 'teal' },
    { key: 'balances', label: 'أرصدة المخزون', desc: 'الكميات والقيم الحالية', href: `${base}/inventory?view=balances`, img: '/images/3d/calc.png', tone: 'violet' },
    { key: 'movements', label: 'حركات المخازن', desc: 'دخول وخروج وتسويات', href: `${base}/inventory/movements`, img: '/images/3d/log.png', tone: 'cyan' },
    { key: 'lots', label: 'اللوتات والصلاحية', desc: 'الدفعات وتواريخ الانتهاء', href: `${base}/inventory/lots`, img: '/images/3d/d-stock.png', tone: 'gold' },
    { key: 'warehouses', label: 'المستودعات', desc: 'أماكن التخزين وفروعها', href: `${base}/warehouses`, img: '/images/3d/dashboard.png', tone: 'red' },
    { key: 'transfers', label: 'التحويلات', desc: 'النقل بين المستودعات', href: `${base}/warehouses?tab=transfers`, img: '/images/3d/purchasing.png', tone: 'orange' },
    { key: 'stocktakes', label: 'الجرد', desc: 'جرد المستودعات وتسويته', href: `${base}/warehouses?tab=stocktakes`, img: '/images/3d/stocktake.png', tone: 'green' },
    { key: 'alerts', label: 'تنبيهات المخزون', desc: lowCount ? `${formatNumber(lowCount, 0)} صنف منخفض أو نافد` : 'الأصناف المنخفضة والنافدة', href: `${base}/inventory?view=balances&filter=low`, img: '/images/3d/bell.png', tone: 'rose' },
  ];
  return (
    <section className="warehouse-hub" aria-label="أقسام المخزن">
      <header className="warehouse-hub-hero">
        <span className="warehouse-hub-hero-img"><img src="/images/3d/d-stock.png" alt="" /></span>
        <div>
          <h2 className="warehouse-hub-title">أقسام المخزن</h2>
          <p>اختر القسم اللي عايز تدخله</p>
        </div>
      </header>
      <div className="warehouse-hub-grid">
        {cards.map((c, i) => (
          <a key={c.key} href={c.href} className={`warehouse-hub-card tone-${c.tone}`} style={{ animationDelay: `${i * 60}ms` }}>
            <span className="warehouse-hub-shine" aria-hidden="true" />
            <span className="warehouse-hub-img"><img src={c.img} alt="" loading="lazy" /></span>
            <b>{c.label}</b>
            <small>{c.desc}</small>
            <span className="warehouse-hub-open">افتح القسم ←</span>
          </a>
        ))}
        {custom.map((c, i) => (
          <div key={c.id} className={`warehouse-hub-card tone-${c.tone}`} style={{ animationDelay: `${(cards.length + i) * 60}ms` }}>
            <span className="warehouse-hub-shine" aria-hidden="true" />
            <a className="warehouse-hub-main" href={`${base}/inventory?view=section&kind=${c.itemType}&name=${encodeURIComponent(c.name)}`}>
              <span className="warehouse-hub-img"><img src={c.img} alt="" loading="lazy" /></span>
              <b>{c.name}</b>
              <small>{c.desc || 'قسم مخزن'}</small>
              <span className="warehouse-hub-open">افتح القسم ←</span>
            </a>
            <span className="warehouse-hub-tools">
              <button type="button" onClick={() => openSectionForm(c)}>تعديل</button>
              <button type="button" onClick={() => { if (confirm(`حذف قسم «${c.name}»؟`)) void saveCustom(custom.filter((x) => x.id !== c.id)); }}>حذف</button>
            </span>
          </div>
        ))}
        <button type="button" className="warehouse-hub-card warehouse-hub-add" onClick={() => openSectionForm(null)}>
          <span className="warehouse-hub-plus">+</span>
          <b>إضافة قسم جديد</b>
          <small>بصورة واسم من اختيارك</small>
        </button>
      </div>
      {formOpen && (
        <div className="warehouse-hub-modal" role="dialog" aria-modal="true" aria-label="قسم مخزن">
          <form className="warehouse-hub-form" onSubmit={submitForm}>
            <h3>{editing ? 'تعديل القسم' : 'إضافة قسم جديد'}</h3>
            <img data-preview src={formImg} alt="" />
            <label>اسم القسم<input name="name" required defaultValue={editing?.name || ''} placeholder="مثال: مخزن الكرتون" /></label>
            <label>وصف قصير<input name="desc" defaultValue={editing?.desc || ''} placeholder="وصف القسم" /></label>
            <label>صورة القسم<input type="file" accept="image/*" onChange={(e) => onImageFile(e.target.files?.[0], e.currentTarget.form)} /></label>
            <Select label="أو اختر صورة جاهزة" placeholder="اختر صورة" value={formPreset}
              onChange={(v) => { setFormPreset(v); if (v) setFormImg(v); }}
              options={[
                { value: '/images/3d/raw.png', label: 'خامات' },
                { value: '/images/3d/d-stock.png', label: 'مخزن' },
                { value: '/images/3d/allprod.png', label: 'منتجات' },
                { value: '/images/3d/stocktake.png', label: 'جرد' },
                { value: '/images/3d/dashboard.png', label: 'مستودع' },
              ]} />
            <Select label="أصناف القسم" value={formItemType} onChange={setFormItemType}
              options={[
                { value: 'all', label: 'كل الأصناف' },
                { value: 'raw_material', label: 'المواد الخام' },
                { value: 'packaging', label: 'العبوات والتغليف' },
                { value: 'product', label: 'المنتجات' },
              ]} />
            <Select label="لون القسم" value={formTone} onChange={setFormTone}
              options={[
                { value: 'blue', label: 'أزرق' }, { value: 'gold', label: 'ذهبي' }, { value: 'teal', label: 'فيروزي' },
                { value: 'violet', label: 'بنفسجي' }, { value: 'green', label: 'أخضر' }, { value: 'rose', label: 'وردي' },
                { value: 'fuchsia', label: 'فوشيا' }, { value: 'cyan', label: 'سماوي' },
                { value: 'orange', label: 'برتقالي' }, { value: 'red', label: 'أحمر' },
              ]} />
            <div className="warehouse-hub-form-actions">
              <button type="submit" disabled={saving}>{saving ? 'جاري الحفظ...' : 'حفظ القسم'}</button>
              <button type="button" onClick={() => { setFormOpen(false); setEditing(null); }}>إلغاء</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

const MovementsTab = dynamic(() => import('./InventoryMovementsView'));
const AddMovementTab = dynamic(() => import('./InventoryAddView'));
const RawManageTab = dynamic(() => import('./RawMaterialsView/view'));
const PackagingManageTab = dynamic(() => import('./PackagingView'));
const ProductsManageTab = dynamic(() => import('./ProductsView'));

/** صفحة المخزون - تعمل داخل نطاق أي قسم */
export default function InventoryView({ sectionId }: { sectionId?: SectionId }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const searchParams = useSearchParams();
  const showBalances = searchParams.get('view') === 'balances' || searchParams.get('view') === 'section';
  const sectionKind = searchParams.get('view') === 'section' ? (searchParams.get('kind') || 'all') : 'all';
  const sectionName = searchParams.get('name') || '';
  const managePath = searchParams.get('manage')
    || ({ raw_material: '/raw-materials', packaging: '/packaging', product: '/products' } as Record<string, string>)[sectionKind]
    || '';
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState(() => (typeof window !== 'undefined' ? (new URLSearchParams(window.location.search).get('kind') || 'all') : 'all'));
  const [stockFilter, setStockFilter] = useState(() => (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('filter') === 'low' ? 'low' : ''));
  const [sortBy, setSortBy] = useState('name-asc');
  const [showFilters, setShowFilters] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [whTab, setWhTab] = useState<'balances' | 'movements' | 'add' | 'manage'>(() => (['raw_material', 'packaging', 'product'].includes(sectionKind) ? 'manage' : 'balances'));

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
        <span className="rm-measure-cell font-medium">
          <Stable className="num-text">{formatNumber(item.currentQuantity)}</Stable>
          <UnitBadge symbol={item.unit} size="xs" />
        </span>
      ),
    },
    {
      key: 'reserved',
      header: 'المحجوز',
      render: (item: InventoryItem) => (
        <span className="text-[color:var(--c-orange-600)]">
          {item.reservedQuantity > 0 ? (<span className="rm-measure-cell"><Stable className="num-text">{formatNumber(item.reservedQuantity)}</Stable><UnitBadge symbol={item.unit} size="xs" /></span>) : '-'}
        </span>
      ),
    },
    {
      key: 'available',
      header: 'المتاح',
      render: (item: InventoryItem) => (
        <span className="rm-measure-cell font-medium">
          <Stable className="num-text">{formatNumber(item.currentQuantity - item.reservedQuantity)}</Stable>
          <UnitBadge symbol={item.unit} size="xs" />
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

  /* هوية كل قسم الأصلية قبل المخزن الأحمر: الخامات أزرق، العبوات فوشيا، المنتجات سماوي */
  const kindIdentity: Record<string, { module: string; color: string; light: string; icon: typeof Warehouse }> = {
    raw_material: { module: 'raw-materials', color: '#3b82f6', light: '#eff6ff', icon: FlaskConical },
    packaging: { module: 'packaging', color: '#a21caf', light: '#fdf4ff', icon: Tag },
    product: { module: 'products', color: '#0891b2', light: '#ecfeff', icon: Package },
  };
  const identity = kindIdentity[sectionKind];
  const sectionColor = identity?.color || IV_COLORS.red600;
  const sectionColorLight = identity?.light || IV_COLORS.red100;
  const sectionModule = identity?.module || 'inventory';
  const SectionIcon = identity?.icon || Warehouse;

  if (!showBalances) return (<div data-section="inventory" style={moduleCssVars('inventory')}><WarehouseHub base={base} inventory={inventory} sectionId={sectionId} /></div>);

  const sectionTabs = sectionName ? (
    <div className="warehouse-section-tabs" style={{ '--wh-color': sectionColor, '--wh-light': sectionColorLight } as React.CSSProperties}>
      <TabBar ariaLabel={`تبويبات ${sectionName}`}>
        {managePath && (
          <TabItem active={whTab === 'manage'} icon={<span className="form-tab-icon"><SectionIcon /></span>}
            label={sectionKind === 'packaging' ? 'العبوات والتغليف' : sectionKind === 'product' ? 'المنتجات' : 'المواد الخام'}
            onClick={() => setWhTab('manage')} />
        )}
        <TabItem active={whTab === 'balances'} icon={<span className="form-tab-icon"><BarChart3 /></span>} label="الأرصدة" onClick={() => setWhTab('balances')} />
        <TabItem active={whTab === 'movements'} icon={<span className="form-tab-icon"><History /></span>} label="حركات المخزن" onClick={() => setWhTab('movements')} />
        <TabItem active={whTab === 'add'} icon={<span className="form-tab-icon"><Plus /></span>} label="إضافة حركة" onClick={() => setWhTab('add')} />
      </TabBar>
    </div>
  ) : undefined;

  /* القسم من داخل المخزن يفتح صفحته الداخلية الأصلية كاملة كما كانت:
     هيدرها وإحصائياتها وتبويباتها وإضافة وتعديل وأسعار وتفاصيل، بلا صفحة مختصرة. */
  if (sectionName && managePath && whTab === 'manage') {
    return (
      <div data-section={sectionModule} style={moduleCssVars(sectionModule, { '--section-color': sectionColor, '--wh-color': sectionColor })}>
        {sectionTabs}
        <div className="wh-full-section">{sectionKind === 'packaging' ? <PackagingManageTab sectionId={sectionId} /> : sectionKind === 'product' ? <ProductsManageTab sectionId={sectionId} /> : <RawManageTab sectionId={sectionId} />}</div>
      </div>
    );
  }

  if (loading) return (<div data-section={sectionModule} style={moduleCssVars(sectionModule)}>{sectionTabs}<div role="status">جاري تحميل المخزون...</div></div>);
  if (loadError) return <ErrorState description="تعذر تحميل أرصدة الخامات والمنتجات كاملة أو توجد بيانات ناقصة." onRetry={() => setLoadAttempt(n => n + 1)} />;

  return (
    <div data-section={sectionModule} style={moduleCssVars(sectionModule, { '--section-color': sectionColor, '--wh-color': sectionColor })}>
      <InventoryPageTemplate
        tabs={sectionName ? (
          <div className="warehouse-section-tabs" style={{ '--wh-color': sectionColor, '--wh-light': sectionColorLight } as React.CSSProperties}>
            <TabBar ariaLabel={`تبويبات ${sectionName}`}>
              {managePath && (
                <TabItem active={whTab === 'manage'} icon={<span className="form-tab-icon"><SectionIcon /></span>}
                  label={sectionKind === 'packaging' ? 'العبوات والتغليف' : sectionKind === 'product' ? 'المنتجات' : 'المواد الخام'}
                  onClick={() => setWhTab('manage')} />
              )}
              <TabItem active={whTab === 'balances'} icon={<span className="form-tab-icon"><BarChart3 /></span>} label="الأرصدة"
                onClick={() => setWhTab('balances')} />
              <TabItem active={whTab === 'movements'} icon={<span className="form-tab-icon"><History /></span>} label="حركات المخزن"
                onClick={() => setWhTab('movements')} />
              <TabItem active={whTab === 'add'} icon={<span className="form-tab-icon"><Plus /></span>} label="إضافة حركة"
                onClick={() => setWhTab('add')} />
            </TabBar>
          </div>
        ) : undefined}
        title={sectionName || t('inventory.title')}
        subtitle={sectionName ? 'أصناف القسم وأرصدته وحركاته' : 'الخامات والعبوات والمنتجات وأرصدتها'}
        icon={SectionIcon}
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
        stats={whTab !== 'balances' ? undefined : (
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
        )}
        onToggleStats={() => setShowStats(!showStats)}
        extraActions={
          <>
            <HeaderActionButton
              label="حركات المخازن"
              icon={<History size={18} />}
              color={sectionColor}
              colorLight={sectionColorLight}
              index={4}
              onClick={() => setWhTab('movements')}
            />
          </>
        }
        primary="إضافة حركة"
        primaryOnClick={sectionName ? () => setWhTab('add') : undefined}
        primaryHref={sectionName ? undefined : `${base}/inventory/add`}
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
                { value: 'packaging', label: 'العبوات والتغليف' },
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
      >
        {whTab === 'movements' ? <div className="wh-embedded"><MovementsTab sectionId={sectionId} /></div>
          : whTab === 'add' ? <div className="wh-embedded"><AddMovementTab sectionId={sectionId} /></div>
          : whTab === 'manage' ? <div className="wh-full-section">{sectionKind === 'packaging' ? <PackagingManageTab sectionId={sectionId} /> : sectionKind === 'product' ? <ProductsManageTab sectionId={sectionId} /> : <RawManageTab sectionId={sectionId} />}</div>
          : undefined}
      </InventoryPageTemplate>
    </div>
  );
}
