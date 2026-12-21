'use client';
import { ButtonLink } from '@/design/primitives/Button';
import { UNIT_G } from '@/lib/unit-defaults';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';
import FormTabs from '@/design/primitives/FormTabs';
import type { FormTab } from '@/design/primitives/FormTabs';
import { FormFooter } from '@/design/primitives/Card';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import PageHeader from '@/components/shell/PageHeader';
import { Field as Field } from '@/design/primitives/field/Field';
import { TextField, Textarea, ColorFamilies, ColorInput } from '@/design/primitives/Field';
import { RMF_COLORS, RMF_CATEGORY_COLORS, RMF_CAT_COLOR_FAMILIES, RMF_UNIT_SC, RMF_UNIT_CATEGORY_COLORS } from '@/design/palette/screens/raw-materials';
import { Button } from '@/design/primitives/Button';
import { FormRenderer } from '@/design/form/FormRenderer';
import type { FieldValue } from '@/design/form/schema';
import { createRawMaterialPilotFields } from '@/sections/raw-materials/data/fields';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RMStatusPill } from '@/design/primitives/Badge';
import { formatQty, unitSymbol } from '@/lib/display-format';
import { unitsInSettingsOrder } from '@/lib/unit-order';
import { useDbUnits } from '@/lib/use-db-units';
import { useRouter } from 'next/navigation';
import Select from '@/design/primitives/field/Select';
import NumberField from '@/design/primitives/field/NumberField';
import Modal from '@/design/primitives/overlay/Modal';
import { useToast } from '@/design/primitives/feedback/Toast';
import {
  AlertTriangle,
  AlignLeft,
  Archive,
  ArrowRight,
  BadgeCheck,
  Save,
  Plus,
  X,
  Check,
  Coins,
  Edit,
  Boxes,
  Droplets,
  FileText,
  FlaskConical,
  Hash,
  Languages,
  LayoutGrid,
  Package,
  Ruler,
  ShieldCheck,
  Tags,
  Trash2,
  Truck,
  Type,
  Weight,
} from 'lucide-react';
import { t, getLocalizedName } from '@/lib/localization';
import { formatNumber, parseLocalizedNumber } from '@/lib/number-format';
import { UNIT_CATEGORY_LABELS, UNIT_CATEGORY_ORDER, type UnitCategory, type MeasurementUnit, effectiveFactor, initUnits, saveUnits, getUnits } from '@/lib/measurement-units';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { CurrencyBadge } from '@/design/primitives/Badge';
import { useCurrencySymbol } from '@/design/primitives/Badge';
import MeasureField from '@/design/primitives/field/MeasureField';
import { Bell } from 'lucide-react';
import UnitSelect from '@/design/primitives/field/UnitSelect';
import { WarehouseSelect, useWarehouseOptions } from '../warehouse-select';
import {
  initialFormData,
  sectionOptions,
  type FormData,
  type UnitRelationMode,
} from './types';
import { FormPage, FormProgress } from '@/design/system/FormPage';

/* الأنواع والثوابت النقية → RawMaterialForm.types.ts */

// تصنيفات المواد — تُحمّل من الخادم فقط (فارغة عند تعذّر الاتصال)
const CATEGORY_COLORS = RMF_CATEGORY_COLORS;
const categories: { id: string; name: string; color: string }[] = [];

// قائمة ألوان مرتبة حسب العائلة، وكل لون بدرجاته من الفاتح للغامق
const CAT_COLOR_FAMILIES = RMF_CAT_COLOR_FAMILIES;

function lightenColor(hex: string, amount = 0.22): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  const lr = Math.min(255, Math.round(r + (255 - r) * amount));
  const lg = Math.min(255, Math.round(g + (255 - g) * amount));
  const lb = Math.min(255, Math.round(b + (255 - b) * amount));
  return `#${lr.toString(16).padStart(2, '0')}${lg.toString(16).padStart(2, '0')}${lb.toString(16).padStart(2, '0')}`;
}

// قائمة الموردين — تُحمّل من الخادم فقط
const suppliers: { id: string; name: string }[] = [];

// وحدات القياس — تُحمّل من الخادم فقط
const units: { id: string; name: string; symbol: string }[] = [];

let colorIdx = 8;
function nextCategoryColor() { return CATEGORY_COLORS[colorIdx++ % CATEGORY_COLORS.length]; }

/* هوية نموذج وحدات القياس — أزرق مطابق لشاشة الإعدادات */
const UNIT_SC = RMF_UNIT_SC;

/* ألوان مرور خيارات الوحدة تُمرَّر إلى طبقة CSS كمتغيرات مخصّصة. */
const UNIT_CHIP_VARS = {
  ['--bravo-rm-unit-chip-main' as string]: UNIT_SC.main,
  ['--bravo-rm-unit-chip-light' as string]: UNIT_SC.light,
} as React.CSSProperties;

const UNIT_CATEGORY_META: Record<UnitCategory, { label: string; icon: React.ReactNode; color: string; bg: string; border: string }> = {
  weight: { label: 'وزن', icon: <Weight size={16} />, ...RMF_UNIT_CATEGORY_COLORS.weight },
  volume: { label: 'حجم', icon: <Droplets size={16} />, ...RMF_UNIT_CATEGORY_COLORS.volume },
  count: { label: 'عدد', icon: <Hash size={16} />, ...RMF_UNIT_CATEGORY_COLORS.count },
};

/** الاختيارات المُقطّعة — نفس عنصر الاختيار في شاشة وحدات القياس بالإعدادات */
function UnitChips({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string; icon?: React.ReactNode }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = value === o.value;
        return (
          <Button
            bare
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className="bravo-rm-unit-chip flex items-center gap-2 py-2.5 border-2 cursor-pointer"
            style={
              active
                ? {
                    fontSize: 'var(--p-rem-1-05)',
                    background: `linear-gradient(145deg, color-mix(in srgb, ${UNIT_SC.main} 80%, #000), ${UNIT_SC.deep})`,
                    borderColor: UNIT_SC.main,
                    color: 'var(--rmf-white)',
                    boxShadow: `0 var(--p-px-6) var(--p-px-14) -6px ${UNIT_SC.main}aa`,
                    transform: 'translateY(-1px)',
                    ...UNIT_CHIP_VARS,
                  }
                : {
                    fontSize: 'var(--p-rem-1-05)',
                    background: 'var(--bravo-rm-unit-chip-bg, var(--rmf-white))',
                    borderColor: 'var(--bravo-rm-unit-chip-border, var(--rmf-blue-300))',
                    color: 'var(--rmf-blue-700)',
                    ...UNIT_CHIP_VARS,
                  }
            }
          >
            {o.icon}
            {o.label}
          </Button>
        );
      })}
    </div>
  );
}

export default function RawMaterialForm({
  sectionId,
  id,
  embedded = false,
  onSaved,
}: {
  sectionId?: SectionId;
  id?: string;
  /** يُستخدم داخل صفحة التفاصيل: نفس الفورم بالضبط، مع الرجوع للتفاصيل بعد الحفظ */
  embedded?: boolean;
  onSaved?: () => void | Promise<void>;
}) {
  const router = useRouter();
  const toast = useToast();
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const isEdit = !!id;
  const [originalPrice, setOriginalPrice] = useState('');
  const [materialLoading, setMaterialLoading] = useState(!!id);
  const [materialError, setMaterialError] = useState('');
  const [materialAttempt, setMaterialAttempt] = useState(0);
  const [formData, setFormData] = useState<FormData>({
    ...initialFormData,
    section: sectionId ?? '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Partial<FormData>>({});
  const [activeTab, setActiveTab] = useState<'basic' | 'details' | 'stock' | 'safety'>('basic');
  const currencySymbol = useCurrencySymbol();

  // خيارات التصنيفات والموردين والوحدات
  const [formOptions, setFormOptions] = useState({
    categories,
    suppliers,
    units,
  });

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const query = sectionId ? `?section=${sectionId}` : '';
        const res = await fetch(`/api/raw-material-form-options${query}`);
        const json = await res.json();
        if (!cancelled && json?.success && json.data) {
          setFormOptions({
            categories: json.data.categories?.length ? json.data.categories : categories,
            suppliers: json.data.suppliers?.length ? json.data.suppliers : suppliers,
            units: json.data.units?.length ? json.data.units : units,
          });
        }
      } catch {
        /* عند الفشل تبقى قوائم الخيارات فارغة (لا بيانات وهمية) */
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [sectionId]);

  // تعبئة البيانات عند التعديل
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setMaterialLoading(true); setMaterialError('');
    const loadMaterial = async () => {
      const mapToForm = (m: Record<string, unknown>): FormData => ({
        code: String(m.code ?? ''),
        nameAr: getLocalizedName((m.name as { ar?: string; en?: string }) as { ar: string; en?: string }),
        nameEn: (m.name && typeof m.name === 'object' ? (m.name as { en?: string }).en : '') || '',
        scientificName: normOrEmpty(m.scientificName),
        inciName: normOrEmpty(m.inciName),
        section: (m.section as string) || sectionId || '',
        categoryId: (m.categoryId as string) || '',
        supplierId: (m.supplierId as string) || '',
        unitId: (m.unitId as string) || '',
        functionAr: normOrEmpty(m.function),
        descriptionAr: normOrEmpty(m.description),
        usagesAr: normOrEmpty(m.usages),
        currentPrice: String(m.currentPrice ?? ''),
        currentQuantity: String(m.currentQuantity ?? ''),
        warehouseId: (m.warehouseId as string) || '',
        minStock: String(m.minStock ?? '0'),
        storageConditions: normOrEmpty(m.storageConditions),
        safetyInstructions: normOrEmpty(m.safetyInstructions),
        warnings: normOrEmpty(m.warnings),
      });
      const normOrEmpty = (v: unknown) => {
        if (!v) return '';
        if (typeof v === 'string') return v;
        if (typeof v === 'object') {
          const o = v as Record<string, unknown>;
          return (typeof o.ar === 'string' ? o.ar : typeof o.en === 'string' ? o.en : '') || '';
        }
        return String(v);
      };
      try {
        const res = await fetch(`/api/raw-materials/${id}`);
        const json = await res.json();
        if (!cancelled && res.ok && json?.success && json.data && (!sectionId || json.data.section === sectionId)) {
          setFormData(mapToForm(json.data));
          setOriginalPrice(String(json.data.currentPrice ?? ''));
        } else if (!cancelled) { setMaterialError('تعذّر تحميل المادة أو أنها ليست في هذا القسم.'); }
      } catch {
        if (!cancelled) setMaterialError('تعذّر الاتصال لتحميل المادة.');
      } finally { if (!cancelled) setMaterialLoading(false); }
    };
    loadMaterial();
    return () => {
      cancelled = true;
    };
  }, [id, sectionId, materialAttempt]);

  /** محوّل موحّد للتحكم المركزي: قيمة → نفس سلوك handleChange (تحديث + مسح الخطأ). */
  const setField = (key: keyof FormData) => (value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const handlePilotChange = (name: string, value: FieldValue) => {
    if (name !== 'code' && name !== 'functionAr') return;
    const nextValue = typeof value === 'string' ? value : value == null ? '' : String(value);
    setFormData((prev) => ({ ...prev, [name]: nextValue }));
    if (errors[name as keyof FormData]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const pilotValues = { code: formData.code, functionAr: formData.functionAr };

  // إضافة / تعديل تصنيف — مع اختيار اللون
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState<string>(RMF_COLORS.blue600);
  const [categoryColorText, setCategoryColorText] = useState<string>(RMF_COLORS.blue600);
  const validCategoryColor = /^#?[0-9a-f]{6}$/i.test(categoryColorText.trim());
  const selectCategoryColor = (color: string) => {
    setNewCategoryColor(color);
    setCategoryColorText(color);
  };
  const [addingCategory, setAddingCategory] = useState(false);

  const openNewCategory = () => {
    setEditingCategoryId(null);
    setNewCategoryName('');
    selectCategoryColor(nextCategoryColor());
    setShowNewCategory(true);
  };
  const openEditCategory = (id: string) => {
    const found = formOptions.categories.find((c) => c.id === id);
    if (!found) return;
    setEditingCategoryId(id);
    setNewCategoryName(found.name);
    selectCategoryColor(found.color || RMF_COLORS.blue600);
    setShowNewCategory(true);
  };
  /* حذف التصنيف — مع تأكيد قبل التنفيذ */
  const [pendingDeleteCategoryId, setPendingDeleteCategoryId] = useState<string | null>(null);
  const [deletingCategory, setDeletingCategory] = useState(false);

  const deleteCategory = async () => {
    if (!pendingDeleteCategoryId) return;
    const id = pendingDeleteCategoryId;
    const label = pendingCategoryName;
    setDeletingCategory(true);
    try {
      const res = await fetch(`/api/categories/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        setFormOptions(prev => ({
          ...prev,
          categories: prev.categories.filter((c) => c.id !== id),
        }));
        setFormData(prev => (prev.categoryId === id ? { ...prev, categoryId: '' } : prev));
        if (editingCategoryId === id) closeCategoryEditor();
        const affected = json.detached?.rawMaterials ?? 0;
        toast.success(
          'تم الحذف نهائيًا',
          affected > 0
            ? `انحذف التصنيف «${label}» من القائمة ومن ${affected} مادة خام كانت عليه.`
            : `انحذف التصنيف «${label}» من القائمة نهائيًا.`
        );
      } else {
        toast.error('خطأ', json.error || 'تعذّر حذف التصنيف');
      }
    } catch {
      toast.error('خطأ', 'تعذّر حذف التصنيف');
    } finally {
      setDeletingCategory(false);
      setPendingDeleteCategoryId(null);
    }
  };

  const closeCategoryEditor = () => {
    setShowNewCategory(false);
    setEditingCategoryId(null);
    setNewCategoryName('');
  };

  const saveCategory = async () => {
    if (!newCategoryName.trim() || !validCategoryColor) return;
    setAddingCategory(true);
    const currentSection = (sectionId || formData.section) || null;
    try {
      if (editingCategoryId) {
        const res = await fetch(`/api/categories/${editingCategoryId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: { ar: newCategoryName.trim() },
            color: newCategoryColor,
            section: currentSection,
          }),
        });
        const json = await res.json();
        if (json.success && json.data) {
          setFormOptions(prev => ({
            ...prev,
            categories: prev.categories.map((c) =>
              c.id === editingCategoryId
                ? { ...c, name: newCategoryName.trim(), color: newCategoryColor }
                : c
            ),
          }));
          toast.success('تم التعديل', `تم تعديل التصنيف «${newCategoryName.trim()}» بنجاح`);
          closeCategoryEditor();
        } else {
          toast.error('فشل', json.error || 'تعذر تعديل التصنيف');
        }
      } else {
        const res = await fetch('/api/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: { ar: newCategoryName.trim() },
            type: 'raw_material',
            color: newCategoryColor,
            section: currentSection,
          }),
        });
        const json = await res.json();
        if (json.success && json.data) {
        if (json.success && json.data) {
          const label = newCategoryName.trim();
          if (json.existed) {
            /* التصنيف موجود بالفعل — بنختاره من غير ما نضيفه تاني */
            setFormOptions(prev => ({
              ...prev,
              categories: prev.categories.some((c) => c.id === json.data.id)
                ? prev.categories.map((c) =>
                    c.id === json.data.id ? { ...c, name: label, color: newCategoryColor } : c
                  )
                : [...prev.categories, { id: json.data.id, name: label, color: newCategoryColor }],
            }));
            setFormData(prev => ({ ...prev, categoryId: json.data.id }));
            toast.success(
              'موجود بالفعل',
              `التصنيف «${label}» موجود بالفعل — تم اختياره`
            );
          } else {
            setFormOptions(prev => ({
              ...prev,
              categories: [...prev.categories, { id: json.data.id, name: label, color: newCategoryColor }],
            }));
            setFormData(prev => ({ ...prev, categoryId: json.data.id }));
            toast.success(
              'تم الإنشاء',
              `تم إنشاء التصنيف «${label}» بنجاح`
            );
          }
          closeCategoryEditor();
        } else {
          toast.error('خطأ', json.error || 'تعذّر إنشاء التصنيف');
        }
        } else {
          toast.error('فشل', json.error || 'تعذر إضافة التصنيف');
        }
      }
    } catch {
      toast.error('خطأ', 'تعذر الاتصال بالسيرفر');
    } finally {
      setAddingCategory(false);
    }
  };

  /* ===== تأكيد حذف التصنيف ===== */
  const pendingCategory = pendingDeleteCategoryId
    ? formOptions.categories.find((c) => c.id === pendingDeleteCategoryId)
    : null;
  const pendingCategoryName =
    pendingCategory?.name ||
    (pendingDeleteCategoryId === editingCategoryId ? newCategoryName.trim() : '');
  // إضافة وحدة قياس جديدة — بنفس نموذج وحدات القياس في الإعدادات
  const [showNewUnit, setShowNewUnit] = useState(false);
  const [newUnitName, setNewUnitName] = useState('');
  const [newUnitSymbol, setNewUnitSymbol] = useState('');
  const [newUnitCategory, setNewUnitCategory] = useState<UnitCategory>('weight');
  const [newUnitRelation, setNewUnitRelation] = useState<UnitRelationMode>('base');
  const [newUnitFactor, setNewUnitFactor] = useState('0.001');
  const [newUnitContentQty, setNewUnitContentQty] = useState('12');
  const [newUnitContentUnitId, setNewUnitContentUnitId] = useState('');
  const [newUnitPerUnit, setNewUnitPerUnit] = useState(false);
  const [newUnitPerUnitQty, setNewUnitPerUnitQty] = useState('0.25');
  const [newUnitPerUnitUnitId, setNewUnitPerUnitUnitId] = useState('');
  const [addingUnit, setAddingUnit] = useState(false);
  const [allUnits, setAllUnits] = useState<MeasurementUnit[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sync = () => setAllUnits(getUnits().map((u) => ({ ...u })));
    const t = window.setTimeout(sync, 0);
    window.addEventListener('measurement-units-updated', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('measurement-units-updated', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  /* قوائم الوحدات الظاهرة: إعدادات وحدات القياس بالترتيب نفسه،
     مع معرّف قاعدة البيانات لكل وحدة عشان الحفظ يفضل شغال. */
  const dbUnits = useDbUnits();
  const unitNameOf = (u: { name?: string | { ar?: string } }) =>
    typeof u.name === 'string' ? u.name : u.name?.ar || '';
  const orderedUnits = useMemo(
    () => unitsInSettingsOrder(dbUnits.length ? dbUnits : formOptions.units, allUnits, [formData.unitId]),
    [dbUnits, formOptions.units, allUnits, formData.unitId],
  );
  const warehouseOptions = useWarehouseOptions(sectionId);
  /* الافتراضي = أول وحدة في ترتيب الإعدادات. لو المستخدم غيّر الترتيب
     ويسه على الاختيار، القيمة المختارة تتبع الوحدة الأولى الجديدة. */
  const defaultUnitIdRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    const first = orderedUnits[0]?.id;
    if (!first || isEdit) return;
    const previous = defaultUnitIdRef.current;
    if (!formData.unitId || formData.unitId === previous) {
      setFormData((prev) => ({ ...prev, unitId: first }));
    }
    defaultUnitIdRef.current = first;
  }, [orderedUnits, isEdit, formData.unitId]);

  const openNewUnit = () => {
    setNewUnitName('');
    setNewUnitSymbol('');
    setNewUnitCategory('weight');
    setNewUnitRelation('base');
    setNewUnitFactor('0.001');
    setNewUnitContentQty('12');
    setNewUnitContentUnitId('');
    setNewUnitPerUnit(false);
    setNewUnitPerUnitQty('0.25');
    setNewUnitPerUnitUnitId('');
    setShowNewUnit(true);
  };

  const closeNewUnit = () => {
    setShowNewUnit(false);
    setNewUnitName('');
    setNewUnitSymbol('');
  };

  const handleAddUnit = async () => {
    const name = newUnitName.trim();
    const symbol = newUnitSymbol.trim();
    if (!name || !symbol) return;
    if (orderedUnits.some((u) => String(u.symbol || '').trim() === symbol.trim())) {
      toast.error('رمز مكرر', `الرمز «${symbol}» مستخدم بالفعل في وحدة أخرى.`);
      return;
    }
    const factor = parseLocalizedNumber(newUnitFactor);
    if (newUnitRelation === 'factor' && (!Number.isFinite(factor) || factor <= 0)) {
      toast.warning('معامل غير صحيح', 'أدخل معامل تحويل أكبر من صفر.');
      return;
    }
    let contentQty: number | undefined;
    let contentUnitId: string | undefined;
    if (newUnitRelation === 'content') {
      const q = parseLocalizedNumber(newUnitContentQty);
      if (!Number.isFinite(q) || q <= 0) {
        toast.warning('عدد غير صحيح', 'أدخل عدد الوحدات التي تحتويها هذه الوحدة.');
        return;
      }
      if (!newUnitContentUnitId) {
        toast.warning('وحدة مطلوبة', 'اختر نوع المحتوى الذي تحتويه الوحدة.');
        return;
      }
      contentQty = q;
      contentUnitId = newUnitContentUnitId;
    }
    let unitWeight: number | undefined;
    let unitWeightUnitId: string | undefined;
    if (newUnitCategory === 'count' && newUnitPerUnit) {
      const w = parseLocalizedNumber(newUnitPerUnitQty);
      if (!Number.isFinite(w) || w <= 0) {
        toast.warning('وزن غير صحيح', 'أدخل وزن / حجم العبوة الواحدة.');
        return;
      }
      if (!newUnitPerUnitUnitId) {
        toast.warning('وحدة مطلوبة', 'اختر وحدة الوزن / الحجم للعبوة.');
        return;
      }
      unitWeight = w;
      unitWeightUnitId = newUnitPerUnitUnitId;
    }
    const baseFactor = newUnitRelation === 'factor' && Number.isFinite(factor) && factor > 0 ? factor : 1;

    setAddingUnit(true);

    // الحفظ الكامل محلياً أولاً (نفس نموذج الإعدادات): يحتوي / وزن العبوة
    const provisionalId = `rmu-${Date.now()}`;
    const localUnit: MeasurementUnit = {
      id: provisionalId,
      name,
      symbol,
      category: newUnitCategory,
      isBase: newUnitRelation === 'base',
      factor: baseFactor,
      ...(contentQty != null && contentUnitId ? { hasContent: true, contentQuantity: contentQty, contentUnitId } : {}),
      ...(unitWeight != null && unitWeightUnitId ? { unitWeight, unitWeightUnitId } : {}),
    };
    const baseList = getUnits().length ? getUnits() : initUnits();
    saveUnits([...baseList.filter((u) => u.id !== provisionalId), localUnit]);
    setAllUnits(initUnits());

    // المزامنة مع قاعدة البيانات عبر نقطة الإعدادات الموحّدة (لا POST/PUT مباشر)
    let newId = provisionalId;
    try {
      const res = await fetch('/api/units/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          units: [{
            id: provisionalId,
            name,
            symbol,
            type: newUnitCategory === 'count' ? 'piece' : newUnitCategory,
            isBase: localUnit.isBase,
            conversionFactor: String(effectiveFactor(localUnit)),
          }],
          deleteMissing: false,
        }),
      });
      const json = await res.json().catch(() => null);
      const synced = Array.isArray(json?.data)
        ? (json.data as Array<{ id?: string; symbol?: string }>).find(
            (row) => String(row?.symbol || '').trim() === symbol
          )
        : null;
      if (res.ok && json?.success && synced?.id) newId = String(synced.id);
    } catch {
      /* بدون اتصال — يكفي الحفظ المحلي */
    }

    // /api/units/sync يتجاهل id المرسَل ويرجع id قاعدة البيانات — نعتمده محلياً.
    if (newId !== provisionalId) {
      saveUnits([
        ...baseList.filter((u) => u.id !== provisionalId && u.id !== newId),
        { ...localUnit, id: newId },
      ]);
      setAllUnits(initUnits());
    }

    setFormOptions(prev => ({
      ...prev,
      units: [...prev.units.filter((u) => u.id !== provisionalId && u.id !== newId), { id: newId, name, symbol }],
    }));
    setFormData(prev => ({ ...prev, unitId: newId }));
    setShowNewUnit(false);
    setNewUnitName('');
    setNewUnitSymbol('');

    const baseSym = allUnits.find((u) => u.category === newUnitCategory && u.isBase)?.symbol;
    const contentSym = allUnits.find((u) => u.id === newUnitContentUnitId)?.symbol;
    let desc = 'وحدة أساسية';
    if (newUnitRelation === 'factor') desc = `1 ${unitSymbol(symbol)} = ${formatQty(baseFactor, baseSym || newUnitCategory)}`;
    if (newUnitRelation === 'content' && contentQty != null) desc = `1 ${unitSymbol(symbol)} تحتوي ${formatQty(contentQty, contentSym)}`;
    if (unitWeight != null) {
      const wu = allUnits.find((u) => u.id === unitWeightUnitId)?.symbol;
      desc += ` — العبوة ${formatQty(unitWeight, wu)}`;
    }
    toast.success('تمت إضافة الوحدة', `تم إضافة الوحدة «${name}» (${symbol}) — ${desc}.`);
    setAddingUnit(false);
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<FormData> = {};

    if (!formData.nameAr.trim()) {
      newErrors.nameAr = 'اسم المادة مطلوب';
    }
    // وحدة القياس مطلوبة فقط عند الإضافة، أما التعديل فلا يُعطَّل لغيابها في بيانات قديمة
    if (!isEdit && !formData.unitId) {
      newErrors.unitId = 'وحدة القياس مطلوبة';
    }
    if (!sectionId && !formData.section) {
      newErrors.section = 'القسم مطلوب';
    }
    if ((isEdit && !formData.currentPrice.trim()) || (formData.currentPrice && !/^\d{1,10}(?:\.\d{1,4})?$/.test(formData.currentPrice))) {
      newErrors.currentPrice = 'السعر غير صالح';
    }

    setErrors(newErrors);

    // عند وجود أخطاء: انتقل تلقائياً إلى التبويب الذي يحتوي أول خطأ ليظهر للمستخدم
    const errorKeys = Object.keys(newErrors) as (keyof FormData)[];
    if (errorKeys.length > 0) {
      const fieldTab: Record<string, 'basic' | 'details' | 'stock' | 'safety'> = {
        nameAr: 'basic',
        section: 'basic',
        unitId: 'basic',
        currentPrice: 'stock',
      };
      for (const key of errorKeys) {
        const tab = fieldTab[key];
        if (tab) {
          setActiveTab(tab);
          break;
        }
      }
      toast.warning('لا يمكن الحفظ', 'يرجى إكمال الحقول المطلوبة المحددة بالأحمر أولاً.');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsSubmitting(true);

    const body = {
      section: sectionId || formData.section,
      code: formData.code || undefined,
      name: { ar: formData.nameAr, en: formData.nameEn || undefined },
      scientificName: formData.scientificName || undefined,
      inciName: formData.inciName || undefined,
      categoryId: formData.categoryId || undefined,
      supplierId: formData.supplierId || undefined,
      unitId: isEdit ? undefined : formData.unitId || undefined,
      function: formData.functionAr ? { ar: formData.functionAr } : undefined,
      description: formData.descriptionAr ? { ar: formData.descriptionAr } : undefined,
      usages: formData.usagesAr ? { ar: formData.usagesAr } : undefined,
      currentPrice: formData.currentPrice || '0',
      currentQuantity: isEdit ? undefined : formData.currentQuantity || '0',
      warehouseId: isEdit ? undefined : formData.warehouseId || undefined,
      minStock: formData.minStock || '0',
      storageConditions: formData.storageConditions || undefined,
      safetyInstructions: formData.safetyInstructions || undefined,
      warnings: formData.warnings || undefined,
    };

    try {
      const url = isEdit ? `/api/raw-materials/${id}` : '/api/raw-materials';
      const method = isEdit ? 'PUT' : 'POST';
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const result = await response.json();

      if (result.success) {
        const priceChanged =
          isEdit &&
          originalPrice !== '' &&
          body.currentPrice !== '' &&
          parseFloat(originalPrice) !== parseFloat(body.currentPrice);

        toast.success(
          isEdit ? 'تم حفظ التعديلات' : 'تمت إضافة المادة',
          priceChanged
            ? `تم تحديث بيانات المادة الخام بنجاح — وتغيير السعر من ${formatNumber(parseFloat(originalPrice))} إلى ${formatNumber(parseFloat(body.currentPrice as string))} ${currencySymbol}`
            : isEdit
              ? 'تم تحديث بيانات المادة الخام بنجاح'
              : 'أُضيفت المادة الخام إلى قاعدة البيانات بنجاح'
        );
        if (embedded) {
          await onSaved?.();
        } else {
          router.push(`${base}/raw-materials`);
        }
      } else {
        toast.error('فشل الحفظ', result.error || 'حدث خطأ أثناء حفظ البيانات');
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالسيرفر. تأكد من تشغيل قاعدة البيانات وحاول مجدداً.');
    } finally {
      setIsSubmitting(false);
    }
  };

  /* لون القسم — بيتغذى منه لون شارة العملة والوحدة */
  const SC = RMF_COLORS.blue500;
  /* قيمة الحد الأدنى في التلميح — أو الرقم لو اتكتب، أو «الحدّ المحدد» */
  const minStockPreview = formData.minStock.trim() ? formData.minStock.trim() : 'الحدّ المحدد';
  /* رمز الوحدة المختارة من قائمة النموذج — احتياطي للشارة */
  const activeUnitSymbol =
    formOptions.units.find((u) => u.id === formData.unitId)?.symbol ||
    formOptions.units.find((u) => u.id === formData.unitId)?.name ||
    UNIT_G;

  const TAB_META: Record<string, { icon: typeof FileText; sub: string }> = {
    basic: { icon: FileText, sub: 'الاسم بالعربية ووحدة القياس مطلوبين' },
    details: { icon: AlignLeft, sub: 'الوصف والوظيفة وأمثلة الاستخدام' },
    stock: { icon: Boxes, sub: 'السعر والكمية والحد الأدنى للمخزون' },
    safety: { icon: ShieldCheck, sub: 'شروط التخزين وإرشادات السلامة' },
  };

  const tabs: FormTab[] = [
    {
      id: 'basic',
      label: 'البيانات الأساسية',
      icon: FileText,
      required: [...(sectionId ? [] : [!!formData.section]), !!formData.nameAr.trim(), !!formData.unitId],
    },
    {
      id: 'details',
      label: 'التفاصيل',
      icon: AlignLeft,
      required: [!!formData.descriptionAr.trim()],
    },
    {
      id: 'stock',
      label: 'المخزون والسعر',
      icon: Boxes,
      required: [!!formData.unitId, !!formData.currentPrice.trim(), !!formData.currentQuantity.trim()],
    },
    {
      id: 'safety',
      label: 'السلامة والتخزين',
      icon: ShieldCheck,
      required: [!!formData.storageConditions.trim()],
    },
  ];

  /* عدّاد إكمال الحقول المطلوبة — بيظهر في هيدر الكارت */
  const totalRequired = tabs.reduce((n, t) => n + (t.required?.length ?? 0), 0);
  const doneRequired = tabs.reduce(
    (n, t) => n + (t.required?.filter(Boolean).length ?? 0),
    0
  );

  if (isEdit && materialLoading) return <p role="status">جاري تحميل المادة الخام…</p>;
  if (isEdit && materialError) return <div role="alert"><p>{materialError}</p><Button type="button" onClick={() => setMaterialAttempt(n => n + 1)}>إعادة المحاولة</Button><ButtonLink href={`${base}/raw-materials`}>العودة للخامات</ButtonLink></div>;

  return (
    <div data-section="raw-materials" className="form-tinted" style={moduleCssVars('raw-materials')}>
      {/* الهيدر الموحّد: أيقونة + عنوان + رجوع — نفس نموذج «إضافة مورد جديد» */}
      <PageHeader
        icon={<FlaskConical />}
        title={isEdit ? 'تعديل مادة خام' : t('raw_materials.add_new')}
        subtitle={isEdit ? 'تحديث بيانات المادة الخام' : 'إضافة مادة خام جديدة إلى قاعدة البيانات'}
        actions={
          <ButtonLink variant="back" href={`${base}/raw-materials`} >
            <ArrowRight size={18} />
            رجوع للقائمة
          </ButtonLink>
        }
      />

      <FormPage
        onSubmit={handleSubmit}
        grid={false}
        above={
          <FormTabs
            tabs={tabs}
            active={activeTab}
            onChange={(id) => setActiveTab(id as typeof activeTab)}
          />
        }
        title={tabs.find((t) => t.id === activeTab)?.label ?? ''}
        subtitle={TAB_META[activeTab]?.sub}
        icon={TAB_META[activeTab]?.icon}
        progress={
          <FormProgress done={doneRequired} total={totalRequired} check />
        }
          footer={
            <FormFooter align="start">
              <HeaderActionButton
                label={isSubmitting ? 'جاري الحفظ...' : isEdit ? 'حفظ التعديلات' : 'حفظ المادة الخام'}
                icon={isSubmitting ? <span className="loading-spinner w-4 h-4" /> : <Save size={20} />}
                color={SC}
                colorLight={RMF_COLORS.blue100}
                index={0}
                type="submit"
                disabled={isSubmitting}
              />
              <HeaderActionButton
                label="إلغاء"
                icon={<X size={20} />}
                color={RMF_COLORS.red600}
                colorLight={RMF_COLORS.red200}
                index={1}
                href={`${base}/raw-materials`}
              />
            </FormFooter>
          }
        >

            {/* البيانات الأساسية */}
            {activeTab === 'basic' && (
              <div>
              <div className="form-grid-2">
                {!sectionId && (
                  <Field
          label={<>
            <FieldIcon><LayoutGrid size={15} /></FieldIcon>
                      القسم <span className="text-[color:var(--c-red-500)]">*</span>
          </>}
          htmlFor="fld-rawmaterialform-1"
        >
          <Select
                                placeholder="اختر القسم"
                                popupClassName="tinted-popup"
                                options={sectionOptions}
                                value={formData.section}
                                onChange={(v) => { setFormData((prev) => ({ ...prev, section: v as SectionId })); if (errors.section) setErrors((prev) => ({ ...prev, section: '' })); }}
                              />
                              {errors.section && (
                                <span className="error-message">{errors.section}</span>
                              )}
        </Field>
                )}
                <FormRenderer
                  fields={createRawMaterialPilotFields(pilotValues, ['code'])}
                  values={pilotValues}
                  onChange={handlePilotChange}
                  rootless
                />

                <div className="sm:col-span-2 form-group-divider" />

                <Field
          label={<>
            <FieldIcon><Type size={15} /></FieldIcon>
                    الاسم بالعربية <span className="text-[color:var(--c-red-500)]">*</span>
          </>}
          htmlFor="fld-rawmaterialform-3"
        >
          <TextField bare id="fld-rawmaterialform-3"
                              type="text"
                              name="nameAr"
                              className={errors.nameAr ? 'input-error' : ''}
                              placeholder="مثال: تكسابون"
                              value={formData.nameAr}
                              onChange={setField('nameAr')}
                            />
                            {errors.nameAr && (
                              <span className="error-message">{errors.nameAr}</span>
                            )}
        </Field>

                <Field
          label={<>
            <FieldIcon><Languages size={15} /></FieldIcon>الاسم بالإنجليزية
          </>}
          htmlFor="fld-rawmaterialform-4"
        >
          <TextField bare id="fld-rawmaterialform-4"
                              type="text"
                              name="nameEn"
                              placeholder="مثال: SLES"
                              value={formData.nameEn}
                              onChange={setField('nameEn')}
                              dir="ltr"
                            />
                              <span className="rm-field-hint">اسم المادة بالإنجليزية — بيظهر في الفواتير والصور العربية</span>
        </Field>

                <div className="sm:col-span-2 form-group-divider" />

                <Field
          label={<>
            <FieldIcon><FlaskConical size={15} /></FieldIcon>الاسم العلمي
          </>}
          htmlFor="fld-rawmaterialform-5"
        >
          <TextField bare id="fld-rawmaterialform-5"
                              type="text"
                              name="scientificName"
                              placeholder="مثال: Sodium Laureth Sulfate"
                              value={formData.scientificName}
                              onChange={setField('scientificName')}
                              dir="ltr"
                            />
                              <span className="rm-field-hint">الاسم العلمي باللاتينية — بيظهر في البحث</span>
        </Field>

                <Field
          label={<>
            <FieldIcon><BadgeCheck size={15} /></FieldIcon>اسم INCI
          </>}
          htmlFor="fld-rawmaterialform-6"
        >
          <TextField bare id="fld-rawmaterialform-6"
                              type="text"
                              name="inciName"
                              placeholder="مثال: Sodium Laureth-2-Sulfate"
                              value={formData.inciName}
                              onChange={setField('inciName')}
                              dir="ltr"
                            />
                              <span className="rm-field-hint">الاسم المعتمد في TradeRimo الدولي</span>
        </Field>

                <div className="sm:col-span-2 form-group-divider" />

                <Field
          label={<>
            <FieldIcon><Tags size={15} /></FieldIcon>
                    التصنيف
                    {formData.categoryId && (() => {
                      const sel = formOptions.categories.find((c) => c.id === formData.categoryId);
                      if (!sel) return null;
return (
                        <span  className="rmf-auto-2">
                          <RMStatusPill bg={sel.color || RMF_COLORS.slate600} border={`color-mix(in srgb, ${sel.color || RMF_COLORS.slate600} 72%, ${RMF_COLORS.black})`}>
                            {sel.name}
                          </RMStatusPill>
                        </span>
                      );
                    })()}
          </>}
        >
          <div  className="rmf-auto-3">
                              <div  className="rmf-auto-4">
                                <Select
                                  placeholder="اختر التصنيف"
                                  className="w-full"
                                  popupClassName="tinted-popup"
                                  options={formOptions.categories.map((c) => ({ value: c.id, label: c.name, color: c.color || undefined }))}
                                  value={formData.categoryId}
                                  onChange={(v) => setFormData((prev) => ({ ...prev, categoryId: v }))}
                                />
                              </div>
                              {formData.categoryId && (
                                <Button
                                  bare
                                  type="button"
                                  onClick={() => setPendingDeleteCategoryId(formData.categoryId)}
                                  title="حذف التصنيف"
                        
                                 className="rmf-auto-5">
                                  <Trash2 size={18} />
                                </Button>
                              )}
                              {formData.categoryId && (
                                <Button bare type="button" onClick={() => openEditCategory(formData.categoryId)}
                                  title="تعديل التصنيف المحدد"
                                   className="rmf-auto-6">
                                  <Edit size={18} />
                                </Button>
                              )}
                              <Button bare type="button" onClick={openNewCategory}
                                title="إضافة تصنيف جديد"
                                 className="rmf-auto-7">
                                <Plus size={18} />
                              </Button>
                            </div>
        </Field>

                <Field
          label={<>
            <FieldIcon><Truck size={15} /></FieldIcon>المورد
          </>}
        >
          <Select
                              placeholder="اختر المورد"
                              className="w-full"
                              popupClassName="tinted-popup"
                              options={formOptions.suppliers.map((s) => ({ value: s.id, label: s.name }))}
                              value={formData.supplierId}
                              onChange={(v) => setFormData((prev) => ({ ...prev, supplierId: v }))}
                            />
        </Field>

                <Field
          label={<>
            <FieldIcon><Ruler size={15} /></FieldIcon>
                    وحدة القياس <span className="text-[color:var(--c-red-500)]">*</span>
          </>}
        >
          <div  className="rmf-auto-3">
                              <div  className="rmf-auto-4">
                                <Select
                                  placeholder="اختر الوحدة"
                                  className="w-full"
                                  popupClassName="tinted-popup"
                                  options={orderedUnits.map((u) => ({ value: u.id, label: `${unitNameOf(u)} (${u.symbol})` }))}
                                  value={formData.unitId}
                                  disabled={isEdit}
                                  onChange={(v) => setFormData((prev) => ({ ...prev, unitId: v }))}
                                />
                              </div>
                              <Button bare type="button" onClick={openNewUnit}
                                title="إضافة وحدة قياس جديدة"
                                 className="rmf-auto-7">
                                <Plus size={18} />
                              </Button>
                            </div>
                            {errors.unitId && <span className="error-message">{errors.unitId}</span>}
        </Field>
              </div>
            </div>
            )}

            {/* التفاصيل */}
            {activeTab === 'details' && (
              <div className="form-grid-2">
                <FormRenderer
                  fields={createRawMaterialPilotFields(pilotValues, ['functionAr'])}
                  values={pilotValues}
                  onChange={handlePilotChange}
                  rootless
                />

                <div className="sm:col-span-2 form-group-divider" />

                <Field
          label={<>
            <FieldIcon><AlignLeft size={15} /></FieldIcon>الوصف
          </>}
          htmlFor="fld-rawmaterialform-8"
        >
          <Textarea bare id="fld-rawmaterialform-8"
                              name="descriptionAr"
                              rows={3}
                              placeholder="وصف تفصيلي للمادة الخام..."
                              value={formData.descriptionAr}
                              onChange={setField('descriptionAr')}
                            />
        </Field>

                <Field
          label={<>
            <FieldIcon><Droplets size={15} /></FieldIcon>الاستخدامات
          </>}
          htmlFor="fld-rawmaterialform-9"
        >
          <Textarea bare id="fld-rawmaterialform-9"
                              name="usagesAr"
                              rows={3}
                              placeholder="استخدامات المادة في التركيبات المختلفة..."
                              value={formData.usagesAr}
                              onChange={setField('usagesAr')}
                            />
        </Field>
              </div>
            )}

            {/* المخزون والسعر */}
            {activeTab === 'stock' && (
              <div className="form-grid-2">
                <Field
          label={<>
            <FieldIcon><Coins size={15} /></FieldIcon>السعر الحالي
          </>}
          htmlFor="fld-rawmaterialform-10"
        >
          <MeasureField
                              value={formData.currentPrice}
                              onChange={(v) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  currentPrice: v,
                                  ...(errors.currentPrice ? { currentPrice: '' } : null),
                                }))
                              }
                              badge="currency"
                              placeholder="0.00"
                              accent={SC}
                            />
                            {errors.currentPrice && (
                              <span className="error-message">{errors.currentPrice}</span>
                            )}
        </Field>

                <Field
          label={<>
            <FieldIcon><Ruler size={15} /></FieldIcon>وحدة القياس
          </>}
          htmlFor="fld-rawmaterialform-10b"
        >
          <UnitSelect
                              options={orderedUnits.map((u) => ({
                                value: u.id,
                                label: String(u.symbol || unitNameOf(u) || ''),
                              }))}
                              popupClassName="tinted-popup"
                              value={formData.unitId}
                              disabled={isEdit}
                              onChange={(v) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  unitId: v,
                                  ...(errors.unitId ? { unitId: '' } : null),
                                }))
                              }
                              size="md"
                            />
                            {errors.unitId && <span className="error-message">{errors.unitId}</span>}
        </Field>

                <div className="sm:col-span-2 form-group-divider" />

                <Field
          label={<>
            <FieldIcon><Boxes size={15} /></FieldIcon>الكمية الحالية
          </>}
          htmlFor="fld-rawmaterialform-11b"
        >
          <MeasureField
                              value={formData.currentQuantity}
                              readOnly={isEdit}
                              onChange={(v) => setFormData((prev) => ({ ...prev, currentQuantity: v }))}
                              badge="unit"
                              unitId={formData.unitId}
                              unitSymbol={activeUnitSymbol}
                              placeholder="0"
                              accent={SC}
                            />
        </Field>

                {isEdit ? <p>تعديل الكمية أو وحدة المخزون أو المستودع غير متاح من هذا النموذج؛ استخدم حركات المخزون المناسبة.</p> : (
                <WarehouseSelect
                  value={formData.warehouseId}
                  onChange={(v) => setFormData((prev) => ({ ...prev, warehouseId: v }))}
                  options={warehouseOptions}
                  hint="الرصيد الافتتاحي يُسجَّل في هذا المستودع، ويُقترح عند استلام المشتريات."
                />
                )}

                <Field
          label={<>
            <FieldIcon><AlertTriangle size={15} /></FieldIcon>الحد الأدنى للمخزون
          </>}
          htmlFor="fld-rawmaterialform-12"
        >
          <MeasureField
                              value={formData.minStock}
                              onChange={(v) => setFormData((prev) => ({ ...prev, minStock: v }))}
                              badge="unit"
                              unitId={formData.unitId}
                              unitSymbol={activeUnitSymbol}
                              placeholder="0"
                              accent={SC}
                            />
                            <div
                              className="rm-min-hint"
                              role="note"
                            >
                              <Bell size={15} />
                              <span>
                                <b>تنبيه تلقائي:</b> هيتنبهالك أول ما رصيد المخزون يوصل أو ينزل تحت {minStockPreview} {activeUnitSymbol}.
                              </span>
                            </div>
        </Field>
              </div>
            )}

            {/* السلامة والتخزين */}
            {activeTab === 'safety' && (
              <div className="form-grid-2">
                <Field
          label={<>
            <FieldIcon><Archive size={15} /></FieldIcon>شروط التخزين
          </>}
          htmlFor="fld-rawmaterialform-13"
        >
          <Textarea bare id="fld-rawmaterialform-13"
                              name="storageConditions"
                              rows={3}
                              placeholder="مثال: يحفظ في مكان جاف بعيداً عن أشعة الشمس المباشرة..."
                              value={formData.storageConditions}
                              onChange={setField('storageConditions')}
                            />
        </Field>

                <div className="sm:col-span-2 form-group-divider" />

                <Field
          label={<>
            <FieldIcon><ShieldCheck size={15} /></FieldIcon>تعليمات السلامة
          </>}
          htmlFor="fld-rawmaterialform-14"
        >
          <Textarea bare id="fld-rawmaterialform-14"
                              name="safetyInstructions"
                              rows={3}
                              placeholder="مثال: يرتدى قفازات واقية عند التعامل..."
                              value={formData.safetyInstructions}
                              onChange={setField('safetyInstructions')}
                            />
        </Field>

                <div className="sm:col-span-2 form-group-divider" />

                <Field
          label={<>
            <FieldIcon><AlertTriangle size={15} /></FieldIcon>التحذيرات
          </>}
          htmlFor="fld-rawmaterialform-15"
        >
          <Textarea bare id="fld-rawmaterialform-15"
                              name="warnings"
                              rows={3}
                              placeholder="مثال: يسبب تهيج الجلد والعين..."
                              value={formData.warnings}
                              onChange={setField('warnings')}
                            />
        </Field>
              </div>
            )}
      </FormPage>

      {/* نافذة إضافة / تعديل تصنيف مع معاينة حية — بنفس هوية الفورم */}
      <Modal
        isOpen={showNewCategory}
        onClose={closeCategoryEditor}
        title={editingCategoryId ? 'تعديل التصنيف' : 'إضافة تصنيف جديد'}
  subtitle="الاسم والنوع والأيقونة"
        icon={Tags}
        size="full"
        className="form-tinted"
        footer={
          /* في RTL: أول عنصر = أقصى اليمين. الأساسي الأول، إلغاء بعده، والحذف في الآخر —
             كلهم بنفس شكل أزرار الهيدر (زر ملوّن + مربع أيقونة أبيض) عشان مفيش لون يكسر التاني */
          <div className="flex items-center gap-2">
            <HeaderActionButton
              label={addingCategory ? 'جارٍ الحفظ...' : editingCategoryId ? 'حفظ التعديل' : 'إضافة التصنيف'}
              icon={addingCategory ? <span className="loading-spinner w-4 h-4" /> : <Check size={20} />}
              color={SC}
              colorLight={RMF_COLORS.blue100}
              index={0}
              disabled={addingCategory || !newCategoryName.trim() || !validCategoryColor}
              onClick={saveCategory}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color={RMF_COLORS.red600}
              colorLight={RMF_COLORS.red200}
              index={1}
              onClick={closeCategoryEditor}
            />
            {editingCategoryId && (
              <HeaderActionButton
                label="حذف التصنيف"
                icon={<Trash2 size={20} />}
                color={RMF_COLORS.red600}
                colorLight={RMF_COLORS.red200}
                index={2}
                onClick={() => setPendingDeleteCategoryId(editingCategoryId)}
              />
            )}
          </div>
        }
      >
        <div className="space-y-4">
          {/* المعاينة الحية: نفس شكل البادج في الجدول */}
          <div
            
           className="rmf-auto-8" style={{ ['--rmf-dyn-2' as string]: 'var(--surface)' }}>
<span  className="rmf-auto-9">معاينة الشكل:</span>
            <RMStatusPill bg={newCategoryColor} border={`color-mix(in srgb, ${newCategoryColor} 72%, ${RMF_COLORS.black})`}>
              {newCategoryName.trim() || 'اسم التصنيف'}
            </RMStatusPill>
          </div>

          <Field label={<><FieldIcon><Tags size={15} /></FieldIcon>اسم التصنيف</>} required htmlFor="fld-rawmaterialform-16">
            <TextField bare id="fld-rawmaterialform-16"
              type="text"
              placeholder="مثال: مواد فعالة سطحياً"
              value={newCategoryName}
              onChange={(v) => setNewCategoryName(v)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveCategory(); } }}
              autoFocus
            />
          </Field>

          <Field label={<><FieldIcon><Hash size={15} /></FieldIcon>كود لون التصنيف</>} htmlFor="category-color-code">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <ColorInput
                ariaLabel="لون المادة"
                value={newCategoryColor}
                onChange={selectCategoryColor}
                className="w-10 h-10 dsr-chip border border-[color:var(--c-slate-300)] cursor-pointer"
                title="منتقي ألوان حر"
              />
              <TextField bare
                id="category-color-code"
                type="text"
                dir="ltr"
                className="font-mono w-40"
                value={categoryColorText}
                placeholder={RMF_COLORS.blue600}
                spellCheck={false}
                autoComplete="off"
                ariaInvalid={!validCategoryColor}
                ariaDescribedBy="category-color-help"
                onChange={(v) => {
                  setCategoryColorText(v);
                  const hex = v.trim().replace(/^#/, '');
                  if (/^[0-9a-f]{6}$/i.test(hex)) setNewCategoryColor(`#${hex.toLowerCase()}`);
                }}
                onBlur={() => {
                  if (validCategoryColor) setCategoryColorText(newCategoryColor);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { e.preventDefault(); saveCategory(); }
                }}
              />
<RMStatusPill bg={newCategoryColor} border={`color-mix(in srgb, ${newCategoryColor} 72%, ${RMF_COLORS.black})`}>
                {newCategoryColor}
              </RMStatusPill>
            </div>
            <p id="category-color-help" className={`text-sm mb-2 ${validCategoryColor ? 'text-[color:var(--c-slate-500)]' : 'text-[color:var(--c-red-600)]'}`}>
              {validCategoryColor ? 'اكتب كود اللون من 6 خانات، مع أو بدون #، مثل 2563EB.' : 'كود غير صحيح: استخدم 6 خانات من 0–9 وA–F، مثل 2563EB.'}
            </p>
            <ColorFamilies
              families={CAT_COLOR_FAMILIES}
              value={newCategoryColor}
              onChange={selectCategoryColor}
              ariaLabel="درجات لون التصنيف"
              className="max-h-[var(--p-px-168)] overflow-y-auto"
            />
          </Field>
        </div>
      </Modal>

      {/* ===== تأكيد حذف التصنيف ===== */}
      <DeleteConfirm
        isOpen={!!pendingDeleteCategoryId}
        title="تأكيد حذف التصنيف"
        headline={`«${pendingCategoryName}»`}
        effect={<>(هيختفي نهائيًا من <b>قائمة التصنيفات</b> ومن كل المواد الخام الي عليه.)</>}
        warning="الإجراء ده ما بيتترجعش — التصنيف هيختفي خلاص."
        deleting={deletingCategory}
        onConfirm={deleteCategory}
        onCancel={() => setPendingDeleteCategoryId(null)}
      />

      <Modal
        isOpen={showNewUnit}
        onClose={closeNewUnit}
        title="إضافة وحدة قياس"
        subtitle="الاسم والرمز والنوع والفئة"
        icon={Package}
        size="full"
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton
              label={addingUnit ? 'جارٍ الحفظ...' : 'حفظ الوحدة'}
              icon={addingUnit ? <span className="loading-spinner w-4 h-4" /> : <Check size={20} />}
              color={UNIT_SC.main}
              colorLight={UNIT_SC.softer}
              index={0}
              disabled={addingUnit || !newUnitName.trim() || !newUnitSymbol.trim()}
              onClick={handleAddUnit}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color={RMF_COLORS.red600}
              colorLight={RMF_COLORS.red200}
              index={1}
              onClick={closeNewUnit}
            />
          </>
        }
      >
        <div className="units-form-lg space-y-6">
          <div className="grid grid-cols-2 gap-5 items-center">
            <Field label="اسم الوحدة">
              
              <TextField bare
                type="text"
                
                placeholder="مثال: كيلوجرام"
                value={newUnitName}
                onChange={(v) => setNewUnitName(v)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddUnit(); } }}
                autoFocus
               className="rmf-auto-10" />
            </Field>
            <Field label="الرمز المختصر">
              
              <TextField bare
                type="text"
                
                placeholder="مثال: كجم"
                value={newUnitSymbol}
                onChange={(v) => setNewUnitSymbol(v)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddUnit(); } }}
               className="rmf-auto-10" />
            </Field>
          </div>

          <Field label="نوع الوحدة">
            
            <UnitChips
              options={UNIT_CATEGORY_ORDER.map((c) => ({
                value: c,
                label: UNIT_CATEGORY_LABELS[c],
                icon: UNIT_CATEGORY_META[c].icon,
              }))}
              value={newUnitCategory}
              onChange={(v) => setNewUnitCategory(v as UnitCategory)}
            />
          </Field>

          <Field label="علاقة الوحدة">
            
            <UnitChips
              options={[
                { value: 'base', label: 'أساسية', icon: <Ruler size={15} /> },
                { value: 'factor', label: 'معامل تحويل', icon: <Boxes size={15} /> },
                { value: 'content', label: 'تحتوي على', icon: <Package size={15} /> },
              ]}
              value={newUnitRelation}
              onChange={(v) => setNewUnitRelation(v as UnitRelationMode)}
            />
          </Field>

          {newUnitRelation === 'base' && (
            <div
              className="dsr-control p-5 border-2 flex items-start gap-3 font-bold rmf-auto-11"
              
             style={{ ['--rmf-dyn-3' as string]: UNIT_SC.soft, ['--rmf-dyn-4' as string]: UNIT_SC.light, ['--rmf-dyn-5' as string]: UNIT_SC.deep }}>
              <Ruler size={18} className="shrink-0 mt-0.5" />
              <p>
                هذه الوحدة ستصبح المرجع الأساسي لفئة «{UNIT_CATEGORY_LABELS[newUnitCategory]}»، وسيُحسب الجميع بالنسبة
                لها. إن وُجدت أساسية أخرى في الفئة نفسها ستتوقف عن كونها أساسية تلقائياً.
              </p>
            </div>
          )}

          {newUnitRelation === 'factor' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
              <Field label={<>معامل التحويل للأساسية</>} htmlFor="fld-rawmaterialform-17">
                <NumberField id="fld-rawmaterialform-17" placeholder="مثال: 0.001" value={newUnitFactor} onChange={setNewUnitFactor} />
              </Field>
              <p className="text-sm font-bold pb-2 rmf-auto-12" >
                1 {newUnitSymbol || 'الوحدة'} ={' '}
                <span className="font-black rmf-auto-13"  style={{ ['--rmf-dyn-6' as string]: UNIT_SC.main }}>
                  {newUnitFactor || '…'}
                </span>{' '}
                × {allUnits.find((u) => u.category === newUnitCategory && u.isBase)?.symbol || UNIT_CATEGORY_LABELS[newUnitCategory]}
              </p>
            </div>
          )}

          {newUnitRelation === 'content' && (
            <>
              <div
                className="grid grid-cols-2 gap-4 rmf-auto-14"
                
              >
                <Field label={<>تحتوي على عدد من</>} htmlFor="fld-rawmaterialform-18">
                  <NumberField id="fld-rawmaterialform-18" placeholder="مثال: 12" value={newUnitContentQty} onChange={setNewUnitContentQty} />
                </Field>
                <Field label={<>نوع المحتوى</>}>
                  <Select
                    placeholder="اختر الوحدة المحتواة..."
                    options={allUnits.map((u) => ({
                      value: u.id,
                      label: `${u.name} (${u.symbol}) — ${UNIT_CATEGORY_LABELS[u.category]}`,
                    }))}
                    value={newUnitContentUnitId}
                    onChange={(v) => setNewUnitContentUnitId(v)}
                  />
                </Field>
              </div>
              <p
                className="font-bold text-center mt-3 rmf-auto-15"
                
              >
                مثال: العلبة تحتوي 12 قطعة (عدد)، أو تحتوي 500 جم (وزن/حجم).
              </p>
            </>
          )}

          {newUnitCategory === 'count' && (
            <div className="dsr-control p-5 border-2 rmf-auto-16"  style={{ ['--rmf-dyn-3' as string]: UNIT_SC.soft, ['--rmf-dyn-4' as string]: UNIT_SC.light }}>
              <label
                className="input-label mb-3 block text-center font-black rmf-auto-17"
                
               style={{ ['--rmf-dyn-5' as string]: UNIT_SC.deep }}>
                <FieldIcon><Weight size={15} /></FieldIcon>
                وزن / حجم العبوة الواحدة
              </label>
              <div className="flex justify-center">
                <UnitChips
                  options={[
                    { value: 'no', label: 'بدون وزن', icon: <Package size={15} /> },
                    { value: 'yes', label: 'له وزن للعبوة الواحدة', icon: <Weight size={15} /> },
                  ]}
                  value={newUnitPerUnit ? 'yes' : 'no'}
                  onChange={(v) => setNewUnitPerUnit(v === 'yes')}
                />
              </div>
              {newUnitPerUnit && (
                <div
                  className="grid grid-cols-2 gap-4 mt-4 rmf-auto-14"
                  
                >
                  <Field label={<>وزن / حجم كل عبوة أو قطعة</>} htmlFor="fld-rawmaterialform-19">
                    <NumberField id="fld-rawmaterialform-19" placeholder="مثال: 0.25" value={newUnitPerUnitQty} onChange={setNewUnitPerUnitQty} />
                  </Field>
                  <Field label={<>وحدة الوزن / الحجم</>}>
                    <Select
                      placeholder="اختر الوحدة..."
                      options={allUnits
                        .filter((u) => u.category === 'weight' || u.category === 'volume')
                        .map((u) => ({
                          value: u.id,
                          label: `${u.name} (${u.symbol})${u.isBase ? ' — أساسية' : ''}`,
                        }))}
                      value={newUnitPerUnitUnitId}
                      onChange={(v) => setNewUnitPerUnitUnitId(v)}
                    />
                  </Field>
                </div>
              )}
              {newUnitPerUnit &&
                (() => {
                  const c = allUnits.find((u) => u.id === newUnitContentUnitId);
                  if (newUnitRelation === 'content' && c && c.category === 'count') {
                    return (
                      <p
                        className="font-bold text-center mt-3 rmf-auto-18"
                        
                       style={{ ['--rmf-dyn-5' as string]: UNIT_SC.deep }}>
                        هو وزن القطعة الواحدة داخل العبوة ({c.name})، ويُحسب إجمالي العبوة تلقائياً = عددها × هذا
                        الوزن.
                      </p>
                    );
                  }
                  return null;
                })()}
            </div>
          )}

          <p className="font-bold rmf-auto-19" >
            كل وحدة من فئة: وزن (كجم/جم/طن)، حجم (لتر/مل)، أو عدد (قطعة/علبة/كرتونة). وحدة العدد يمكن ربطها بمحتوى
            (مثال: العلبة تحتوي 12 قطعة أو 25 كجم) أو بوزنٍ لكل عبوة، ويُحسب إجمالي الوزن تلقائياً.
          </p>
        </div>
      </Modal>
    </div>
  );
}