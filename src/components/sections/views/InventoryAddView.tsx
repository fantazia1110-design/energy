'use client';

import { ButtonLink } from '@/design/primitives/Button';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeftRight, ArrowRight, Boxes, Hash, LayoutGrid, Package, Save, StickyNote, X } from 'lucide-react';
import PageHeader from '@/components/shell/PageHeader';
import { FormFooter } from '@/design/primitives/Card';
import { FormPage } from '@/design/system/FormPage';
import { Field as Field } from '@/design/primitives/field/Field';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import Select from '@/design/primitives/field/Select';
import NumberField from '@/design/primitives/field/NumberField';
import { TextField } from '@/design/primitives/Field';
import { useToast } from '@/design/primitives/feedback/Toast';
import { getLocalizedName } from '@/lib/localization';
import { formatNumber, parseLocalizedNumber } from '@/lib/utils';
import { toApiNumber } from '@/lib/display-format';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { WarehouseSelect, useWarehouseOptions } from './warehouse-select';
import { INVA_COLORS } from '@/design/palette/screens/inventory';
import { FormProgress } from '@/design/system/FormPage';
import { loadRawMaterialList, loadProductList } from '@/lib/section-insights-loader.mjs';

const SC = MODULE_COLORS.inventory.main;
const SC_LIGHT = MODULE_COLORS.inventory.light;

interface ItemOption {
  id: string;
  name: { ar: string; en?: string };
  code?: string | null;
  currentQuantity?: string | null;
}

const movementOptions = [
  { value: 'manual_add', label: 'إضافة يدوية', direction: 'add' },
  { value: 'purchase', label: 'توريد يدوي (بدون فاتورة)', direction: 'add' },
  { value: 'return', label: 'إضافة مرتجع يدوي (بدون مستند)', direction: 'add' },
  { value: 'damaged', label: 'تالف', direction: 'subtract' },
  { value: 'expired', label: 'منتهي الصلاحية', direction: 'subtract' },
  { value: 'transfer', label: 'صرف يدوي (ليس تحويلًا بين مستودعين)', direction: 'subtract' },
  { value: 'adjustment', label: 'تسوية (موجب يضيف، سالب يخصم)', direction: 'both' },
];

export default function InventoryAddView({ sectionId }: { sectionId?: SectionId }) {
  const router = useRouter();
  const toast = useToast();
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const [section, setSection] = useState<SectionId>(sectionId || 'perfumes');
  const activeSection = sectionId || section;
  const [itemType, setItemType] = useState<'product' | 'raw_material'>('product');
  const warehouseOptions = useWarehouseOptions(activeSection);
  const [items, setItems] = useState<ItemOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [itemId, setItemId] = useState('');
  const [movementType, setMovementType] = useState('manual_add');
  const [quantity, setQuantity] = useState('1');
  const [notes, setNotes] = useState('');
  const [warehouseId, setWarehouseId] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true); setItems([]); setItemId('');
      try {
        const rows = await (itemType === 'product' ? loadProductList(activeSection) : loadRawMaterialList(activeSection));
        if (!cancelled) { setItems(rows as unknown as ItemOption[]); setItemId(''); }
      } catch {
        if (!cancelled) {
          setItems([]);
          toast.error('خطأ في الاتصال', 'تعذر تحميل العناصر');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection, itemType]);

  const selectedItem = items.find((item) => item.id === itemId);
  const currentStock = Number(selectedItem?.currentQuantity || 0);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!itemId || !selectedItem) {
      toast.warning('بيانات ناقصة', 'اختر العنصر');
      return;
    }
    const parsedQuantity = parseLocalizedNumber(quantity);
    if (!Number.isFinite(parsedQuantity) || !parsedQuantity || (movementType !== 'adjustment' && parsedQuantity < 0)) {
      toast.warning('بيانات ناقصة', 'الكمية مطلوبة');
      return;
    }
    if (!warehouseId || !warehouseOptions.some(option => option.value === warehouseId)) { toast.warning('بيانات ناقصة', 'اختر مستودعًا صالحًا'); return; }
    setSaving(true);
    try {
      const res = await fetch('/api/inventory/movements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemType,
          itemId,
          movementType,
          quantity: parsedQuantity,
          section: activeSection,
          warehouseId,
          notes: notes || undefined,
        }),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success('تم التسجيل', json.message || 'تم تسجيل حركة المخزون');
        router.push(`${base}/inventory/movements`);
      } else {
        toast.error('فشل التسجيل', json?.error || 'حدث خطأ أثناء تسجيل الحركة');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div data-section="inventory" className="form-tinted" style={moduleCssVars('inventory')}>
      <PageHeader
        icon={<Boxes />}
        title="إضافة حركة مخزون"
        subtitle="إضافة أو خصم مخزني يدوي فقط؛ لا ينشئ فاتورة أو قيدًا محاسبيًا أو تحويلًا بين مستودعين. لا تكرر الحفظ عند انقطاع الاتصال قبل مراجعة سجل الحركات."
        actions={
          <ButtonLink variant="back" href={`${base}/inventory`} >
            <ArrowRight size={18} />
            رجوع للمخزون
          </ButtonLink>
        }
      />

        <FormPage onSubmit={submit}
          title="بيانات الحركة"
          subtitle="حدد العنصر ونوع الحركة والكمية"
          icon={Boxes}
          actions={
            <FormProgress
              done={[!!itemType, !!itemId, !!movementType, ...(sectionId ? [] : [!!section])].filter(Boolean).length}
              total={sectionId ? 3 : 4}
            />
          }
          footer={
            <FormFooter align="start">
              <HeaderActionButton
                label={saving ? 'جاري التسجيل...' : 'تسجيل الحركة'}
                icon={saving ? <span className="loading-spinner w-4 h-4" /> : <Save size={20} />}
                color={SC}
                colorLight={SC_LIGHT}
                index={0}
                type="submit"
                disabled={saving || loading}
              />
              <HeaderActionButton
                label="إلغاء"
                icon={<X size={20} />}
                color={INVA_COLORS.red600}
                colorLight={INVA_COLORS.red100}
                index={1}
                href={`${base}/inventory`}
              />
            </FormFooter>
          }
        >
            {!sectionId && (
              <Field label={<><FieldIcon><LayoutGrid size={15} /></FieldIcon>القسم</>} required htmlFor="section">
                <Select
                  options={[
                    { value: 'perfumes', label: 'قسم العطور' },
                    { value: 'cosmetics', label: 'قسم التجميل' },
                    { value: 'detergents', label: 'قسم المنظفات' },
                  ]}
                  value={section}
                  onChange={(v) => setSection(v as SectionId)}
                />
              </Field>
            )}
            <Field label={<><FieldIcon><Boxes size={15} /></FieldIcon>نوع العنصر</>} required htmlFor="itemType">
              <Select
                options={[
                  { value: 'product', label: 'منتج تام' },
                  { value: 'raw_material', label: 'مادة خام' },
                ]}
                value={itemType}
                onChange={(v) => setItemType(v as 'product' | 'raw_material')}
              />
            </Field>
            <Field label={<><FieldIcon><Package size={15} /></FieldIcon>العنصر</>} required htmlFor="itemId">
              <Select
                placeholder={loading ? 'جاري التحميل...' : 'اختر العنصر'}
                options={items.map((item) => ({
                  value: item.id,
                  label: `${getLocalizedName(item.name)}${item.code ? ` — ${item.code}` : ''}`,
                }))}
                value={itemId}
                onChange={setItemId}
                disabled={loading}
                searchable
                searchPlaceholder="ابحث باسم العنصر..."
              />
            </Field>
            <WarehouseSelect
              value={warehouseId}
              onChange={setWarehouseId}
              options={warehouseOptions}
              placeholder="اختر المستودع"
              hint="اختيار المستودع مطلوب، وتُرفض الحركة إذا كان رصيده المتاح لا يكفي."
            />
            <Field label={<><FieldIcon><ArrowLeftRight size={15} /></FieldIcon>نوع الحركة</>} required htmlFor="movementType">
              <Select
                options={movementOptions.map((option) => ({ value: option.value, label: option.label }))}
                value={movementType}
                onChange={setMovementType}
              />
            </Field>
            <Field
              label={<><FieldIcon><Hash size={15} /></FieldIcon>الكمية</>}
              required
              htmlFor="quantity"
              hint={
                selectedItem
                  ? `الرصيد الحالي: ${formatNumber(currentStock)}`
                  : undefined
              }
            >
              <NumberField
                id="quantity"
                value={quantity}
                onChange={setQuantity}
              />
            </Field>
            <Field label={<><FieldIcon><StickyNote size={15} /></FieldIcon>ملاحظات</>} htmlFor="notes">
              <TextField
                bare
                id="notes"
                value={notes}
                onChange={setNotes}
              />
            </Field>
        </FormPage>
    </div>
  );
}
