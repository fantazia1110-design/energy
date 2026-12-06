'use client';
import { Img } from '@/design/primitives/Image';
import React, { useEffect, useMemo, useState } from 'react';
import { FormModal } from '@/design/system/FormModal';
import ListPageTemplate from '@/components/templates/ListPageTemplate';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import { Field as Field } from '@/design/primitives/field/Field';
import Select from '@/design/primitives/field/Select';
import NumberField from '@/design/primitives/field/NumberField';
import { TextField, Textarea } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import DataTable from '@/design/primitives/table/DataTable';
import EmptyState from '@/design/primitives/feedback/EmptyState';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { useToast } from '@/design/primitives/feedback/Toast';
import ImagePicker from '@/design/primitives/field/ImagePicker';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { CardStat } from '@/design/primitives/card/SupplierCard';
import ViewModeToggle from '@/design/primitives/ViewModeToggle';
import { imageColumn } from '@/design/primitives/table/viewColumns';
import EntityDetailsModal, { toDetailsData } from '@/design/primitives/overlay/EntityDetailsModal';
import { formatDimensions, firstImage, formatPackagingMeta } from '@/lib/product-media';
import { useSectionList } from '@/lib/use-section-list';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { formatNumber } from '@/lib/utils';
import { getProgramCurrencySymbol } from '@/lib/number-format';
import { useAllUnits } from '@/lib/units';
import { useDbUnits } from '@/lib/use-db-units';
import { unitsInSettingsOrder } from '@/lib/unit-order';
import {
  AlertTriangle,
  Beaker,
  Box,
  Boxes,
  CircleDot,
  Edit,
  Eye,
  FlaskConical,
  Package,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { PKG_COLORS } from '@/design/pkg-palette';
import { WarehouseSelect, useWarehouseOptions } from './warehouse-select';
import { CardShell } from '@/design/primitives/Card';
import { usePolicyViewMode } from '@/design/control/usePolicyViewMode';

interface PackagingItem {
  id: string;
  code: string;
  name: { ar: string; en?: string };
  type: string | null;
  category: string | null;
  capacity: string | null;
  capacityUnitSymbol: string | null;
  currentPrice: string;
  currentQuantity: string;
  reservedQuantity: string;
  minStock: string;
  maxStock?: string | null;
  notes?: string | null;
  isPrintable?: boolean | null;
  barcode: string | null;
  /** مادة العبوة (PET / زجاج / كرتون ...) */
  material?: string | null;
  /** الأبعاد (jsonb) — نص حر أو أبعاد مُهيكلة */
  dimensions?: Record<string, unknown> | string | null;
  /** صور العبوة */
  images?: string[] | null;
}

const emptyForm = {
  name: '',
  code: '',
  type: '',
  category: '',
  capacity: '',
  capacityUnitId: '',
  currentPrice: '',
  currentQuantity: '',
  warehouseId: '',
  minStock: '',
  barcode: '',
  notes: '',
  material: '',
  dimensions: '',
  images: [] as string[],
};

/** أرقام العبوات: من غير كسور لو صحيحة */
const smartNum = (value: string | number | null | undefined) => {
  const n = Number(value ?? 0) || 0;
  return formatNumber(n, Number.isInteger(n) ? 0 : 2);
};

type StockState = 'ok' | 'low' | 'out';

const stockState = (qty: number, min: number): StockState =>
  qty <= 0 ? 'out' : qty <= min ? 'low' : 'ok';

const STOCK_LABEL: Record<StockState, string> = {
  ok: 'متوفر',
  low: 'قرب النفاد',
  out: 'غير متوفر',
};

/** شكل ونوع العبوة: أيقونة + تسمية عربية */
const TYPE_META: Record<string, { label: string; icon: typeof Package }> = {
  bag: { label: 'كيس', icon: ShoppingBag },
  jar: { label: 'برطمان', icon: Beaker },
  bottle: { label: 'زجاجة', icon: FlaskConical },
  cap: { label: 'غطاء', icon: CircleDot },
  box: { label: 'علبة', icon: Box },
  label: { label: 'ملصق', icon: Tag },
};

const typeMeta = (type: string | null) =>
  (type && TYPE_META[type.toLowerCase()]) || { label: type || 'عبوة', icon: Package };

/**
 * كارت العبوة — بنفس مكوّنات وتأثيرات كارت الموردين بالظبط:
 *   هيدر ملوّن (صورة + اسم + كود + شارات) ← صناديق إحصائية (السعر تحت الصورة) ← أزرار.
 */
function PackageCard({
  item,
  index,
  color,
  onOpen,
  onEdit,
  onRemove,
}: {
  item: PackagingItem;
  index: number;
  /** لون القسم (بنفسجي العبوات) */
  color: string;
  onOpen: () => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const img = firstImage(item.images);
  const qty = Number(item.currentQuantity) || 0;
  const min = Number(item.minStock) || 0;
  const reserved = Number(item.reservedQuantity) || 0;
  const price = Number(item.currentPrice) || 0;
  const state = stockState(qty, min);
  const t = typeMeta(item.type);
  const TypeIcon = t.icon;
  const sc = color;
  const tint = (pct: number) => `color-mix(in srgb, ${sc} ${pct}%, ${PKG_COLORS.white})`;
  const tone = state === 'ok' ? PKG_COLORS.green600 : state === 'low' ? PKG_COLORS.amber600 : PKG_COLORS.red600;
  const cardVars = {
    '--pkg-idle-shadow': 'var(--pkg-idle-shadow-central)',
    '--pkg-hover-shadow': `0 var(--p-px-32) var(--p-px-64) -18px ${sc}44, 0 0 0 var(--p-px-1) ${sc}22`,
    '--pkg-idle-border': `var(--p-px-2) solid color-mix(in srgb, ${sc} 38%, ${PKG_COLORS.white})`,
    '--pkg-hover-border': `var(--p-px-2-5) solid ${sc}88`,
  } as React.CSSProperties;

  return (
    <div
      className="bravo-pkg-card sup-card animate-slide-up pkg-auto-1"
      /* الكارت فيه زر «عرض» وزر «تعديل»؛ إعطاؤه role=button يعمل nested-interactive.
         فتح التفاصيل متاح بلوحة المفاتيح عبر زر «عرض» داخل الكارت. */
      onClick={onOpen}
      
     style={{ ['--pkg-dyn-1' as string]: `${0.05 + index * 0.06}s`, ['--pkg-dyn-2' as string]: `linear-gradient(180deg,
          color-mix(in srgb, ${sc} 16%, var(--pkg-white)) 0%,
          color-mix(in srgb, ${sc} 6%, var(--pkg-white)) 100%)`, ...cardVars }}>
      {/* لمعة عند المرور — تُرسم دائمًا، والظهور/الحركة في طبقة CSS */}
      <div
        data-shine
        aria-hidden="true"
        className="si-pkgv-1"
      />

      {/* الهيدر الملوّن — الصورة والاسم والكود والشارات */}
      <div
        className="sup-card-header pkg-auto-2"
        
       style={{ ['--pkg-dyn-3' as string]: `linear-gradient(135deg, ${sc} 0%, ${tint(64)} 100%)` }}>
        <div
          className="si-pkgv-2"
        />
        <div
          className="si-pkgv-3"
        />

        <div className="si-pkgv-4">
          <div
            className="si-pkgv-5 bravo-pkg-card-visual"
          >
            {img ? (
              <Img
                src={img}
                alt=""
                draggable={false}
                className="si-pkgv-6"
              />
            ) : (
              <span
                className="si-pkgv-7"
                aria-hidden="true"
              >
                <TypeIcon size={56} strokeWidth={1.5} />
              </span>
            )}
          </div>

          <div className="si-pkgv-8">
            <p
              className="si-pkgv-9"
            >
              {item.name?.ar || '—'}
            </p>
            <p
              className="si-pkgv-10"
            >
              {item.code}
            </p>
          </div>
        </div>

        <div className="sup-pills">
          <span className="sup-pill" data-tone="solid" style={{ ['--pill-c' as string]: tone }}>
            <CircleDot size={12} />
            {STOCK_LABEL[state]}
          </span>
          <span className="sup-pill" data-tone="solid" style={{ ['--pill-c' as string]: 'var(--pkg-blue-600)' }}>
            <TypeIcon size={12} />
            {t.label}
          </span>
          {item.category ? (
            <span className="sup-pill" data-tone="solid" style={{ ['--pill-c' as string]: 'var(--pkg-slate-700)' }}>
              {item.category}
            </span>
          ) : null}
          {reserved > 0 ? (
            <span className="sup-pill" data-tone="solid" style={{ ['--pill-c' as string]: 'var(--pkg-purple-600)' }}>
              محجوز {smartNum(reserved)}
            </span>
          ) : null}
        </div>
      </div>

      {/* BODY: صناديق الإحصائية — السعر تحت الصورة زي الموردين */}
      <div className="si-pkgv-11">
        <div className="sup-stat-list pkg-stat-list">
          <CardStat label="سعر الوحدة" value={<MoneyAmount plain value={price} decimals={2} />} tone={sc} />
          <CardStat label="المتوفر" value={smartNum(qty)} tone={tone} />
          <CardStat label="الحد الأدنى" value={smartNum(min)} tone={PKG_COLORS.slate600} />
        </div>
      </div>

      {/* ACTIONS FOOTER */}
      <div
        className="si-pkgv-12"
      >
        <Button variant="row"
          bare
          type="button"
          className="pkg-auto-3"
          
          title="عرض"
          onClick={(e) => {
            e.stopPropagation();
            onOpen();
          }}
         style={{ ['--btn-c' as string]: 'var(--pkg-blue-600)' }}>
          <Eye size={14} />
          <span>عرض</span>
        </Button>
        <Button variant="row"
          bare
          type="button"
          className="pkg-auto-4"
          
          title="تعديل"
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
         style={{ ['--btn-c' as string]: 'var(--pkg-amber-600)' }}>
          <Edit size={14} />
          <span>تعديل</span>
        </Button>
        <Button variant="row"
          bare
          type="button"
          className="pkg-auto-5"
          
          title="حذف"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
         style={{ ['--btn-c' as string]: 'var(--pkg-red-600)' }}>
          <Trash2 size={14} />
          <span>حذف</span>
        </Button>
      </div>
    </div>
  );
}

/** هيكل تحميل شبكة العبوات */
function PackageSkeletonGrid() {
  return (
    <div className="sup-grid" aria-hidden="true">
      {Array.from({ length: 6 }).map((_, i) => (
        <div className="pkg-skel" key={`pkg-skel-${i}`}>
          <div className="pkg-skel-media" />
          <div className="pkg-skel-body">
            <span className="pkg-skel-line w-85" />
            <span className="pkg-skel-line w-40" />
            <span className="pkg-skel-line w-60" />
            <span className="pkg-skel-line" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function PackagingView({
  sectionId,
  openNew,
}: {
  sectionId?: SectionId;
  /** صفحة /packaging/new: تفتح نافذة الإضافة على طول بدل ما تعرض القايمة الفاضية */
  openNew?: boolean;
}) {
  const { data, loading, refresh } = useSectionList<PackagingItem>('/api/packaging', sectionId);
  const toast = useToast();
  const currency = getProgramCurrencySymbol();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PackagingItem | null>(null);
  const warehouseOptions = useWarehouseOptions(sectionId);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterType, setFilterType] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStock, setFilterStock] = useState('');
  const [statsOpen, setStatsOpen] = useState(false);
  /* الافتراضي من التحكم المركزي (table_grid.defaultViewMode)، واختيار المستخدم يتفوّق عليه. */
  const policyViewMode = usePolicyViewMode('grid');
  const [viewOverride, setViewOverride] = useState<'grid' | 'table' | null>(null);
  const viewMode = viewOverride ?? policyViewMode;
  const setViewMode = setViewOverride;

  /** نافذة العرض الكامل للعبوة — نفس نافذة المنتجات/الموردين/المواد الخام */
  const [detail, setDetail] = useState<PackagingItem | null>(null);

  const rawUnits = useDbUnits();
  const { units: settingsUnits } = useAllUnits();
  /* ترتيب القائمة من الإعدادات، مع الإبقاء على معرّفات قاعدة البيانات */
  const units = useMemo(
    () => unitsInSettingsOrder(rawUnits, settingsUnits, [form.capacityUnitId]),
    [rawUnits, settingsUnits, form.capacityUnitId],
  );
  /* الافتراضي = أول وحدة في ترتيب الإعدادات، ويتحدّث مع أي تغيير في الترتيب */
  const defaultUnitIdRef = React.useRef<string | undefined>(undefined);
  React.useEffect(() => {
    const first = units[0]?.id;
    if (!first || editing) return;
    const previous = defaultUnitIdRef.current;
    if (!form.capacityUnitId || form.capacityUnitId === previous) {
      setForm((prev) => ({ ...prev, capacityUnitId: first }));
    }
    defaultUnitIdRef.current = first;
  }, [units, editing, form.capacityUnitId]);

  const types = useMemo(
    () => Array.from(new Set(data.map((p) => p.type).filter(Boolean))) as string[],
    [data]
  );
  const categories = useMemo(
    () => Array.from(new Set(data.map((p) => p.category).filter(Boolean))) as string[],
    [data]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.filter((p) => {
      if (q) {
        const name = (p.name?.ar || '').toLowerCase();
        const nameEn = (p.name?.en || '').toLowerCase();
        const code = (p.code || '').toLowerCase();
        const barcode = (p.barcode || '').toLowerCase();
        if (!name.includes(q) && !nameEn.includes(q) && !code.includes(q) && !barcode.includes(q)) return false;
      }
      if (filterType && p.type !== filterType) return false;
      if (filterCategory && p.category !== filterCategory) return false;
      if (filterStock) {
        const qty = Number(p.currentQuantity) || 0;
        const min = Number(p.minStock) || 0;
        const state = stockState(qty, min);
        if (filterStock !== state) return false;
      }
      return true;
    });
  }, [data, search, filterType, filterCategory, filterStock]);

  const totals = useMemo(() => {
    let value = 0;
    let qty = 0;
    let low = 0;
    for (const p of data) {
      const q = Number(p.currentQuantity) || 0;
      const min = Number(p.minStock) || 0;
      value += q * (Number(p.currentPrice) || 0);
      qty += q;
      if (q <= min) low += 1;
    }
    return { value, qty, low };
  }, [data]);

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  useEffect(() => {
    if (!openNew) return;
    /* فتح النموذج بناءً على طلب الصفحة الأب — التنفيذ في ميكروتاسك حتى لا نكتب الحالة
       بشكل متزامن داخل الـeffect (نفس نمط WarehousesView). */
    queueMicrotask(() => {
      setEditing(null);
      setForm(emptyForm);
      setModalOpen(true);
    });
  }, [openNew]);

  const openEdit = (p: PackagingItem) => {
    setEditing(p);
    setForm({
      name: p.name?.ar || '',
      code: p.code || '',
      type: p.type || '',
      category: p.category || '',
      capacity: p.capacity || '',
      capacityUnitId:
        units.find((u) => u.symbol === p.capacityUnitSymbol)?.id ||
        units.find((u) => p.capacityUnitSymbol && u.symbol === p.capacityUnitSymbol)?.id ||
        '',
      currentPrice: p.currentPrice || '',
      currentQuantity: p.currentQuantity || '',
      warehouseId: (p as { warehouseId?: string }).warehouseId || '',
      minStock: p.minStock || '',
      barcode: p.barcode || '',
      notes: p.notes || '',
      material: p.material || '',
      dimensions: formatDimensions(p.dimensions),
      images: Array.isArray(p.images) ? (p.images as string[]) : [],
    });
    setModalOpen(true);
  };

  const openDetail = (p: PackagingItem) => setDetail(p);

  const save = async () => {
    if (!form.name.trim()) {
      toast.error('اسم صنف التعبئة مطلوب');
      return;
    }
    setSaving(true);
    try {
      const url = editing ? `/api/packaging/${editing.id}` : '/api/packaging';
      const method = editing ? 'PUT' : 'POST';
      const body: Record<string, unknown> = {
        name: { ar: form.name.trim() },
        code: form.code.trim() || undefined,
        type: form.type.trim() || undefined,
        category: form.category.trim() || undefined,
        capacity: form.capacity ? Number(form.capacity) : undefined,
        capacityUnitId: form.capacityUnitId || undefined,
        currentPrice: form.currentPrice ? Number(form.currentPrice) : undefined,
        minStock: form.minStock ? Number(form.minStock) : undefined,
        barcode: form.barcode.trim() || undefined,
        notes: form.notes.trim() || undefined,
        material: form.material.trim() || undefined,
        dimensions: form.dimensions.trim() || undefined,
        images: form.images?.length ? form.images : [],
        section: sectionId,
      };
      if (!editing) body.currentQuantity = form.currentQuantity ? Number(form.currentQuantity) : 0;
      body.warehouseId = form.warehouseId || undefined;
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!json?.success) {
        toast.error(json?.error || 'فشل الحفظ');
        return;
      }
      toast.success(editing ? 'تم تحديث صنف التعبئة' : 'تم إضافة صنف التعبئة');
      setModalOpen(false);
      setDetail(null);
      refresh();
    } catch {
      toast.error('حدث خطأ أثناء الحفظ');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p: PackagingItem) => {
    if (!confirm(`حذف ${p.name?.ar}؟`)) return;
    try {
      const res = await fetch(`/api/packaging/${p.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!json?.success) {
        toast.error(json?.error || 'فشل الحذف');
        return;
      }
      toast.success('تم حذف صنف التعبئة');
      setDetail(null);
      refresh();
    } catch {
      toast.error('حدث خطأ أثناء الحذف');
    }
  };

  const color = MODULE_COLORS.packaging;

  /* أعمدة وضع الجدول (اختياري) */
  const columns = [
      imageColumn<PackagingItem>({
        src: (p) => firstImage(p.images) || undefined,
        alt: (p) => p.name?.ar || '',
        fallback: <Package size={18} />,
      }),
      { key: 'code', header: 'الكود', align: 'start', render: (p: PackagingItem) => p.code },
      { key: 'name', header: 'الاسم', align: 'start', render: (p: PackagingItem) => p.name?.ar },
      { key: 'type', header: 'النوع', render: (p: PackagingItem) => (p.type ? typeMeta(p.type).label : '—') },
      { key: 'category', header: 'التصنيف', align: 'start', render: (p: PackagingItem) => p.category || '—' },
      {
        key: 'meta',
        header: 'الحجم والمادة',
        align: 'start',
        render: (p: PackagingItem) =>
          formatPackagingMeta({
            capacity: p.capacity ? smartNum(p.capacity) : null,
            capacityUnit: p.capacityUnitSymbol,
            material: p.material,
            dimensions: formatDimensions(p.dimensions),
          }) || '—',
      },
      { key: 'price', header: 'السعر', render: (p: PackagingItem) => formatNumber(Number(p.currentPrice), 2) },
      { key: 'qty', header: 'المتوفر', render: (p: PackagingItem) => smartNum(p.currentQuantity) },
      { key: 'reserved', header: 'المحجوز', render: (p: PackagingItem) => smartNum(p.reservedQuantity) },
      { key: 'min', header: 'الحد الأدنى', render: (p: PackagingItem) => smartNum(p.minStock) },
      {
        key: 'actions',
        header: 'إجراءات',
        className: 'rm-col-actions',
        render: (p: PackagingItem) => (
          <div className="flex gap-2">
            <Button variant="row"
              bare
              onClick={() => openDetail(p)}
              className="pkg-auto-3"
              
              title="عرض"
             style={{ ['--btn-c' as string]: 'var(--pkg-blue-600)' }}>
              <Eye size={17} />
              <span>عرض</span>
            </Button>
            <Button variant="row"
              bare
              onClick={() => openEdit(p)}
              className="pkg-auto-4"
              
              title="تعديل"
             style={{ ['--btn-c' as string]: 'var(--pkg-amber-600)' }}>
              <Edit size={17} />
              <span>تعديل</span>
            </Button>
            <Button variant="row"
              bare
              onClick={() => remove(p)}
              className="pkg-auto-5"
              
              title="حذف"
             style={{ ['--btn-c' as string]: 'var(--pkg-red-600)' }}>
              <Trash2 size={17} />
              <span>حذف</span>
            </Button>
          </div>
        ),
      },
  ];

  const filters = (
    <div className="pkg-filter-bar">
      <div className="pkg-filter-field">
        <span>النوع</span>
        <Select
          value={filterType}
          onChange={setFilterType}
          placeholder="كل الأنواع"
          options={[
            { value: '', label: 'كل الأنواع' },
            ...types.map((t) => ({ value: t, label: typeMeta(t).label })),
          ]}
        />
      </div>
      <div className="pkg-filter-field">
        <span>التصنيف</span>
        <Select
          value={filterCategory}
          onChange={setFilterCategory}
          placeholder="كل التصنيفات"
          options={[
            { value: '', label: 'كل التصنيفات' },
            ...categories.map((c) => ({ value: c, label: c })),
          ]}
        />
      </div>
      <div className="pkg-filter-field">
        <span>حالة المخزون</span>
        <Select
          value={filterStock}
          onChange={setFilterStock}
          placeholder="كل الحالات"
          options={[
            { value: '', label: 'كل الحالات' },
            { value: 'ok', label: 'متوفر' },
            { value: 'low', label: 'قرب النفاد' },
            { value: 'out', label: 'غير متوفر' },
          ]}
        />
      </div>
      <span className="pkg-filter-count">
        {formatNumber(filtered.length, 0)} من {formatNumber(data.length, 0)} صنف
      </span>
      <Button variant="row"
        bare
        type="button"
        className="pkg-auto-6"
        
        onClick={() => {
          setFilterType('');
          setFilterCategory('');
          setFilterStock('');
          setSearch('');
        }}
       style={{ ['--btn-c' as string]: 'var(--pkg-slate-500)' }}>
        <X size={17} />
        <span>مسح الفلاتر</span>
      </Button>
    </div>
  );

  const viewToggle = <ViewModeToggle mode={viewMode} onChange={setViewMode} />;

  const stats = (
    <>
      <StatCard
        label="أصناف التعبئة"
        value={formatNumber(data.length, 0)}
        icon={<Package size={22} />}
        color={color.main}
        colorLight={color.light}
        index={0}
      />
      <StatCard
        label="قيمة المخزون"
        value={<MoneyAmount plain value={totals.value} />}
        icon={<Wallet size={22} />}
        color={PKG_COLORS.green600}
        colorLight={PKG_COLORS.green400}
        index={1}
      />
      <StatCard
        label="تحت الحد الأدنى"
        value={formatNumber(totals.low, 0)}
        subtitle={totals.low > 0 ? 'تحتاج إعادة طلب' : 'كل الأصناف آمنة'}
        icon={<AlertTriangle size={22} />}
        color={PKG_COLORS.red600}
        colorLight={PKG_COLORS.red400}
        index={2}
      />
      <StatCard
        label="إجمالي المتوفر"
        value={formatNumber(totals.qty, 0)}
        icon={<Boxes size={22} />}
        color={PKG_COLORS.blue600}
        colorLight={PKG_COLORS.blue400}
        index={3}
      />
    </>
  );

  return (
    <div data-section="packaging" style={moduleCssVars('packaging')}>
      <ListPageTemplate
        title="العبوات والتغليف"
        subtitle="إدارة أصناف التعبئة والتغليف"
        icon={Package}
        color={color.main}
        colorLight={color.light}
        search={{ value: search, onChange: setSearch }}
        searchPlaceholder="ابحث بالاسم أو الكود أو الباركود..."
        filters={filters}
        filtersOpen={filtersOpen}
        onToggleFilters={() => setFiltersOpen((v) => !v)}
        stats={stats}
        showStats={statsOpen}
        onToggleStats={() => setStatsOpen((v) => !v)}
        primary="إضافة صنف"
        primaryOnClick={openAdd}
        titleActions={viewToggle}
        columns={columns}
        data={filtered}
        keyExtractor={(p) => p.id}
        onRowClick={openDetail}
        isLoading={loading}
        emptyMessage="لا توجد أصناف تعبئة"
      >
        {viewMode === 'table' ? (
          <CardShell>
            <DataTable
              columns={columns}
              data={filtered}
              keyExtractor={(p) => p.id}
              onRowClick={openDetail}
              isLoading={loading}
              emptyMessage="لا توجد أصناف تعبئة"
              emptyIcon={<Package size={34} />}
              tableClassName="p-4"
            />
          </CardShell>
        ) : loading ? (
          <PackageSkeletonGrid />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={data.length === 0 ? 'لا توجد أصناف تعبئة' : 'مفيش نتائج مطابقة'}
            description={
              data.length === 0
                ? 'ابدأ بإضافة أول صنف تعبئة وحدّد صورته وسعره ونوعه.'
                : 'جرّب تغيير كلمة البحث أو مسح الفلاتر.'
            }
            icon={<Package size={34} />}
          />
        ) : (
          <div className="sup-grid">
            {filtered.map((p, i) => (
              <PackageCard
                key={p.id}
                item={p}
                index={i}
                color={color.main}
                onOpen={() => openDetail(p)}
                onEdit={() => openEdit(p)}
                onRemove={() => remove(p)}
              />
            ))}
          </div>
        )}
      </ListPageTemplate>

      {/* نافذة تفاصيل العبوة — نفس شكل باقي الأقسام: مجموعات + أيقونات + شارات عملة */}
      <EntityDetailsModal
        open={!!detail}
        onClose={() => setDetail(null)}
        kind="packaging"
        id={detail?.id ?? null}
        sectionId={sectionId}
        initialData={toDetailsData(detail)}
        editLabel="تعديل العبوة"
        onEdit={() => { if (detail) openEdit(detail); }}
        onDelete={() => { if (detail) remove(detail); }}
      />

      {/* نافذة الإضافة/التعديل */}
      <FormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'تعديل صنف تعبئة' : 'إضافة صنف تعبئة'}
        subtitle="الاسم والوحدة والسعة والسعر"
        icon={Package}
        footer={
          <>
            <HeaderActionButton
              label={saving ? 'جاري الحفظ...' : 'حفظ'}
              icon={saving ? <span className="loading-spinner w-4 h-4" /> : <Plus size={20} />}
              color={color.main}
              colorLight={color.light}
              index={0}
              onClick={save}
              disabled={saving}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color={PKG_COLORS.red600}
              colorLight={PKG_COLORS.red100}
              index={1}
              onClick={() => setModalOpen(false)}
            />
          </>
        }
      >
          <Field label={<>الاسم</>} required>
            <TextField bare value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
          </Field>
          <Field label={<>الكود</>}>
            <TextField bare value={form.code} onChange={(v) => setForm({ ...form, code: v })} />
          </Field>
          <Field label={<>النوع</>}>
            <Select
              value={form.type}
              onChange={(v) => setForm({ ...form, type: v })}
              placeholder="اختر النوع"
              options={Object.entries(TYPE_META).map(([value, meta]) => ({ value, label: meta.label }))}
            />
          </Field>
          <Field label={<>التصنيف</>}>
            <TextField
              bare
              value={form.category}
              onChange={(v) => setForm({ ...form, category: v })}
            />
          </Field>
          <Field label={<>السعة</>}>
            <TextField
              bare
              type="number"
              value={form.capacity}
              onChange={(v) => setForm({ ...form, capacity: v })}
            />
          </Field>
          <Field label={<>وحدة السعة</>}>
            <Select
              value={form.capacityUnitId}
              onChange={(v) => setForm({ ...form, capacityUnitId: v })}
              placeholder="اختر الوحدة"
              options={units.map((u) => ({ value: u.id, label: u.symbol }))}
            />
          </Field>
          <Field label={<>السعر</>}>
            <NumberField value={form.currentPrice} onChange={(v) => setForm({ ...form, currentPrice: v })} />
          </Field>
          {!editing && (
            <Field label={<>الكمية الابتدائية</>}>
              <NumberField value={form.currentQuantity} onChange={(v) => setForm({ ...form, currentQuantity: v })} />
            </Field>
          )}
          <WarehouseSelect
            plainLabel
            value={form.warehouseId}
            onChange={(v) => setForm({ ...form, warehouseId: v })}
            options={warehouseOptions}
            hint="الكمية الابتدائية تُسجَّل في هذا المستودع."
          />
          <Field label={<>الحد الأدنى</>}>
            <NumberField value={form.minStock} onChange={(v) => setForm({ ...form, minStock: v })} />
          </Field>
          <Field label={<>الباركود</>}>
            <TextField bare value={form.barcode} onChange={(v) => setForm({ ...form, barcode: v })} />
          </Field>
          <Field label={<>ملاحظات</>} className="md:col-span-2">
            <Textarea bare value={form.notes} onChange={(v) => setForm({ ...form, notes: v })} />
          </Field>
          <Field label={<>مادة العبوة</>}>
            <TextField
              bare
              value={form.material}
              onChange={(v) => setForm({ ...form, material: v })}
              placeholder="PET — بلاستيك"
            />
          </Field>
          <Field label={<>الأبعاد</>}>
            <TextField
              bare
              value={form.dimensions}
              onChange={(v) => setForm({ ...form, dimensions: v })}
              placeholder="الطول: 10 · العرض: 5 · الارتفاع: 20"
            />
          </Field>
          <div className="md:col-span-2">
            <ImagePicker
              value={form.images ?? []}
              onChange={(next) => setForm({ ...form, images: next })}
              label="صورة العبوة"
              hint="تظهر بشكل كبير في كارت العبوة وفي نافذة التفاصيل وفي تقرير نواقص التصنيع"
              max={3}
              aspect="square"
            />
          </div>
      </FormModal>
    </div>
  );
}
