'use client';
import StatRow from '@/design/primitives/StatRow';
import { BlockRenderer } from '@/design/blocks';
import { Img } from '@/design/primitives/Image';
import { PRODUCTS_COLORS } from '@/design/products-palette';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Edit,
  Eye,
  Package,
} from 'lucide-react';
import { formatNumber } from '@/lib/utils';
import { downloadJson } from '@/lib/download-file';
import { StatCard as StatCard } from '@/design/primitives/Card';
import SectionHeaderBar from '@/components/shell/SectionHeaderBar';
import Select from '@/design/primitives/field/Select';
import { FileInput } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { useToast } from '@/design/primitives/feedback/Toast';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { getProducts } from './ProductDetailView';
import Stable from '@/design/primitives/StableSpan';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { useSectionList } from '@/lib/use-section-list';
import { ProductCard } from '@/design/primitives/card/ProductCard';
import { PRODUCT_GRID, type ProductData } from '@/design/primitives/card/ProductCard.parts';
import { SECTION_STATS, StatIcon } from '@/config/section-stats';
import { getCategory } from '@/lib/category-store';
import DataTable from '@/design/primitives/table/DataTable';
import ViewModeToggle from '@/design/primitives/ViewModeToggle';
import { imageColumn, actionsColumn } from '@/design/primitives/table/viewColumns';
import EntityDetailsModal, { toDetailsData } from '@/design/primitives/overlay/EntityDetailsModal';
import { CardShell } from '@/design/primitives/Card';
import { usePolicyViewMode } from '@/design/control/usePolicyViewMode';

type Product = ProductData;

const DEFAULT_PRODUCT_COLOR = { c: PRODUCTS_COLORS.cyan600, cl: PRODUCTS_COLORS.cyan400 };

function categoryColorFor(name: string): { c: string; cl: string } {
  const cat = getCategory(name);
  return cat ? { c: cat.c, cl: cat.cl } : DEFAULT_PRODUCT_COLOR;
}

/** يحول صف قاعدة البيانات إلى شكل عرض الصفحة */
function mapApiProduct(p: Record<string, unknown>): Product {
  const images = Array.isArray(p.images) ? p.images : [];
  const image = typeof images[0] === 'string' ? images[0] : undefined;
  return {
    id: String(p.id),
    code: (p.code as string) || '',
    sku: (p.sku as string) || '',
    name: ((p.name as { ar?: string })?.ar as string) || 'منتج بدون اسم',
    category: ((p.categoryName as { ar?: string })?.ar as string) || 'غير مصنف',
    emoji: '📦',
    image,
    formula: '',
    packageSize: p.packageSize != null ? String(p.packageSize) : '',
    packageUnit: '',
    productionCost: (p.productionCost as string) || '0',
    wholesalePrice: (p.wholesalePrice as string) || '0',
    retailPrice: (p.retailPrice as string) || '0',
    currentQuantity: (p.currentQuantity as string) || '0',
    minStock: (p.minStock as string) || '0',
    isActive: (p.isActive as boolean) ?? true,
    productType: (p.productType as string) || 'manufactured',
    barcode: (p.barcode as string) || '',
  };
}

/** يحول منتجاً مشتقاً من تركيبة إلى شكل عرض الصفحة */
function mapDerivedProduct(ref: ReturnType<typeof getProducts>[number]): Product {
  const f = ref.formula;
  const index = ref.productIndex + 1;
  const code = `${f.code || 'PRD'}${String(index).padStart(2, '0')}`;
  const cost = f.estimatedCost || '0';
  return {
    id: ref.id,
    code,
    sku: code,
    name: ref.name,
    category: f.category || 'غير مصنف',
    emoji: f.emoji || '📦',
    image: f.image,
    formula: f.name,
    packageSize: f.baseBatchSize,
    packageUnit: f.batchUnit,
    productionCost: cost,
    wholesalePrice: cost,
    retailPrice: cost,
    currentQuantity: '500',
    minStock: '200',
    isActive: true,
    productType: 'manufactured',
  };
}

/** يبني أقسام المنتجات ديناميكياً من البيانات المعروضة */
function buildCategories(list: Product[]) {
  const counts = new Map<string, number>();
  for (const item of list) {
    counts.set(item.category, (counts.get(item.category) || 0) + 1);
  }
  const emojis: Record<string, string> = {
    'المنظفات': '🧴',
    'العناية بالشعر': '💇',
    'العناية بالبشرة': '✨',
    'الصابون': '🧼',
    'العطور': '🌸',
    'عطور رجالي': '🕺',
    'عطور حريمي': '💃',
    'عطور نيش': '💎',
    'دهن العود': '🪵',
    'المسك': '🦌',
    'العناية الشخصية': '🚿',
    'مستحضرات التجميل': '💄',
  };
  const cats: { id: string; name: string; c: string; cl: string; count: number; emoji: string }[] = [
    { id: 'all', name: 'الكل', c: PRODUCTS_COLORS.cyan600, cl: PRODUCTS_COLORS.cyan400, count: list.length, emoji: '📦' },
  ];
  for (const [name, count] of counts) {
    const cc = categoryColorFor(name);
    cats.push({ id: name, name, c: cc.c, cl: cc.cl, count, emoji: emojis[name] || '📦' });
  }
  return cats;
}

export default function ProductsView({ sectionId }: { sectionId?: SectionId }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const sc = MODULE_COLORS['products'].main;
  const scl = MODULE_COLORS['products'].light;
  const [derivedProducts, setDerivedProducts] = useState<Product[]>([]);
  const [localProducts, setLocalProducts] = useState<Product[] | null>(null);
  const { data: apiProducts } = useSectionList<Record<string, unknown>>('/api/products', sectionId, []);

  const mergedProducts = useMemo(() => {
    const derived = derivedProducts;
    const fromApi = apiProducts.map(mapApiProduct);
    const derivedIds = new Set(derived.map((p) => p.id));
    return [...fromApi.filter((p) => !derivedIds.has(p.id)), ...derived];
  }, [apiProducts, derivedProducts]);

  const products = localProducts ?? mergedProducts;

  /* فلتر نوع المنتج: كل / مشتري / مُنتج تصنيع */
  const [typeFilter, setTypeFilter] = useState<'all' | 'purchased' | 'manufactured'>('all');
  const visibleProducts = useMemo(
    () => (typeFilter === 'all' ? products : products.filter((p) => (p.productType || 'manufactured') === typeFilter)),
    [products, typeFilter]
  );

  useEffect(() => {
    Promise.resolve().then(() => {
      setDerivedProducts(getProducts(sectionId).map(mapDerivedProduct));
    });
  }, [sectionId]);
  const categories = buildCategories(visibleProducts);
  /* الافتراضي من التحكم المركزي (table_grid.defaultViewMode)، واختيار المستخدم يتفوّق عليه. */
  const policyViewMode = usePolicyViewMode('grid');
  const [viewOverride, setViewOverride] = useState<'grid' | 'table' | null>(null);
  const viewMode = viewOverride ?? policyViewMode;
  const setViewMode = setViewOverride;
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activeFilter, setActiveFilter] = useState<string>('');
  const [stockFilter, setStockFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('name-asc');
  const [showFilters, setShowFilters] = useState(false);
  const [showStats, setShowStats] = useState(false);
  /* التصميم الثابت في المنتجات: الموردين (رقم 2) — زي الموردين بالظبط،
     كارت واحد ثابت من غير مُبدّل تصميم */
  const design = 2;

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteModal, setBulkDeleteModal] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const toast = useToast();

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const selectAllVisible = () => {
    setSelectedIds((prev) =>
      prev.length === filteredProducts.length
        ? []
        : filteredProducts.map((p) => p.id)
    );
  };
  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    const ids = [...selectedIds];
    setBulkDeleteModal(false);
    const idSet = new Set(ids);
    setLocalProducts((products ?? []).filter((p) => !idSet.has(p.id)));
    setSelectedIds([]);
    setSelectionMode(false);
    toast.success('تم الحذف', `تم حذف ${ids.length} منتج بنجاح.`);
  };

  // استيراد / تصدير المنتجات (JSON)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleExport = () => {
    downloadJson(filteredProducts, 'products.json');
    toast.success('المنتجات', `تم تصدير ${filteredProducts.length} منتج إلى ملف JSON`);
  };
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        const items: Partial<Product>[] = Array.isArray(data) ? data : [data];
        const existing = new Set(products.map((p) => p.id));
        const incoming: Product[] = items
          .filter((p) => p && (p.name || p.code) && !existing.has(String(p.id ?? '')))
          .map((p, i) => ({
            id: p.id ? String(p.id) : `imp-${Date.now()}-${i}`,
            code: p.code || `PRD-IMP-${i + 1}`,
            sku: p.sku || '',
            name: p.name || 'منتج مستورد',
            category: p.category || 'غير مصنف',
            emoji: p.emoji || '📦',
            image: p.image,
            formula: p.formula || '',
            packageSize: p.packageSize || '1',
            packageUnit: p.packageUnit || 'وحدة',
            productionCost: p.productionCost || '0',
            wholesalePrice: p.wholesalePrice || '0',
            retailPrice: p.retailPrice || '0',
            currentQuantity: p.currentQuantity || '0',
            minStock: p.minStock || '0',
            isActive: p.isActive ?? true,
          }));
        if (incoming.length === 0) {
          toast.error('فشل الاستيراد', 'لا توجد منتجات جديدة أو ملف غير صالح');
          return;
        }
        setLocalProducts([...products, ...incoming]);
        toast.success('المنتجات', `تم استيراد ${incoming.length} منتج بنجاح`);
      } catch {
        toast.error('فشل الاستيراد', 'تأكد أنه ملف JSON صالح');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // إحصائيات
  const totalProducts = visibleProducts.length;
  const totalValue = visibleProducts.reduce(
    (sum, p) => sum + parseFloat(p.currentQuantity) * parseFloat(p.productionCost),
    0
  );
  const lowStockCount = visibleProducts.filter(
    (p) => parseFloat(p.currentQuantity) <= parseFloat(p.minStock)
  ).length;
  const totalUnits = visibleProducts.reduce((sum, p) => sum + parseFloat(p.currentQuantity), 0);

  // فلترة المنتجات
  const filteredProducts = visibleProducts.filter((product) => {
    if (selectedCategory !== 'all' && product.category !== selectedCategory) return false;
    if (activeFilter === 'active' && !product.isActive) return false;
    if (activeFilter === 'inactive' && product.isActive) return false;
    const current = parseFloat(product.currentQuantity);
    const min = parseFloat(product.minStock);
    if (stockFilter === 'low' && !(current <= min)) return false;
    if (stockFilter === 'available' && current > min === false) return false;
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      product.name.toLowerCase().includes(query) ||
      product.code.toLowerCase().includes(query) ||
      product.sku.toLowerCase().includes(query)
    );
  }).sort((a, b) => {
    const nameA = a.name.toLowerCase();
    const nameB = b.name.toLowerCase();
    const aId = parseInt(a.id) || 0;
    const bId = parseInt(b.id) || 0;
    switch (sortBy) {
      case 'name-asc': return nameA.localeCompare(nameB);
      case 'name-desc': return nameB.localeCompare(nameA);
      case 'category': return a.category.localeCompare(b.category) || nameA.localeCompare(nameB);
      case 'code': return a.code.localeCompare(b.code);
      case 'sku': return a.sku.localeCompare(b.sku);
      case 'stock-asc': return parseFloat(a.currentQuantity) - parseFloat(b.currentQuantity);
      case 'stock-desc': return parseFloat(b.currentQuantity) - parseFloat(a.currentQuantity);
      case 'price-asc': return parseFloat(a.retailPrice) - parseFloat(b.retailPrice);
      case 'price-desc': return parseFloat(b.retailPrice) - parseFloat(a.retailPrice);
      default: return aId - bId;
    }
  });

  const ST = SECTION_STATS.products;
  const statCards = [
    { ...ST[0], value: formatNumber(totalProducts, 0), icon: <StatIcon def={ST[0]} /> },
    { ...ST[1], value: formatNumber(totalUnits, 0), icon: <StatIcon def={ST[1]} /> },
    { ...ST[2], value: <MoneyAmount plain value={totalValue} />, icon: <StatIcon def={ST[2]} /> },
    { ...ST[3], value: formatNumber(lowStockCount, 0), icon: <StatIcon def={ST[3]} /> },
  ];

  /* خلطات الألوان لكل قسم — نفس الألوان اللي بيستخدمها الهيدر والكروت */
  const CAT_COLORS: Record<string, { c: string; cl: string }> = {
    'العطور': { c: PRODUCTS_COLORS.amber600, cl: PRODUCTS_COLORS.amber400 },
    'عطور رجالي': { c: PRODUCTS_COLORS.slate600, cl: PRODUCTS_COLORS.slate400 },
    'عطور حريمي': { c: PRODUCTS_COLORS.pink600, cl: PRODUCTS_COLORS.pink300 },
    'عطور نيش': { c: PRODUCTS_COLORS.violet600, cl: PRODUCTS_COLORS.violet300 },
    'المسك': { c: PRODUCTS_COLORS.amber800, cl: PRODUCTS_COLORS.amber600 },
    'دهن العود': { c: PRODUCTS_COLORS.amber900, cl: PRODUCTS_COLORS.amber700 },
    'المنظفات': { c: PRODUCTS_COLORS.blue600, cl: PRODUCTS_COLORS.blue400 },
    'الصابون': { c: PRODUCTS_COLORS.green600, cl: PRODUCTS_COLORS.green400 },
    'المنظفات العامة': { c: PRODUCTS_COLORS.blue600, cl: PRODUCTS_COLORS.blue400 },
    'العناية بالبشرة': { c: PRODUCTS_COLORS.cyan600, cl: PRODUCTS_COLORS.cyan400 },
    'العناية بالشعر': { c: PRODUCTS_COLORS.rose600, cl: PRODUCTS_COLORS.rose400 },
    'العناية الشخصية': { c: PRODUCTS_COLORS.indigo600, cl: PRODUCTS_COLORS.indigo400 },
    'مستحضرات التجميل': { c: PRODUCTS_COLORS.pink700, cl: PRODUCTS_COLORS.pink400 },
  };

  /* زرار قسم واحد — كبير، من غير خلفية بيضا ورا الأيقونة، وبيعرض ملء الشاشة.
     مفيش أي تأثير عند الوقوف: مفيش رفع ولا لمعة ولا إعادة أنيميشن */
  const CategoryButton = ({ cat, onClick }: {
    cat: { id: string; name: string; c: string; cl: string; emoji: string; count: number };
    onClick: () => void;
  }) => {
    const cc = CAT_COLORS[cat.name] ?? { c: cat.c, cl: cat.cl };
    const accent = cat.id === 'all' ? { c: sc, cl: scl } : cc;
    return (
      <Button bare
        onClick={onClick}
        className="group relative flex flex-col items-center justify-center gap-1.5 dsr-control overflow-hidden pdt-cat-btn"
        style={{ ['--pdt-accent' as string]: accent.c, ['--pdt-accent-light' as string]: accent.cl }}
>
        <span className="pdt-cat-content">
          {/* الأيقونة على التدرّج مباشرة — من غير أي خلفية بيضا، كبيرة وواضحة */}
          <span className="pdt-cat-emoji">{cat.emoji}</span>
          <span className="pdt-cat-name">{cat.name}</span>
          <span className="pdt-cat-count">
            <Stable>{formatNumber(cat.count, 0)}</Stable>
          </span>
        </span>
      </Button>
    );
  };

  /* زرار قسم واحد — كبير، من غير خلفية بيضا ورا الأيقونة، وبيعرض ملء الشاشة */

  /* أعمدة وضع الجدول — نفس هيكل جدول العبوات والتغليف */
  const productColumns = [
    imageColumn<Product>({
      src: (p) => p.image || undefined,
      alt: (p) => p.name,
      emoji: (p) => p.emoji || '📦',
      fallback: <Package size={18} />,
    }),
    { key: 'code', header: 'الكود', align: 'start', render: (p: Product) => p.code },
    { key: 'sku', header: 'SKU', align: 'start', render: (p: Product) => p.sku || '—' },
    { key: 'name', header: 'الاسم', align: 'start', render: (p: Product) => p.name },
    { key: 'category', header: 'القسم', align: 'start', render: (p: Product) => p.category },
    { key: 'retail', header: 'سعر التجزئة', render: (p: Product) => <MoneyAmount plain value={p.retailPrice} /> },
    { key: 'wholesale', header: 'سعر الجملة', render: (p: Product) => <MoneyAmount plain value={p.wholesalePrice} /> },
    { key: 'qty', header: 'المخزون', render: (p: Product) => formatNumber(p.currentQuantity, 0) },
    actionsColumn<Product>((p) => [
      { onClick: () => setDetailsId(p.id), label: 'عرض', icon: <Eye size={14} />, kind: 'view' },
      { href: `${base}/products/${p.id}/edit`, label: 'تعديل', icon: <Edit size={14} />, kind: 'edit' },
    ]),
  ];

  return (
    <div data-section="products" style={moduleCssVars('products')}>
      {/* الهيدر الموحّد */}
      <SectionHeaderBar
        title="المنتجات"
        subtitle="إدارة المنتجات النهائية"
        icon={Package}
        color={sc}
        colorLight={scl}
        search={{ value: searchQuery, onChange: setSearchQuery }}
        searchPlaceholder="ابحث عن منتج بالاسم أو الكود أو SKU..."
        filtersOpen={showFilters}
        onToggleFilters={() => setShowFilters(!showFilters)}
        selectAction={
          <BlockRenderer
            id="list-selection-actions"
            slot="select"
            variant="with-select-all"
            selectionMode={selectionMode}
            selectedCount={selectedIds.length}
            color={sc}
            colorLight={scl}
            onToggleSelection={() => { setSelectionMode(!selectionMode); setSelectedIds([]); }}
            onBulkDelete={() => setBulkDeleteModal(true)}
            onImport={() => fileInputRef.current?.click()}
            onExport={handleExport}
            selectAll={{ label: 'تحديد الكل', icon: filteredProducts.length > 0 && filteredProducts.every((p) => selectedIds.includes(p.id)) ? 'check-square' : 'square', iconOnly: true, onClick: selectAllVisible }}
          />
        }
        importExport={
          <BlockRenderer
            id="list-selection-actions"
            slot="importExport"
            variant="with-select-all"
            selectionMode={selectionMode}
            selectedCount={selectedIds.length}
            color={sc}
            colorLight={scl}
            onToggleSelection={() => { setSelectionMode(!selectionMode); setSelectedIds([]); }}
            onBulkDelete={() => setBulkDeleteModal(true)}
            onImport={() => fileInputRef.current?.click()}
            onExport={handleExport}
            selectAll={{ label: 'تحديد الكل', icon: filteredProducts.length > 0 && filteredProducts.every((p) => selectedIds.includes(p.id)) ? 'check-square' : 'square', iconOnly: true, onClick: selectAllVisible }}
          />
        }
        statsActive={showStats}
        onToggleStats={() => setShowStats(!showStats)}
        titleActions={<ViewModeToggle mode={viewMode} onChange={setViewMode} />}
        primary="إضافة منتج جديد"
        primaryHref={`${base}/products/new`}
      />
      <FileInput accept="application/json" inputRef={fileInputRef} onChange={handleImport} />

      {/* لوحة الفلترة (تظهر عند الضغط) */}
      {showFilters && (
        <CardShell className="mb-6">
          <div className="card-body">
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Select
                label="الحالة"
                placeholder="الكل"
                className="flex-1 min-w-[var(--p-px-160)]"
                popupClassName="tinted-popup"
                value={activeFilter}
                onChange={(v) => setActiveFilter(v || '')}
                options={[
                  { value: '', label: 'الكل' },
                  { value: 'active', label: 'نشط' },
                  { value: 'inactive', label: 'غير نشط' },
                ]}
              />
              <Select
                label="حالة المخزون"
                placeholder="الكل"
                className="flex-1 min-w-[var(--p-px-160)]"
                popupClassName="tinted-popup"
                value={stockFilter}
                onChange={(v) => setStockFilter(v || '')}
                options={[
                  { value: '', label: 'الكل' },
                  { value: 'low', label: 'مخزون منخفض' },
                  { value: 'available', label: 'متوفر' },
                ]}
              />
              <Select
                label="نوع المنتج"
                placeholder="الكل"
                className="flex-1 min-w-[var(--p-px-160)]"
                popupClassName="tinted-popup"
                value={typeFilter}
                onChange={(v) => setTypeFilter((v || 'all') as 'all' | 'purchased' | 'manufactured')}
                options={[
                  { value: 'all', label: 'الكل' },
                  { value: 'manufactured', label: 'مُنتج تصنيع' },
                  { value: 'purchased', label: 'مشتري' },
                ]}
              />
              <Select
                label="ترتيب حسب"
                placeholder="الاسم (أ-ي)"
                className="flex-1 min-w-[var(--p-px-170)]"
                popupClassName="tinted-popup"
                value={sortBy}
                onChange={(v) => setSortBy(v || 'name-asc')}
                options={[
                  { value: 'name-asc', label: 'الاسم (أ-ي)' },
                  { value: 'name-desc', label: 'الاسم (ي-أ)' },
                  { value: 'category', label: 'القسم' },
                  { value: 'code', label: 'الكود' },
                  { value: 'sku', label: 'SKU' },
                  { value: 'stock-asc', label: 'المخزون (الأقل أولًا)' },
                  { value: 'stock-desc', label: 'المخزون (الأعلى أولًا)' },
                  { value: 'price-asc', label: 'السعر (الأقل أولًا)' },
                  { value: 'price-desc', label: 'السعر (الأعلى أولًا)' },
                ]}
              />
              <Button variant="primary" bare
                className="pdt-reset-btn pdt-auto-1"

                onClick={() => {
                  setActiveFilter('');
                  setStockFilter('');
                  setSelectedCategory('all');
                  setSortBy('name-asc');
                }}
               style={{ ['--pdt-dyn-1' as string]: sc, ['--pdt-dyn-1' as string]: sc }}>
                إعادة تعيين
              </Button>
            </div>
          </div>
        </CardShell>
      )}

      {/* الإحصائيات */}
      {showStats && (
        <StatRow>
          {statCards.map((card, index) => (
            <StatCard key={card.label} label={card.label} value={card.value} icon={card.icon} color={card.color} colorLight={card.colorLight} index={index} />
          ))}
        </StatRow>
      )}
      {/* تصفية حسب القسم — أزرار كبيرة بأيقونة مباشرة على التدرّج، وبتملّي عرض الصفحة */}
      <div className="mb-6 pdt-cat-panel" style={{ ['--pdt-sc' as string]: sc }}>
        <div className="flex items-center justify-between mb-4 pdt-cat-head">
          <div className="flex items-center gap-2">
            <span className="pdt-cat-icon">
              <Package size={18} color={PRODUCTS_COLORS.white} />
            </span>
            <h2 className="text-lg font-extrabold pdt-cat-title">تصفية حسب القسم</h2>
          </div>
          <span className="bravo-badge pdt-cat-count-badge">
            <Package size={15} />
            <Stable>{formatNumber(filteredProducts.length)}</Stable> منتج
          </span>
        </div>
        {/* شبكة بتملّي عرض الصفحة كلها: على الواسع 7 جنب بعض، وعلى الضيّق بتنزل لصفوف */}
        <div className="pdt-cat-grid">
          {categories.map((cat, i) => (
            <CategoryButton
              key={cat.id}
              cat={cat}
              onClick={() => setSelectedCategory(cat.id)}
            />
          ))}
        </div>
      </div>

      {/* قائمة المنتجات — شبكة أو جدول بنفس هيكل العبوات والتغليف */}
      {viewMode === 'table' ? (
        <CardShell>
          <DataTable
            columns={productColumns}
            data={filteredProducts}
            keyExtractor={(item) => item.id}
            isLoading={false}
            emptyMessage="لا توجد منتجات"
            emptyIcon={<Package size={34} />}
            tableClassName="p-4"
          />
        </CardShell>
      ) : (
        <>
      <div className={PRODUCT_GRID}>
        {filteredProducts.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            index={index}
            base={base}
            selectionMode={selectionMode}
            selected={selectedIds.includes(product.id)}
            onToggle={toggleSelect}
            onOpen={() => setDetailsId(product.id)}
            catCount={categories.find((c) => c.id === product.category)?.count ?? 0}
            design={design}
          />
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">
            <Package />
          </div>
          <p className="empty-state-title">لا توجد منتجات</p>
          <p className="empty-state-description">لم يتم العثور على منتجات تطابق البحث</p>
        </div>
      )}
        </>
      )}

      {/* مودال تأكيد الحذف الجماعي */}
      <DeleteConfirm
        isOpen={bulkDeleteModal}
        onCancel={() => setBulkDeleteModal(false)}
        onConfirm={handleBulkDelete}
        title={`حذف ${selectedIds.length} منتج`}
        headline={`${selectedIds.length} منتج`}
        effect={"هذه المنتجات سيتم حذفها نهائيًا."}
        warning={"الإجراء ده ما بيتترجعش."}
>
        <div className="rm-delete-card pdt-delete-list">
          {products.filter((p) => selectedIds.includes(p.id)).map((p) => (
            <div key={p.id} className="pdt-delete-row">
              <div className="pdt-delete-thumb">
                {p.image ? <Img src={p.image} alt="" className="pdt-delete-img" /> : (p.emoji || '📦')}
              </div>
              <span className="pdt-delete-name">
                {p.name}
              </span>
              <span className="font-mono pdt-delete-code" lang="en" dir="ltr">{p.code}</span>
            </div>
          ))}
        </div>
      </DeleteConfirm>

      {/* نافذة تفاصيل المنتج — كل البيانات بدون صفحة جديدة */}
      <EntityDetailsModal
        open={!!detailsId}
        onClose={() => setDetailsId(null)}
        kind="product"
        id={detailsId}
        sectionId={sectionId}
        initialData={toDetailsData(products.find((p) => p.id === detailsId))}
      />
    </div>
  );
}
