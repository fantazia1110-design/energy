'use client';

import { ButtonLink } from '@/design/primitives/Button';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, ArrowRight, Barcode, Boxes, Coins, DollarSign, Hash, LayoutGrid, Package, Plus, Ruler, Save, Star, StickyNote, Tags, ToggleLeft, Trash2, X } from 'lucide-react';
import PageHeader from '@/components/shell/PageHeader';
import { FormCard } from '@/design/primitives/Card';
import { FormFooter } from '@/design/primitives/Card';
import ProductBarcodesPanel from '@/components/products/ProductBarcodesPanel';
import ImagePicker from '@/design/primitives/field/ImagePicker';
import { Field as Field } from '@/design/primitives/field/Field';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import Select from '@/design/primitives/field/Select';
import MeasureField from '@/design/primitives/field/MeasureField';
import NumberField from '@/design/primitives/field/NumberField';
import { TextField, Textarea } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { useToast } from '@/design/primitives/feedback/Toast';
import { getLocalizedName } from '@/lib/localization';
import { formatNumber } from '@/lib/utils';
import { categoriesForSection } from '@/lib/category-store';
import { toApiNumber } from '@/lib/display-format';
import { useAllUnits } from '@/lib/units';
import { useDbUnits } from '@/lib/use-db-units';
import { unitsInSettingsOrder } from '@/lib/unit-order';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { PRDF_COLORS } from '@/design/palette/screens/production';
import { WarehouseSelect, useWarehouseOptions } from './warehouse-select';
import { CardShell } from '@/design/primitives/Card';
import { FormPage, FormProgress } from '@/design/system/FormPage';

const SC = MODULE_COLORS.products.main;
const SC_LIGHT = MODULE_COLORS.products.light;

interface ProductForm {
  section: string;
  code: string;
  sku: string;
  nameAr: string;
  categoryId: string;
  productType: string;
  barcode: string;
  formulaId: string;
  unitId: string;
  packageUnitId: string;
  density: string;
  packageSize: string;
  productionCost: string;
  wholesalePrice: string;
  retailPrice: string;
  currentQuantity: string;
  warehouseId: string;
  minStock: string;
  description: string;
  isActive: boolean;
  images: string[];
}

interface PkgLink {
  id: string;
  packagingItemId: string;
  quantity: string;
  isDefault: boolean;
  name: { ar: string } | string;
  code?: string | null;
  currentQuantity?: string | null;
  currentPrice?: string | null;
}

interface PkgOption {
  id: string;
  name: { ar: string } | string;
  code?: string | null;
}

const emptyForm = (section?: SectionId): ProductForm => ({
  section: section ?? 'perfumes',
  code: '',
  sku: '',
  nameAr: '',
  categoryId: '',
  productType: 'purchased',
  barcode: '',
  formulaId: '',
  unitId: '',
  packageUnitId: '',
  density: '',
  packageSize: '',
  productionCost: '0',
  wholesalePrice: '0',
  retailPrice: '0',
  currentQuantity: '0',
  warehouseId: '',
  minStock: '0',
  description: '',
  isActive: true,
  images: [],
});

export default function ProductFormView({
  sectionId,
  id,
}: {
  sectionId?: SectionId;
  id?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const isEdit = !!id;
  const [form, setForm] = useState<ProductForm>(emptyForm(sectionId));
  const [categories, setCategories] = useState<{ id: string; name: { ar: string } }[]>([]);
  const rawUnits = useDbUnits();
  const { units: settingsUnits } = useAllUnits();
  /* الوحدات المعروضة = وحدات الإعدادات بنفس ترتيبها، ومعرّف كل وحدة من قاعدة البيانات */
  const units = useMemo(
    () => unitsInSettingsOrder(rawUnits, settingsUnits, [form.unitId, form.packageUnitId]),
    [rawUnits, settingsUnits, form.unitId, form.packageUnitId],
  );
  /* بدون اختيار صريح: الوحدة الأولى في ترتيب الإعدادات هي الافتراضية،
     وتتبع الترتيب الجديد لو اتغيّر من شاشة الإعدادات. */
  const defaultUnitIdRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    const first = units[0]?.id;
    if (!first || isEdit) return;
    const previous = defaultUnitIdRef.current;
    if (!form.unitId || form.unitId === previous) {
      setForm((prev) => ({ ...prev, unitId: first }));
    }
    defaultUnitIdRef.current = first;
  }, [units, isEdit, form.unitId]);
  useEffect(()=>{
    if(id)return;
    const source=new URLSearchParams(window.location.search).get('formulaId');
    if(!source)return;
    let alive=true;
    void fetch(`/api/formulas/${encodeURIComponent(source)}`,{cache:'no-store'}).then(r=>r.json()).then(json=>{
      if(!alive||!json.success)return;
      const formula=json.data;
      setForm(prev=>({...prev,formulaId:source,productType:'manufactured',nameAr:typeof formula.name==='string'?formula.name:formula.name?.ar || '',currentQuantity:'0'}));
    }).catch(()=>{});
    return()=>{alive=false;};
  },[id]);
  const warehouseOptions = useWarehouseOptions(sectionId);
  const [formulas, setFormulas] = useState<{ id: string; name: { ar: string } | string }[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [pkgLinks, setPkgLinks] = useState<PkgLink[]>([]);
  const [pkgOptions, setPkgOptions] = useState<PkgOption[]>([]);
  const [pkgItemId, setPkgItemId] = useState('');
  const [pkgQty, setPkgQty] = useState('1');
  const [pkgSaving, setPkgSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadCategories = async () => {
      const section = sectionId || form.section;
      try {
        const res = await fetch(`/api/categories?type=product&section=${section}`, { cache: 'no-store' });
        const json = await res.json();
        let list = json?.success ? json.data || [] : [];
        /* لو مفيش تصنيفات منتجات في قاعدة البيانات، ننشئ نفس تصنيفات القسم
           المحلية (المستخدمة في التركيبات) عشان القائمة ما تفضلش فاضية. */
        if (!cancelled && list.length === 0) {
          const local = categoriesForSection(section);
          if (local.length > 0) {
            const created = await Promise.all(
              local.map(async (c) => {
                try {
                  const r = await fetch('/api/categories', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name: { ar: c.name }, type: 'product', section }),
                  });
                  const j = await r.json();
                  return j?.success ? j.data : null;
                } catch {
                  return null;
                }
              })
            );
            list = created.filter(Boolean);
          }
        }
        if (!cancelled) setCategories(list);
      } catch {
        /* ignore */
      }
    };
    void loadCategories();
    return () => {
      cancelled = true;
    };
  }, [sectionId, form.section]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/products/${id}`, { cache: 'no-store' });
        const json = await res.json();
        if (!cancelled && json?.success && json.data) {
          const d = json.data;
          setForm({
            section: String(d.section ?? sectionId ?? 'perfumes'),
            code: String(d.code ?? ''),
            sku: String(d.sku ?? ''),
            nameAr: String(d.name?.ar ?? ''),
            categoryId: String(d.categoryId ?? ''),
            productType: String(d.productType ?? 'purchased'),
            barcode: String(d.barcode ?? ''),
            formulaId: String(d.formulaId ?? ''),
            unitId: String(d.unitId ?? ''),
            packageUnitId: String(d.packageUnitId ?? ''),
            density: d.density != null ? String(d.density) : '',
            packageSize: d.packageSize != null ? String(d.packageSize) : '',
            productionCost: String(d.productionCost ?? '0'),
            wholesalePrice: String(d.wholesalePrice ?? '0'),
            retailPrice: String(d.retailPrice ?? '0'),
            currentQuantity: String(d.currentQuantity ?? '0'),
            warehouseId: String(d.warehouseId ?? ''),
            minStock: String(d.minStock ?? '0'),
            description: String(d.description?.ar ?? ''),
            isActive: d.isActive !== false,
            images: Array.isArray(d.images) ? (d.images as string[]) : [],
          });
        } else if (!cancelled) {
          toast.error('تعذر التحميل', json?.error || 'المنتج غير موجود');
        }
      } catch {
        if (!cancelled) toast.error('خطأ في الاتصال', 'تعذر تحميل بيانات المنتج');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const rf = await fetch(`/api/formulas?section=${sectionId || form.section}&limit=100`, { cache: 'no-store' });
        const jf = await rf.json();
        if (!cancelled && jf?.success) setFormulas(jf.data || []);
      } catch { /* ignore */ }
    };
    void load();
    return () => { cancelled = true; };
  }, [sectionId, form.section]);

  // قائمة أصناف التعبئة المتاحة للربط
  useEffect(() => {
    let cancelled = false;
    fetch('/api/packaging?limit=500', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled) setPkgOptions(json?.success ? json.data || [] : []);
      })
      .catch(() => {
        if (!cancelled) setPkgOptions([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // العبوات المرتبطة بالمنتج (للمنتج المحفوظ فقط)
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    fetch(`/api/products/${id}/packaging`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled) setPkgLinks(json?.success ? json.data || [] : []);
      })
      .catch(() => {
        if (!cancelled) setPkgLinks([]);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const reloadPkgLinks = () => {
    if (!id) return;
    fetch(`/api/products/${id}/packaging`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => setPkgLinks(json?.success ? json.data || [] : []))
      .catch(() => setPkgLinks([]));
  };

  const addPkgLink = async () => {
    if (!id || !pkgItemId) {
      toast.warning('بيانات ناقصة', 'اختر صنف التعبئة أولاً');
      return;
    }
    if ((parseFloat(pkgQty) || 0) <= 0) {
      toast.warning('بيانات ناقصة', 'كمية التعبئة لكل وحدة يجب أن تكون أكبر من صفر');
      return;
    }
    setPkgSaving(true);
    try {
      const res = await fetch(`/api/products/${id}/packaging`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ packagingItemId: pkgItemId, quantity: pkgQty, isDefault: pkgLinks.length === 0 }),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success('تم الربط', json.message || 'تم ربط صنف التعبئة بالمنتج');
        setPkgItemId('');
        setPkgQty('1');
        reloadPkgLinks();
      } else {
        toast.error('فشل الربط', json?.error || 'تعذر ربط صنف التعبئة');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setPkgSaving(false);
    }
  };

  const removePkgLink = async (packagingItemId: string) => {
    if (!id) return;
    try {
      const res = await fetch(
        `/api/products/${id}/packaging?packagingItemId=${packagingItemId}`,
        { method: 'DELETE' }
      );
      const json = await res.json();
      if (json?.success) {
        toast.success('تم الفصل', json.message || 'تم فصل صنف التعبئة');
        reloadPkgLinks();
      } else {
        toast.error('فشل الفصل', json?.error || 'تعذر فصل صنف التعبئة');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    }
  };

  const setDefaultPkg = async (packagingItemId: string) => {
    if (!id) return;
    const current = pkgLinks.find((l) => l.packagingItemId === packagingItemId);
    try {
      await fetch(`/api/products/${id}/packaging`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packagingItemId,
          quantity: current?.quantity || '1',
          isDefault: true,
        }),
      });
      reloadPkgLinks();
    } catch {
      /* ignore */
    }
  };

  const set = <K extends keyof ProductForm>(key: K, value: ProductForm[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nameAr.trim()) {
      toast.warning('بيانات ناقصة', 'اسم المنتج مطلوب');
      return;
    }
    if (!sectionId && !form.section) {
      toast.warning('بيانات ناقصة', 'القسم مطلوب');
      return;
    }
    setSaving(true);
    try {
      const body = {
        section: sectionId || form.section,
        code: form.code || undefined,
        sku: form.sku || undefined,
        name: { ar: form.nameAr.trim() },
        categoryId: form.categoryId || undefined,
        productType: form.productType,
        barcode: form.barcode.trim() || undefined,
        formulaId: form.formulaId || undefined,
        unitId: form.unitId || undefined,
        packageUnitId: form.packageUnitId || undefined,
        density: form.density ? toApiNumber(form.density, 6) : undefined,
        description: form.description ? { ar: form.description } : undefined,
        packageSize: form.packageSize ? toApiNumber(form.packageSize, 4) : undefined,
        productionCost: toApiNumber(form.productionCost, 4),
        wholesalePrice: toApiNumber(form.wholesalePrice, 4),
        retailPrice: toApiNumber(form.retailPrice, 4),
        currentQuantity: toApiNumber(form.currentQuantity, 4),
        warehouseId: form.warehouseId || undefined,
        minStock: toApiNumber(form.minStock, 4),
        isActive: form.isActive,
        images: form.images?.length ? form.images : undefined,
      };
      const res = await fetch(isEdit ? `/api/products/${id}` : '/api/products', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success(isEdit ? 'تم الحفظ' : 'تمت الإضافة', isEdit ? 'تم تحديث المنتج' : 'أُضيف المنتج بنجاح');
        const newId = isEdit ? id : json.data?.id;
        router.push(newId ? `${base}/products/${newId}` : `${base}/products`);
      } else {
        toast.error('فشل الحفظ', json?.error || 'حدث خطأ أثناء الحفظ');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div data-section="products" className="form-tinted" style={moduleCssVars('products')}>
      <PageHeader
        icon={<Package />}
        title={isEdit ? 'تعديل المنتج' : 'إضافة منتج جديد'}
        subtitle={isEdit ? 'تحديث بيانات المنتج والأسعار' : 'تسجيل منتج جديد في قاعدة البيانات'}
        actions={
          <ButtonLink variant="back" href={isEdit ? `${base}/products/${id}` : `${base}/products`} >
            <ArrowRight size={18} />
            رجوع
          </ButtonLink>
        }
      />

      {loading ? (
        <CardShell className="card-body text-center py-16 font-bold text-[color:var(--c-slate-500)]">جاري التحميل...</CardShell>
      ) : (
        <>
        <FormPage
          onSubmit={submit}
          grid={false}
          title="بيانات المنتج"
          subtitle="الاسم والقسم مطلوبان، والأسعار تُستخدم في الفواتير"
          icon={Package}
          progress={
              <FormProgress
                done={[!!form.nameAr?.trim(), ...(sectionId ? [] : [!!form.section])].filter(Boolean).length}
                total={sectionId ? 1 : 2}
              />
            }
            footer={
              <FormFooter align="start">
                <HeaderActionButton
                  label={saving ? 'جاري الحفظ...' : isEdit ? 'حفظ التعديلات' : 'إضافة المنتج'}
                  icon={saving ? <span className="loading-spinner w-4 h-4" /> : <Save size={20} />}
                  color={SC}
                  colorLight={SC_LIGHT}
                  index={0}
                  type="submit"
                  disabled={saving}
                />
                <HeaderActionButton
                  label="إلغاء"
                  icon={<X size={20} />}
                  color={PRDF_COLORS.red600}
                  colorLight={PRDF_COLORS.red100}
                  index={1}
                  href={isEdit ? `${base}/products/${id}` : `${base}/products`}
                />
              </FormFooter>
            }
          >
            <div className="form-grid-2">
              {!sectionId && (
                <Field label={<><FieldIcon><LayoutGrid size={15} /></FieldIcon>القسم</>} required htmlFor="section">
                  <Select
                    options={[
                      { value: 'perfumes', label: 'قسم العطور' },
                      { value: 'cosmetics', label: 'قسم التجميل' },
                      { value: 'detergents', label: 'قسم المنظفات' },
                    ]}
                    value={form.section}
                    onChange={(v) => set('section', v)}
                  />
                </Field>
              )}
              <Field label={<><FieldIcon><Package size={15} /></FieldIcon>اسم المنتج</>} required htmlFor="nameAr">
                <TextField bare id="nameAr" value={form.nameAr} onChange={(v) => set('nameAr', v)} />
              </Field>
              <div  className="prdf-auto-2">
                <ImagePicker
                  value={form.images ?? []}
                  onChange={(next) => set('images', next)}
                  label="صورة المنتج"
                  hint="تظهر في قائمة المنتجات وفي بطاقة المنتج وفي تقرير نواقص التصنيع"
                  max={4}
                  aspect="square"
                />
              </div>
              <Field label={<><FieldIcon><Hash size={15} /></FieldIcon>الكود</>} htmlFor="code">
                <TextField bare id="code" dir="ltr" value={form.code} onChange={(v) => set('code', v)} />
              </Field>
              <Field label={<><FieldIcon><Barcode size={15} /></FieldIcon>SKU</>} htmlFor="sku">
                <TextField bare id="sku" dir="ltr" value={form.sku} onChange={(v) => set('sku', v)} />
              </Field>
              <Field label={<><FieldIcon><Tags size={15} /></FieldIcon>التصنيف</>} htmlFor="categoryId">
                <Select
                  placeholder="بدون تصنيف"
                  options={categories.map((c) => ({ value: c.id, label: getLocalizedName(c.name) }))}
                  value={form.categoryId}
                  onChange={(v) => set('categoryId', v)}
                  searchable
                  searchPlaceholder="ابحث باسم التصنيف..."
                />
              </Field>
              <Field label={<><FieldIcon><Tags size={15} /></FieldIcon>نوع المنتج</>} htmlFor="productType">
                <Select
                  options={[
                    { value: 'purchased', label: 'مشترى (جاهز)' },
                    { value: 'manufactured', label: 'مصنع (داخلي)' },
                  ]}
                  value={form.productType}
                  onChange={(v) => set('productType', v)}
                />
              </Field>
              <Field label={<><FieldIcon><Barcode size={15} /></FieldIcon>الباركود</>} htmlFor="barcode">
                <TextField bare id="barcode" dir="ltr" value={form.barcode} onChange={(v) => set('barcode', v)} />
              </Field>
              {form.productType === 'manufactured' && (
                <Field label={<><FieldIcon><Hash size={15} /></FieldIcon>التركيبة</>} htmlFor="formulaId">
                  <Select
                    placeholder="بدون تركيبة"
                    options={formulas.map((f) => ({ value: f.id, label: typeof f.name === 'string' ? f.name : (f.name?.ar || f.id) }))}
                    value={form.formulaId}
                    onChange={(v) => set('formulaId', v)}
                    searchable
                  />
                </Field>
              )}
              <Field label={<><FieldIcon><Ruler size={15} /></FieldIcon>وحدة القياس</>} htmlFor="unitId">
                <Select
                  placeholder="بدون وحدة"
                  options={units.map((u) => ({ value: u.id, label: u.symbol }))}
                  value={form.unitId}
                  onChange={(v) => set('unitId', v)}
                />
              </Field>
              <Field label={<><FieldIcon><Ruler size={15} /></FieldIcon>وحدة العبوة</>} htmlFor="packageUnitId">
                <Select
                  placeholder="بدون وحدة"
                  options={units.map((u) => ({ value: u.id, label: u.symbol }))}
                  value={form.packageUnitId}
                  onChange={(v) => set('packageUnitId', v)}
                />
              </Field>
              <Field label={<><FieldIcon><Ruler size={15} /></FieldIcon>الكثافة (g/mL)</>} htmlFor="density">
                <NumberField id="density" value={form.density} onChange={(v) => set('density', v)} />
              </Field>
              <Field label={<><FieldIcon><Ruler size={15} /></FieldIcon>حجم العبوة</>} htmlFor="packageSize">
                <NumberField id="packageSize" value={form.packageSize} onChange={(v) => set('packageSize', v)} />
              </Field>
              <Field label={<><FieldIcon><Coins size={15} /></FieldIcon>تكلفة الإنتاج</>} htmlFor="productionCost">
                <MeasureField
                  value={form.productionCost}
                  onChange={(v) => set('productionCost', v)}
                  badge="currency"
                  placeholder="0.00"
                  accent={SC}
                />
              </Field>
              <Field label={<><FieldIcon><DollarSign size={15} /></FieldIcon>سعر الجملة</>} htmlFor="wholesalePrice">
                <MeasureField
                  value={form.wholesalePrice}
                  onChange={(v) => set('wholesalePrice', v)}
                  badge="currency"
                  placeholder="0.00"
                  accent={SC}
                />
              </Field>
              <Field label={<><FieldIcon><DollarSign size={15} /></FieldIcon>سعر التجزئة</>} htmlFor="retailPrice">
                <MeasureField
                  value={form.retailPrice}
                  onChange={(v) => set('retailPrice', v)}
                  badge="currency"
                  placeholder="0.00"
                  accent={SC}
                />
              </Field>
              <Field label={<><FieldIcon><Boxes size={15} /></FieldIcon>الكمية الحالية</>} htmlFor="currentQuantity">
                <NumberField id="currentQuantity" value={form.currentQuantity} onChange={(v) => set('currentQuantity', v)} />
              </Field>
              <WarehouseSelect
                value={form.warehouseId}
                onChange={(v) => set('warehouseId', v)}
                options={warehouseOptions}
                hint="الرصيد الافتتاحي يُسجَّل في هذا المستودع."
              />
              <Field label={<><FieldIcon><AlertTriangle size={15} /></FieldIcon>حد الطلب</>} htmlFor="minStock">
                <NumberField id="minStock" value={form.minStock} onChange={(v) => set('minStock', v)} />
              </Field>
              <Field label={<><FieldIcon><ToggleLeft size={15} /></FieldIcon>الحالة</>} htmlFor="isActive">
                <Select
                  options={[
                    { value: '1', label: 'نشط' },
                    { value: '0', label: 'غير نشط' },
                  ]}
                  value={form.isActive ? '1' : '0'}
                  onChange={(v) => set('isActive', v === '1')}
                />
              </Field>
              <Field label={<><FieldIcon><StickyNote size={15} /></FieldIcon>الوصف</>} htmlFor="description" className="sm:col-span-2">
                <Textarea bare id="description" rows={3} value={form.description} onChange={(v) => set('description', v)} />
              </Field>
            </div>
        </FormPage>

        {isEdit && (
            <FormCard
              title="عبوات المنتج (BOM التعبئة)"
              subtitle="الكمية المستهلكة من كل عبوة لكل وحدة منتج عند التصنيع"
              icon={Boxes}
            >
              {pkgLinks.length > 0 ? (
                <div className="space-y-2">
                  {pkgLinks.map((l) => (
                    <div
                      key={l.id}
                      className="flex items-center justify-between gap-3 dsr-control border px-3 py-2 prdf-auto-3"
                      
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Package size={16} className="text-[var(--sc)] shrink-0" />
                        <div className="min-w-0">
                          <p className="font-bold truncate">
                            {getLocalizedName(l.name)}
                            {l.isDefault && (
                              <span className="ms-2 text-xs font-black text-[color:var(--c-green-600)]">افتراضي</span>
                            )}
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">
                            الكمية لكل وحدة: {formatNumber(parseFloat(l.quantity) || 0)}
                            {l.code ? ` — ${l.code}` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {!l.isDefault && (
                          <Button variant="outline" bare
                            type="button"
                            
                            onClick={() => setDefaultPkg(l.packagingItemId)}
                            title="تعيين كافتراضي"
                          >
                            <Star size={15} />
                          </Button>
                        )}
                        <Button variant="danger" bare
                          type="button"
                          
                          onClick={() => removePkgLink(l.packagingItemId)}
                          title="فصل"
                        >
                          <Trash2 size={15} />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm font-bold text-[color:var(--c-slate-500)] mb-3">لا توجد عبوات مرتبطة بعد.</p>
              )}

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-[1fr_var(--p-px-140)_auto] gap-3 items-center">
                <Field label="صنف التعبئة">
                  <Select
                    placeholder="اختر صنف التعبئة"
                    options={pkgOptions.map((p) => ({
                      value: p.id,
                      label: `${getLocalizedName(p.name)}${p.code ? ` — ${p.code}` : ''}`,
                    }))}
                    value={pkgItemId}
                    onChange={setPkgItemId}
                    searchable
                    searchPlaceholder="ابحث باسم العبوة..."
                  />
                </Field>
                <Field label="الكمية لكل وحدة">
                  <NumberField id="pkgQty" value={pkgQty} onChange={setPkgQty} />
                </Field>
                <Button variant="primary" bare type="button" onClick={addPkgLink} disabled={pkgSaving}>
                  <Plus size={17} />
                  {pkgSaving ? 'جاري الربط...' : 'ربط'}
                </Button>
              </div>
            </FormCard>
          )}

          {isEdit && id && (
            <ProductBarcodesPanel
              productId={id}
              productName={form.nameAr}
              productCode={form.code || undefined}
              retailPrice={form.retailPrice || undefined}
              onPrimaryChange={(barcode) => set('barcode', barcode)}
            />
          )}
        </>
      )}
    </div>
  );
}
