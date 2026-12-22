'use client';

/**
 * قوائم الأسعار ونوع سعر البيع (المرحلة 2) — واجهة مركزية واحدة:
 * إدارة القوائم (إنشاء/تعديل/تعطيل، افتراضية لكل نوع وقسم، شرائح كمية)،
 * ومكوّن اختيار «نوع السعر + قائمة الأسعار» المشترك بين فاتورة البيع
 * ونقطة البيع، ومعاينة سعر بنفس دوال الحلّ النقية التي يستخدمها الخادم
 * (price-resolution) حتى يطابق المعروض ما سيُحفظ فعلًا.
 */
import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, ListOrdered, Pencil, Plus, Save, StickyNote, Tags, Trash2, X } from 'lucide-react';
import PageHeader from '@/components/shell/PageHeader';
import { FormCard } from '@/design/primitives/Card';
import { Field } from '@/design/primitives/field/Field';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import Select from '@/design/primitives/field/Select';
import NumberField from '@/design/primitives/field/NumberField';
import MeasureField from '@/design/primitives/field/MeasureField';
import DateTimePicker from '@/design/primitives/field/DateTimePicker';
import { TextField, Textarea, Checkbox } from '@/design/primitives/Field';
import { Button, HeaderActionButton } from '@/design/primitives/Button';
import { DataTable } from '@/design/primitives/Table';
import { StatusBadge } from '@/design/primitives/Badge';
import { MoneyAmount } from '@/design/primitives/Text';
import { useToast } from '@/design/primitives/feedback/Toast';
import { useConfirm } from '@/design/primitives/Overlay';
import { fetchAllListJson } from '@/lib/section-api';
import { getLocalizedName } from '@/lib/localization';
import { formatNumber, parseLocalizedNumber } from '@/lib/utils';
import { toApiNumber } from '@/lib/display-format';
import { dec, toFixed } from '@/lib/decimal';
import {
  choosePriceList,
  isPriceListEffective,
  resolveDefaultUnitPriceBase,
  type PriceType,
} from '@/lib/price-resolution';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import type { SectionId } from '@/config/sections';

const SC = MODULE_COLORS.sales.main;
const SC_LIGHT = MODULE_COLORS.sales.light;

export interface PriceListItemRow {
  id?: string;
  productId: string;
  minQuantity: string;
  unitPrice: string;
}

export interface PriceListRow {
  id: string;
  section: string | null;
  name: { ar: string; en?: string; fr?: string };
  kind: 'retail' | 'wholesale' | 'custom';
  isDefault: boolean;
  isActive: boolean;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  notes: string | null;
  items: PriceListItemRow[];
}

export interface PriceSelection {
  /** '' = بدون طلب صريح: قائمة العميل ثم الافتراضية ثم سعر التجزئة. */
  priceType: '' | PriceType;
  /** '' = بدون قائمة صريحة. */
  priceListId: string;
}

export const EMPTY_PRICE_SELECTION: PriceSelection = { priceType: '', priceListId: '' };

export const PRICE_KIND_LABELS: Record<PriceListRow['kind'], string> = {
  retail: 'تجزئة',
  wholesale: 'جملة',
  custom: 'خاصة',
};

const SECTION_LABELS: Record<string, string> = {
  detergents: 'المنظفات',
  cosmetics: 'مستحضرات التجميل',
  perfumes: 'العطور',
};

/** تحميل قوائم أسعار قسم (وما يشمل كل الأقسام) من الـAPI المركزي. */
export function usePriceLists(section?: string) {
  const [lists, setLists] = useState<PriceListRow[]>([]);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    try {
      const res = await fetch(`/api/price-lists${section ? `?section=${section}` : ''}`, { cache: 'no-store' });
      const json = await res.json();
      setLists(json?.success && Array.isArray(json.data) ? json.data : []);
    } catch {
      setLists([]);
    } finally {
      setLoading(false);
    }
  }, [section]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);
  return { lists, loading, reload };
}

/**
 * سعر معاينة مطابق لحلّ الخادم: قائمة صريحة ← قائمة العميل ← الافتراضية
 * لنوع السعر ← سعر المنتج (جملة/تجزئة) مع شريحة الكمية.
 */
export function previewUnitPrice(input: {
  lists: PriceListRow[];
  selection: PriceSelection;
  customerListId?: string | null;
  section: string;
  product: { id: string; wholesalePrice?: string | null; retailPrice?: string | null };
  quantity: number;
}): string {
  const chosen = choosePriceList(input.lists, {
    requestedId: input.selection.priceListId || null,
    customerListId: input.customerListId ?? null,
    priceType: input.selection.priceType || null,
    section: input.section,
    at: new Date(),
  });
  const list = chosen.list as PriceListRow | null;
  const resolved = resolveDefaultUnitPriceBase({
    product: input.product,
    priceType: chosen.priceType,
    listItems: list?.items ?? [],
    quantity: dec(String(input.quantity > 0 ? input.quantity : 1)),
  });
  return toFixed(resolved.priceBase, 4);
}

/** القائمة الفعّالة حاليًا حسب الاختيار/العميل — لعرض اسمها للمستخدم. */
export function effectivePriceList(input: {
  lists: PriceListRow[];
  selection: PriceSelection;
  customerListId?: string | null;
  section: string;
}): PriceListRow | null {
  const chosen = choosePriceList(input.lists, {
    requestedId: input.selection.priceListId || null,
    customerListId: input.customerListId ?? null,
    priceType: input.selection.priceType || null,
    section: input.section,
    at: new Date(),
  });
  return (chosen.list as PriceListRow | null) ?? null;
}

/**
 * اختيار نوع السعر وقائمة الأسعار — نفس الحقلين في الفاتورة ونقطة البيع.
 * اختيار قائمة جملة/تجزئة يثبّت نوع السعر على نوعها كما يفعل الخادم.
 */
export function PriceSelectionFields({
  lists,
  value,
  onChange,
  customerListId,
  section,
}: {
  lists: PriceListRow[];
  value: PriceSelection;
  onChange: (next: PriceSelection) => void;
  customerListId?: string | null;
  section: string;
}) {
  const now = new Date();
  const usable = lists.filter((l) => isPriceListEffective(l, now));
  const effective = effectivePriceList({ lists, selection: value, customerListId, section });
  const customerList = customerListId ? lists.find((l) => l.id === customerListId) : undefined;
  return (
    <>
      <Field label={<><FieldIcon><Tags size={15} /></FieldIcon>نوع السعر</>} htmlFor="priceType">
        <Select
          ariaLabel="نوع السعر"
          options={[
            { value: '', label: 'حسب العميل والقائمة الافتراضية' },
            { value: 'retail', label: 'سعر التجزئة' },
            { value: 'wholesale', label: 'سعر الجملة' },
          ]}
          value={value.priceType}
          onChange={(v) => onChange({ ...value, priceType: v as PriceSelection['priceType'] })}
        />
      </Field>
      <Field label={<><FieldIcon><ListOrdered size={15} /></FieldIcon>قائمة الأسعار</>} htmlFor="priceListId">
        <Select
          ariaLabel="قائمة الأسعار"
          options={[
            {
              value: '',
              label: customerList
                ? `قائمة العميل: ${getLocalizedName(customerList.name)}`
                : 'بدون قائمة صريحة',
            },
            ...usable.map((l) => ({
              value: l.id,
              label: `${getLocalizedName(l.name)} — ${PRICE_KIND_LABELS[l.kind]}${l.isDefault ? ' (افتراضية)' : ''}`,
            })),
          ]}
          value={value.priceListId}
          onChange={(v) => {
            const list = lists.find((l) => l.id === v);
            onChange({
              priceListId: v,
              priceType: list && list.kind !== 'custom' ? list.kind : value.priceType,
            });
          }}
          searchable
          searchPlaceholder="ابحث باسم القائمة..."
        />
      </Field>
      <p className="text-sm font-bold text-center sm:col-span-2">
        {effective
          ? `السعر الفعّال من قائمة «${getLocalizedName(effective.name)}» (${PRICE_KIND_LABELS[effective.kind]})`
          : value.priceType === 'wholesale'
            ? 'السعر الفعّال: سعر جملة المنتج'
            : 'السعر الفعّال: سعر تجزئة المنتج'}
      </p>
    </>
  );
}

interface DraftItem {
  key: string;
  productId: string;
  minQuantity: string;
  unitPrice: string;
}

interface Draft {
  id: string | null;
  nameAr: string;
  kind: PriceListRow['kind'];
  section: string;
  isDefault: boolean;
  isActive: boolean;
  effectiveFrom: string;
  effectiveTo: string;
  notes: string;
  items: DraftItem[];
}

const newDraftItem = (): DraftItem => ({
  key: Math.random().toString(36).slice(2),
  productId: '',
  minQuantity: '1',
  unitPrice: '0',
});

export default function PriceListsView({ sectionId }: { sectionId?: SectionId }) {
  const toast = useToast();
  const { confirm, confirmDialog } = useConfirm();
  const { lists, loading, reload } = usePriceLists(sectionId);
  const [products, setProducts] = useState<Array<{ id: string; name: { ar: string; en?: string }; code?: string | null }>>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetchAllListJson(`/api/products${sectionId ? `?section=${sectionId}` : ''}`)
      .then((json) => {
        if (!cancelled) setProducts(json?.success ? json.data || [] : []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [sectionId]);

  const productName = useCallback(
    (id: string) => {
      const p = products.find((x) => x.id === id);
      return p ? getLocalizedName(p.name) : 'منتج';
    },
    [products]
  );

  const startCreate = () =>
    setDraft({
      id: null,
      nameAr: '',
      kind: 'wholesale',
      section: sectionId ?? '',
      isDefault: false,
      isActive: true,
      effectiveFrom: '',
      effectiveTo: '',
      notes: '',
      items: [newDraftItem()],
    });

  const startEdit = (list: PriceListRow) =>
    setDraft({
      id: list.id,
      nameAr: list.name?.ar ?? '',
      kind: list.kind,
      section: list.section ?? '',
      isDefault: Boolean(list.isDefault),
      isActive: list.isActive !== false,
      effectiveFrom: list.effectiveFrom ? String(list.effectiveFrom).slice(0, 10) : '',
      effectiveTo: list.effectiveTo ? String(list.effectiveTo).slice(0, 10) : '',
      notes: list.notes ?? '',
      items: list.items.length
        ? list.items.map((i) => ({
            key: i.id || Math.random().toString(36).slice(2),
            productId: i.productId,
            minQuantity: String(i.minQuantity),
            unitPrice: String(i.unitPrice),
          }))
        : [newDraftItem()],
    });

  const setDraftItem = (key: string, patch: Partial<DraftItem>) =>
    setDraft((prev) =>
      prev ? { ...prev, items: prev.items.map((i) => (i.key === key ? { ...i, ...patch } : i)) } : prev
    );

  const save = async () => {
    if (!draft) return;
    if (!draft.nameAr.trim()) {
      toast.warning('بيانات ناقصة', 'اسم قائمة الأسعار مطلوب');
      return;
    }
    const items = draft.items.filter((i) => i.productId);
    if (items.some((i) => !(parseLocalizedNumber(i.unitPrice) > 0))) {
      toast.warning('بيانات ناقصة', 'سعر كل بند يجب أن يكون أكبر من صفر');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(draft.id ? `/api/price-lists/${draft.id}` : '/api/price-lists', {
        method: draft.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: { ar: draft.nameAr.trim() },
          kind: draft.kind,
          section: draft.section || null,
          isDefault: draft.isDefault,
          isActive: draft.isActive,
          effectiveFrom: draft.effectiveFrom || null,
          // نهاية السريان شاملة لليوم كله، لا منتصف ليل بدايته.
          effectiveTo: draft.effectiveTo ? `${draft.effectiveTo.slice(0, 10)}T23:59:59` : null,
          notes: draft.notes || null,
          items: items.map((i) => ({
            productId: i.productId,
            minQuantity: toApiNumber(i.minQuantity, 4),
            unitPrice: toApiNumber(i.unitPrice, 4),
          })),
        }),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success('تم الحفظ', draft.id ? 'تم تحديث قائمة الأسعار' : 'تم إنشاء قائمة الأسعار');
        setDraft(null);
        await reload();
      } else {
        toast.error('فشل الحفظ', json?.error || 'حدث خطأ أثناء حفظ قائمة الأسعار');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setSaving(false);
    }
  };

  const deactivate = async (list: PriceListRow) => {
    const ok = await confirm({
      title: 'تعطيل قائمة الأسعار',
      message: `تعطيل قائمة «${getLocalizedName(list.name)}»؟ الفواتير القديمة تحتفظ بأسعارها، ولن تُستخدم القائمة في بيع جديد.`,
      confirmLabel: 'تعطيل القائمة',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/price-lists/${list.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json?.success) {
        toast.success('تم التعطيل', 'تم تعطيل قائمة الأسعار');
        await reload();
      } else {
        toast.error('فشل التعطيل', json?.error || 'حدث خطأ');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    }
  };

  const now = new Date();

  return (
    <div data-section="sales" className="form-tinted" style={moduleCssVars('sales')}>
      <PageHeader
        icon={<Tags />}
        title="قوائم الأسعار"
        subtitle="أسعار الجملة والتجزئة والقوائم الخاصة بشرائح الكمية"
        actions={
          <HeaderActionButton
            label="قائمة أسعار جديدة"
            icon={<Plus size={20} />}
            color={SC}
            colorLight={SC_LIGHT}
            index={0}
            onClick={startCreate}
          />
        }
      />

      <FormCard title="القوائم المسجلة" subtitle="القائمة الافتراضية تُستخدم عند عدم اختيار قائمة أو تعيين قائمة للعميل" icon={ListOrdered}>
        <DataTable
          autoPaginate={false}
          data={lists}
          keyExtractor={(l) => l.id}
          emptyMessage={loading ? 'جاري تحميل قوائم الأسعار...' : 'لا توجد قوائم أسعار بعد — أنشئ أول قائمة'}
          columns={[
            {
              key: 'name',
              header: 'اسم القائمة',
              headerClassName: 'text-center',
              className: 'text-center font-extrabold',
              render: (l) => getLocalizedName(l.name),
            },
            {
              key: 'kind',
              header: 'النوع',
              headerClassName: 'text-center',
              className: 'text-center',
              render: (l) => <StatusBadge label={PRICE_KIND_LABELS[l.kind]} tone={l.kind === 'wholesale' ? 'amber' : l.kind === 'retail' ? 'green' : 'neutral'} />,
            },
            {
              key: 'section',
              header: 'القسم',
              headerClassName: 'text-center',
              className: 'text-center font-bold',
              render: (l) => (l.section ? SECTION_LABELS[l.section] || l.section : 'كل الأقسام'),
            },
            {
              key: 'items',
              header: 'عدد البنود',
              headerClassName: 'text-center',
              className: 'text-center font-bold',
              render: (l) => formatNumber(l.items.length),
            },
            {
              key: 'status',
              header: 'الحالة',
              headerClassName: 'text-center',
              className: 'text-center',
              render: (l) =>
                !l.isActive ? (
                  <StatusBadge label="معطّلة" tone="neutral" />
                ) : !isPriceListEffective(l, now) ? (
                  <StatusBadge label="خارج فترة السريان" tone="amber" />
                ) : l.isDefault ? (
                  <StatusBadge label="افتراضية وسارية" tone="green" />
                ) : (
                  <StatusBadge label="سارية" tone="green" />
                ),
            },
            {
              key: 'actions',
              header: 'إجراءات',
              headerClassName: 'text-center',
              className: 'text-center',
              render: (l) => (
                <span className="inline-flex flex-wrap justify-center gap-2">
                  <Button variant="secondary" size="sm" bare type="button" onClick={() => startEdit(l)}>
                    <Pencil size={15} /> تعديل
                  </Button>
                  {l.isActive && (
                    <Button variant="danger" size="sm" bare type="button" onClick={() => void deactivate(l)}>
                      <Trash2 size={15} /> تعطيل
                    </Button>
                  )}
                </span>
              ),
            },
          ]}
        />
      </FormCard>

      {draft && (
        <FormCard
          title={draft.id ? 'تعديل قائمة الأسعار' : 'قائمة أسعار جديدة'}
          subtitle="بنود القائمة شرائح: عند بلوغ الكمية الحد الأدنى يُطبّق سعر الشريحة"
          icon={Tags}
          actions={
            <span className="inline-flex flex-wrap justify-center gap-2">
              <HeaderActionButton
                label={saving ? 'جاري الحفظ...' : 'حفظ القائمة'}
                icon={saving ? <span className="loading-spinner w-4 h-4" /> : <Save size={20} />}
                color={SC}
                colorLight={SC_LIGHT}
                index={0}
                onClick={() => void save()}
                disabled={saving}
              />
              <HeaderActionButton
                label="إلغاء"
                icon={<X size={20} />}
                color={SC}
                colorLight={SC_LIGHT}
                index={1}
                onClick={() => setDraft(null)}
              />
            </span>
          }
        >
          <div className="form-grid-2">
            <Field label={<><FieldIcon><Tags size={15} /></FieldIcon>اسم القائمة</>} required htmlFor="priceListName">
              <TextField bare id="priceListName" value={draft.nameAr} onChange={(v) => setDraft({ ...draft, nameAr: v })} />
            </Field>
            <Field label={<><FieldIcon><ListOrdered size={15} /></FieldIcon>نوع القائمة</>} htmlFor="priceListKind">
              <Select
                ariaLabel="نوع القائمة"
                options={[
                  { value: 'wholesale', label: 'جملة' },
                  { value: 'retail', label: 'تجزئة' },
                  { value: 'custom', label: 'خاصة' },
                ]}
                value={draft.kind}
                onChange={(v) => setDraft({ ...draft, kind: v as Draft['kind'] })}
              />
            </Field>
            <Field label="القسم" htmlFor="priceListSection">
              <Select
                ariaLabel="قسم القائمة"
                options={[
                  { value: '', label: 'كل الأقسام' },
                  { value: 'detergents', label: 'المنظفات' },
                  { value: 'cosmetics', label: 'مستحضرات التجميل' },
                  { value: 'perfumes', label: 'العطور' },
                ]}
                value={draft.section}
                onChange={(v) => setDraft({ ...draft, section: v })}
              />
            </Field>
            <Field label={<><FieldIcon><Calendar size={15} /></FieldIcon>بداية السريان</>} htmlFor="priceListFrom">
              <DateTimePicker id="priceListFrom" value={draft.effectiveFrom} onChange={(v) => setDraft({ ...draft, effectiveFrom: v })} ariaLabel="بداية سريان القائمة" />
            </Field>
            <Field label={<><FieldIcon><Calendar size={15} /></FieldIcon>نهاية السريان</>} htmlFor="priceListTo">
              <DateTimePicker id="priceListTo" value={draft.effectiveTo} onChange={(v) => setDraft({ ...draft, effectiveTo: v })} ariaLabel="نهاية سريان القائمة" />
            </Field>
            <Field label="افتراضية ونشطة" htmlFor="priceListFlags">
              <span className="inline-flex flex-wrap items-center justify-center gap-4">
                <Checkbox label="قائمة افتراضية لنوعها وقسمها" checked={draft.isDefault} onChange={(v) => setDraft({ ...draft, isDefault: v })} />
                <Checkbox label="نشطة" checked={draft.isActive} onChange={(v) => setDraft({ ...draft, isActive: v })} />
              </span>
            </Field>
            <Field label={<><FieldIcon><StickyNote size={15} /></FieldIcon>ملاحظات</>} htmlFor="priceListNotes" className="sm:col-span-2">
              <Textarea bare id="priceListNotes" rows={2} value={draft.notes} onChange={(v) => setDraft({ ...draft, notes: v })} />
            </Field>
          </div>

          <DataTable
            autoPaginate={false}
            data={draft.items}
            keyExtractor={(i) => i.key}
            emptyMessage="لا توجد بنود — أضف بندًا"
            columns={[
              {
                key: 'product',
                header: 'المنتج',
                headerClassName: 'text-center',
                render: (i) => (
                  <Select
                    ariaLabel="منتج بند القائمة"
                    placeholder="اختر المنتج"
                    options={products.map((p) => ({
                      value: p.id,
                      label: `${getLocalizedName(p.name)}${p.code ? ` — ${p.code}` : ''}`,
                    }))}
                    value={i.productId}
                    onChange={(v) => setDraftItem(i.key, { productId: v })}
                    searchable
                    searchPlaceholder="ابحث باسم المنتج..."
                    minPopupWidth={320}
                    estimatedHeight={340}
                  />
                ),
              },
              {
                key: 'minQuantity',
                header: 'الحد الأدنى للكمية',
                headerClassName: 'text-center',
                className: 'min-w-[var(--p-px-110)]',
                render: (i) => (
                  <NumberField value={i.minQuantity} onChange={(v) => setDraftItem(i.key, { minQuantity: v })} />
                ),
              },
              {
                key: 'unitPrice',
                header: 'سعر الوحدة',
                headerClassName: 'text-center',
                className: 'min-w-[var(--p-px-150)]',
                render: (i) => (
                  <MeasureField value={i.unitPrice} onChange={(v) => setDraftItem(i.key, { unitPrice: v })} badge="currency" placeholder="0.00" accent={SC} />
                ),
              },
              {
                key: 'preview',
                header: 'السعر المحفوظ',
                headerClassName: 'text-center',
                className: 'text-center font-extrabold whitespace-nowrap',
                render: (i) => (i.productId ? <MoneyAmount plain value={parseLocalizedNumber(i.unitPrice) || 0} /> : '—'),
              },
              {
                key: 'delete',
                header: 'حذف',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (i) => (
                  <Button
                    variant="danger"
                    size="sm"
                    bare
                    type="button"
                    ariaLabel={`حذف بند ${i.productId ? productName(i.productId) : 'القائمة'}`}
                    onClick={() => setDraft({ ...draft, items: draft.items.filter((x) => x.key !== i.key) })}
                  >
                    <Trash2 size={15} /> حذف
                  </Button>
                ),
              },
            ]}
          />
          <div className="flex justify-center">
            <Button variant="secondary" bare type="button" onClick={() => setDraft({ ...draft, items: [...draft.items, newDraftItem()] })}>
              <Plus size={16} /> إضافة بند
            </Button>
          </div>
        </FormCard>
      )}
      {confirmDialog}
    </div>
  );
}
