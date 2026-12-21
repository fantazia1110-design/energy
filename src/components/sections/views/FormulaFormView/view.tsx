'use client';
import {archiveLocalFormulaRevision} from '@/lib/formula-revisions';
import { ButtonLink } from '@/design/primitives/Button';
import { UNIT_G, UNIT_KG } from '@/lib/unit-defaults';
import { Img } from '@/design/primitives/Image';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { memo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight, Save, Plus, AlertTriangle, Lightbulb, Copy,
  ListOrdered, FlaskConical, Layers, Upload, X, Image as ImageIcon,
  Check, Percent, DollarSign, Beaker, Thermometer, Timer, Wrench, Ruler, Scale, ListChecks, Sparkles, ArrowUpRight, ClipboardList, ChevronDown,
  Type, Hash, Tags, FileText, Award,
} from 'lucide-react';
import Modal from '@/design/primitives/overlay/Modal';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import { BlockRenderer } from '@/design/blocks';
import { loadQualities, upsertQuality, deleteQuality, type QualityDef } from '@/lib/quality-store';
import { formatNumber, normalizePercentages } from '@/lib/utils';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import { FormCard as FormCard } from '@/design/primitives/Card';
import { FormPageTemplate } from '@/components/templates/PageArchetypes';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import { TextField, Textarea, FileInput } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import MethodStepsCard from '@/components/formula/MethodStepsCard';
import LinesNoteCard from '@/components/formula/LinesNoteCard';
import type { SectionId } from '@/config/sections';
import Select from '@/design/primitives/field/Select';
import { IngValueBox, IngPickBox, IngSummaryCard, DraftNumericInput, IngTableHeader, IngEditRow } from '@/components/formula/IngredientTemplate';
import { CountText, MoneyAmount } from '@/design/primitives/Text';
import { MaterialPickerModal, MaterialCreatorModal, type MaterialSelection } from '@/components/formula/MaterialPickerModal';
import { useToast } from '@/design/primitives/feedback/Toast';
import { processImageUpload } from '@/lib/image-upload';
import { FF_COLORS } from '@/design/palette/screens/formulas';
import { useAllUnits } from '@/lib/units';
import { useSectionList } from '@/lib/use-section-list';
import { mapApiMaterial } from '@/lib/raw-materials-sample';
import {
  createFormula, updateFormula, getFormula, type Formula, type FormulaIngredient, type FormulaStep,
} from '@/lib/formula-store';
import {
  loadCategories, categoriesForSection, getCategory, useCategoriesVersion,
} from '@/lib/category-store';
import {
  cleanMethodLine,
  gramsPerUnit,
  gramsPerUnitOf,
  hexToRgb,
  normalizeToTrial,
  unitFactorOf,
} from './model';
import { resolveMaterialLine } from '@/domain/costing/material-line';
import { round2, round4 } from '@/lib/round';
import { FormProgress, FormActionBar } from '@/design/system/FormPage';
import { Field } from '@/design/primitives/field/Field';
import EmptyState from '@/design/primitives/feedback/EmptyState';

/* أدوات الحساب/التنسيق → FormulaFormView.model.ts */




/* صف التعديل يستقبل التكلفة كنص، لكن العرض الموحّد للمبالغ يمرّ عبر MoneyAmount.
   توسيع محلي للـ prop عند حدود العرض بدون لمس المكوّن المشترك. */
type MoneyEditRowProps = Omit<React.ComponentProps<typeof IngEditRow>, 'costText'> & { costText: React.ReactNode };
const MoneyIngEditRow = IngEditRow as unknown as React.ComponentType<MoneyEditRowProps>;

const WarnStat = memo(function WarnStat({ label, value, c, cl, icon }: { label: string; value: string; c: string; cl: string; icon: React.ReactNode }) {
  const rgb = hexToRgb(c);
  return (
    <div
      className="bravo-warn-stat relative flex flex-col items-center justify-center gap-0.5 dsr-chip py-1.5 px-1 text-center overflow-hidden ff-auto-1"
      
     style={{ ['--ff-dyn-1' as string]: `linear-gradient(145deg, ${cl}, ${c})`, ['--bravo-warn-rgb' as string]: `${rgb.r}, ${rgb.g}, ${rgb.b}` }}>
      <div className="warn-stat-shine ff-auto-2" aria-hidden="true"   />
      <span className="flex items-center justify-center w-7 h-7 dsr-pill bg-[color:var(--sys-surface)] shrink-0 relative z-[2] leading-none ff-auto-3" >{icon}</span>
      <p className="text-xs font-black relative z-[2] ff-auto-4" >{label}</p>
      <p suppressHydrationWarning className="text-lg font-black relative z-[2] m-0 ff-auto-5" ><span className="num-text">{value}</span></p>
    </div>
  );
});

let ingredientSeq = 0;
let stepSeq = 0;
const nuid = (p: string) => {
  const seq = p === 'ing' ? ++ingredientSeq : ++stepSeq;
  return `${p}-${Date.now()}-${seq}`;
};

function compressImage(dataUrl: string, cb: (out: string) => void) {
  const img = new Image();
  img.onload = () => {
    const max = 1024;
    let w = img.width;
    let h = img.height;
    if (!w || !h) { cb(dataUrl); return; }
    if (w > max || h > max) { const r = Math.min(max / w, max / h); w = Math.round(w * r); h = Math.round(h * r); }
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) { cb(dataUrl); return; }
    ctx.drawImage(img, 0, 0, w, h);
    const isPng = dataUrl.startsWith('data:image/png');
    if (isPng) {
      cb(c.toDataURL('image/png'));
    } else {
      ctx.fillStyle = FF_COLORS.white;
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      cb(c.toDataURL('image/jpeg', 0.85));
    }
  };
  img.onerror = () => cb(dataUrl);
  img.src = dataUrl;

  // مهلة أمان حتى لا يُعلق التحميل إذا فشل فك ترميز الصورة
  const t = window.setTimeout(() => { img.onload = null; img.onerror = null; }, 8000);
  img.addEventListener('load', () => window.clearTimeout(t), { once: true });
  img.addEventListener('error', () => window.clearTimeout(t), { once: true });
}

const STATUS_META: Record<Formula['status'], { label: string; bg: string; text: string; border: string; dot: string; c: string }> = {
  approved: { label: 'معتمدة', bg: 'bg-[color:var(--c-emerald-100)]', text: 'text-[color:var(--c-emerald-700)]', border: 'border-[color:var(--c-emerald-300)]', dot: 'bg-[color:var(--c-emerald-500)]', c: FF_COLORS.green600 },
  testing: { label: 'تحت الاختبار', bg: 'bg-[color:var(--c-amber-100)]', text: 'text-[color:var(--c-amber-700)]', border: 'border-[color:var(--c-amber-300)]', dot: 'bg-[color:var(--c-amber-500)]', c: FF_COLORS.amber600 },
  draft: { label: 'مسودة', bg: 'bg-[color:var(--c-slate-100)]', text: 'text-[color:var(--c-slate-600)]', border: 'border-[color:var(--c-slate-300)]', dot: 'bg-[color:var(--c-slate-400)]', c: FF_COLORS.slate500 },
  archived: { label: 'مؤرشفة', bg: 'bg-[color:var(--c-blue-100)]', text: 'text-[color:var(--c-blue-700)]', border: 'border-[color:var(--c-blue-300)]', dot: 'bg-[color:var(--c-blue-500)]', c: FF_COLORS.blue600 },
};

const FORM_DEFAULT_COLOR = { c: FF_COLORS.violet600, cl: FF_COLORS.violet400 };

interface MaterialItem { id: string; name: string; unit: string; price: number }

interface Props {
  sectionId?: SectionId;
  editId?: string;
}




export default function FormulaFormView({ sectionId, editId }: Props) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const router = useRouter();
  const toast = useToast();
  const existing: Formula | undefined = editId ? getFormula(editId) : undefined;
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    Promise.resolve().then(() => {
      setHydrated(true);
    });
  }, []);
  const unitsState = useAllUnits();
  /* أول وحدة في ترتيب الإعدادات = الافتراضي في كل قوائم الوحدات */
  const firstUnit = unitsState.symbols[0] || UNIT_KG;
  const fetchedRaw = useSectionList<Record<string, unknown>>('/api/raw-materials', sectionId);
  const materials = useMemo<MaterialItem[]>(
    () => fetchedRaw.data.map((row) => {
      const rm = mapApiMaterial(row);
      return { id: rm.id, name: rm.name?.ar || '', unit: rm.unitSymbol || firstUnit, price: parseFloat(rm.currentPrice) || 0 };
    }),
    [fetchedRaw.data, firstUnit]
  );
  const [savingNewMaterial, setSavingNewMaterial] = useState(false);

  const [name, setName] = useState(existing?.name || '');
  const [code, setCode] = useState(() => existing?.code || `FRM-${Math.floor(1000 + Math.random() * 9000)}`);
  const [description, setDescription] = useState(existing?.description || '');
  const [category, setCategory] = useState(existing?.category || (sectionId && categoriesForSection(sectionId)[0]?.name) || 'المنظفات');
  const [emoji, setEmoji] = useState(existing?.emoji || '🧪');
  const [image, setImage] = useState<string | null>(existing?.image || null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [batchSize, setBatchSize] = useState(existing?.baseBatchSize || '100');
  const [batchUnit, setBatchUnit] = useState(existing?.batchUnit || firstUnit);
  const [expectedPrice, setExpectedPrice] = useState(existing?.expectedPrice || '');
  const [productWeight, setProductWeight] = useState<string>(existing?.productWeight != null ? String(existing.productWeight) : '1000');
  const [orderQuantity, setOrderQuantity] = useState<string>(existing?.orderQuantity != null ? String(existing.orderQuantity) : '');
  const [orderUnit, setOrderUnit] = useState<string>(existing?.orderUnit || batchUnit || firstUnit);
  /* لو الترتيب اتغيّر في الإعدادات، الوحدة الافتراضية (اللي المستخدم مختارهاش)
     تتبع أول وحدة جديدة بدل ما تفضل ثابتة على القديمة. */
  const defaultUnitRef = useRef(firstUnit);
  useEffect(() => {
    if (existing) return;
    setBatchUnit((prev) => (!prev || prev === defaultUnitRef.current ? firstUnit : prev));
    setOrderUnit((prev) => (!prev || prev === defaultUnitRef.current ? firstUnit : prev));
    defaultUnitRef.current = firstUnit;
  }, [firstUnit, existing]);
  const [status, setStatus] = useState<Formula['status']>(existing?.status || 'approved');
  // درجة الجودة — افتراضي شعبية تجارية
  const [quality, setQuality] = useState<string>(existing?.quality || 'popular');
  const [qualities, setQualities] = useState<QualityDef[]>(() => loadQualities());
  const [pctMode, setPctMode] = useState<'auto' | 'manual'>('manual');
  const [savePctPolicy, setSavePctPolicy] = useState<'block' | 'warn'>('block');
  const [showPctPanel, setShowPctPanel] = useState(true);
  const [showPctDialog, setShowPctDialog] = useState(false);

  const [ingredients, setIngredients] = useState<FormulaIngredient[]>(() =>
    (existing?.ingredients || []).map(normalizeToTrial)
  );
  const [methodText, setMethodText] = useState<string>(
    (existing?.steps || [])
      .map((s) => {
        const title = (s.title || '').trim();
        let desc = (s.description || '').trim();
        if (title && desc.startsWith(title + ' — ')) desc = desc.slice(title.length + 3);
        return cleanMethodLine([title, desc].filter(Boolean).join(' — '));
      })
      .filter(Boolean)
      .join('\n')
  );
const [warningText, setWarningText] = useState<string>((existing?.warnings || []).join('\n'));
const [tipText, setTipText] = useState<string>((existing?.tips || []).join('\n'));

  // مزامنة وحدة الكمية الكلية مع وحدة الطلبية بعد إزالة حقل «وحدة القياس» المنفصل
  useEffect(() => {
    Promise.resolve().then(() => {
      setBatchUnit(orderUnit);
    });
  }, [orderUnit]);

  const [showPicker, setShowPicker] = useState(false);
  const [showNewMaterial, setShowNewMaterial] = useState(false);

  // أقسام القسم الرئيسي الحالي — تُدار من صفحة الأقسام المنفصلة وتُقرأ هنا لقائمة الاختيار
  const catVersion = useCategoriesVersion();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const catDefs = useMemo(() => sectionId ? categoriesForSection(sectionId) : loadCategories(), [sectionId, catVersion]);
  const categories = catDefs.map((c) => c.name);

  const trialTotalG = ingredients.reduce((s, i) => s + (i.quantity || 0), 0);
  const trialCost = ingredients.reduce((s, i) => s + ((i.quantity || 0) / 1000) * (i.price ?? 0), 0);

  // عرض ذكي للكمية الكلية: يكتشف وحدة المواد ويعطي الإجمالي بالوحدة المناسبة
  const smartTotalDisplay = useMemo(() => {
    if (ingredients.length === 0) return { value: '0', unit: batchUnit };
    const unitCounts: Record<string, number> = {};
    for (const ing of ingredients) {
      const u = ing.materialUnit || batchUnit;
      unitCounts[u] = (unitCounts[u] || 0) + 1;
    }
    // أكثر وحدة استخدامًا
    let dominantUnit = batchUnit;
    let maxCount = 0;
    for (const [u, c] of Object.entries(unitCounts)) {
      if (c > maxCount) { maxCount = c; dominantUnit = u; }
    }
    const totalInUnit = round2(trialTotalG / gramsPerUnit(dominantUnit));
    return { value: formatNumber(totalInUnit), unit: dominantUnit };
  }, [ingredients, batchUnit, trialTotalG]);
  const livePct = normalizePercentages(ingredients.map((ing) => ing.quantity || 0));
  // مجموع النسب: في الوضع التلقائي تُحسب من الأوزان (ضمنًا 100%)،
  // وفي الوضع اليدوي تُجمع القيم المدخلة حرفيًا.
  const totalPctSum = round2(
    pctMode === 'auto'
      ? livePct.reduce((s, p) => s + (p || 0), 0)
      : ingredients.reduce((s, i) => s + (i.percentage || 0), 0)
  );
  const pctValid = Math.abs(totalPctSum - 100) < 0.01;
  // منع الحفظ فقط في الوضع اليدوي + سياسة «منع» + نسبة غير مضبوطة
  const pctSaveBlocked = pctMode === 'manual' && savePctPolicy === 'block' && ingredients.length > 0 && !pctValid;

  // سعر كيلو المواد = تكلفة العينة لكل كيلو
  const costPerKg = trialTotalG > 0 ? (trialCost / trialTotalG) * 1000 : 0;
  const productKg = (parseFloat(productWeight) || 0) / 1000;
  const materialCostUnit = round2(costPerKg * productKg);
  const unitCost = round2(materialCostUnit);
  const methodStepsCount = methodText.split('\n').filter((l) => l.trim().length > 0).length;

  const catDef = getCategory(category);
  const heroCol = catDef ? { c: catDef.c, cl: catDef.cl } : FORM_DEFAULT_COLOR;
  const heroSc = heroCol.c;
  const heroLight = heroCol.cl;
  // لون قسم التركيبات — من المصدر الموحّد، مش مكتوب بإيد.
  // كل كارت في الشاشة بياخده من هنا (الكارت المختلف بيحتفظ بلون فئته).
  const secSc = MODULE_COLORS.formulas.main;
  const secLight = FF_COLORS.violet400; // درجة أفتح للتدرّجات (مش لون القسم نفسه)

  const warningLines = useMemo(() => {
    const l = warningText.split('\n');
    return l.length === 0 ? [''] : l;
  }, [warningText]);
  const tipLines = useMemo(() => {
    const l = tipText.split('\n');
    return l.length === 0 ? [''] : l;
  }, [tipText]);
  const setWarningLine = useCallback((i: number, value: string) => {
    setWarningText((prev) => {
      const l = prev.split('\n');
      l[i] = value;
      return l.join('\n');
    });
  }, []);
  const setTipLine = useCallback((i: number, value: string) => {
    setTipText((prev) => {
      const l = prev.split('\n');
      l[i] = value;
      return l.join('\n');
    });
  }, []);

  const addMaterialToCatalog = async (data: { name: string; unit: string; price: string }) => {
    if (!data.name.trim()) return;
    setSavingNewMaterial(true);
    const unit = unitsState.units.find((u) => u.symbol === data.unit);
    const postSection: string = sectionId && ['detergents', 'cosmetics', 'perfumes'].includes(sectionId) ? sectionId : 'detergents';
    try {
      const res = await fetch('/api/raw-materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section: postSection,
          name: { ar: data.name.trim() },
          unitId: unit?.id,
          currentPrice: data.price || '0',
          currentQuantity: '0',
          minStock: '0',
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        toast.error('خطأ', json?.error || 'حدث خطأ أثناء إضافة الخامة');
        return;
      }
      fetchedRaw.refresh();
      setShowNewMaterial(false);
    } catch {
      toast.error('خطأ في الاتصال', 'فشل الاتصال بالسيرفر');
    } finally {
      setSavingNewMaterial(false);
    }
  };

  const onImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const dataUrl = await processImageUpload(file, undefined, (msg) => toast.warning('صورة كبيرة', msg));
    if (dataUrl) {
      compressImage(dataUrl, (out) => setImage(out));
    }
  };

  // تأكيد إضافة الخامات المحددة من القالب المشترك بكمياتها ووحداتها دفعة واحدة
  const confirmPickerAdd = (sels: MaterialSelection[]) => {
    setIngredients((prev) => {
      const have = new Set(prev.map((i) => i.materialId));
      const fresh: FormulaIngredient[] = [];
      const skipped: string[] = [];
      for (const s of sels) {
        const mat = materials.find((m) => m.id === s.matId);
        if (!mat || have.has(mat.id)) continue;
        const unit = s.unit || mat.unit || UNIT_KG;
        const qty = parseFloat(s.qty) || 0;
        const gpu = gramsPerUnitOf(unit);
        /* وحدة غير معروفة: لا تحويل بمعامل 1 ولا تكلفة مخترعة — السطر لا يُضاف */
        if (gpu === null) {
          skipped.push(`${mat.name} (${unit || 'بدون وحدة'})`);
          continue;
        }
        const grams = round4(qty * gpu);
        fresh.push({
          id: nuid('ing'),
          materialId: mat.id,
          materialName: mat.name,
          materialUnit: unit,
          percentage: 0,
          quantity: grams,
          cost: round2((grams / 1000) * (mat.price ?? 0)),
          price: mat.price ?? 0,
          priceUnit: UNIT_KG,
        });
        have.add(mat.id);
      }
      if (skipped.length) {
        toast.warning('وحدة غير معروفة', `لم تُضف: ${skipped.join(' · ')} — الوحدة غير مسجّلة في إعدادات الوحدات.`);
      }
      return [...prev, ...fresh];
    });
    setShowPicker(false);
  };

  const setTrialWeight = useCallback((id: string, value: string) => {
    const qty = value === '' ? 0 : parseFloat(value) || 0;
    setIngredients((prev) => {
      const target = prev.find((i) => i.id === id);
      const unit = target?.materialUnit;
      const gpu = gramsPerUnitOf(unit);
      /* وحدة السطر غير معروفة: لا نكتب كمية بمعامل مخترع — العدد المدخل يبقى في الحقل */
      if (gpu === null) {
        if (qty !== 0) toast.warning('وحدة غير معروفة', `وحدة السطر «${unit || 'بدون وحدة'}» غير مسجّلة — اختر وحدة معروفة الأول.`);
        return prev;
      }
      const grams = round4(qty * gpu);
      const updated = prev.map((ing) => {
        if (ing.id !== id) return ing;
        return { ...ing, quantity: grams, cost: round2((grams / 1000) * (ing.price ?? 0)) };
      });
      const totalG = updated.reduce((s, i) => s + (i.quantity || 0), 0);
      return updated.map((ing) => {
        const p = totalG > 0 ? ((ing.quantity || 0) / totalG) * 100 : 0;
        return { ...ing, percentage: round4(p) };
      });
    });
  }, [toast]);

  const setTrialPrice = useCallback((id: string, value: string) => {
    const price = value === '' ? 0 : parseFloat(value) || 0;
    setIngredients((prev) =>
      prev.map((ing) => {
        if (ing.id !== id) return ing;
        return { ...ing, price, priceUnit: UNIT_KG, cost: round2(((ing.quantity || 0) / 1000) * price) };
      })
    );
  }, []);

  const setTrialPct = useCallback((id: string, value: string) => {
    const p = value === '' ? 0 : parseFloat(value) || 0;
    const sizeNum = parseFloat(batchSize) || 0;
    const batchGpu = gramsPerUnitOf(batchUnit);
    /* وحدة الطلبية غير معروفة ⇒ لا كمية تُشتق من نسبة */
    if (sizeNum > 0 && batchGpu === null) {
      toast.warning('وحدة غير معروفة', `وحدة الطلبية «${batchUnit || 'بدون وحدة'}» غير مسجّلة — النسبة لا تتحول لكمية.`);
      return;
    }
    const batchGrams = sizeNum > 0 ? sizeNum * (batchGpu as number) : trialTotalG;
    setIngredients((prev) =>
      prev.map((ing) => {
        if (ing.id !== id) return ing;
        const grams = round4((p / 100) * batchGrams);
        return { ...ing, quantity: grams, percentage: round4(p), cost: round2((grams / 1000) * (ing.price ?? 0)) };
      })
    );
  }, [batchSize, batchUnit, trialTotalG, toast]);

  const setTrialUnit = useCallback((id: string, unit: string) => {
    setIngredients((prev) => {
      const updated = prev.map((ing) => {
        if (ing.id !== id || !unit) return ing;
        const newFactor = gramsPerUnitOf(unit);
        const oldFactor = gramsPerUnitOf(ing.materialUnit);
        /* وحدة جديدة غير معروفة: لا تغيير على السطر */
        if (newFactor === null) {
          toast.warning('وحدة غير معروفة', `الوحدة «${unit}» غير مسجّلة — السطر زي ما هو.`);
          return ing;
        }
        /* الوحدة القديمة غير معروفة: نغيّر الوحدة فقط ولا نخترع تحويلًا — الكمية تبقى كما هي */
        if (oldFactor === null) {
          return { ...ing, materialUnit: unit };
        }
        const grams = round4(((ing.quantity || 0) / oldFactor) * newFactor);
        const line = resolveMaterialLine({ quantity: grams / newFactor, price: ing.price ?? 0, factor: newFactor });
        return { ...ing, materialUnit: unit, quantity: grams, cost: line.valid ? round2(line.cost ?? 0) : ing.cost };
      });
      const totalG = updated.reduce((s, i) => s + (i.quantity || 0), 0);
      return updated.map((ing) => {
        const p = totalG > 0 ? ((ing.quantity || 0) / totalG) * 100 : 0;
        return { ...ing, percentage: round4(p) };
      });
    });
  }, [toast]);

  const copyIngredient = useCallback((id: string) => {
    const src = ingredients.find((i) => i.id === id);
    if (!src) return;
    setIngredients((prev) => [...prev, { ...src, id: nuid('ing') }]);
  }, [ingredients]);

  const removeIngredient = useCallback((id: string) => setIngredients((prev) => prev.filter((i) => i.id !== id)), []);

  const pickMaterial = useCallback((ingId: string, matIdValue: string) => {
    const m = materials.find((x) => x.id === matIdValue);
    if (!m) return;
    setIngredients((prev) =>
      prev.map((ing) =>
        ing.id !== ingId
          ? ing
          : {
              ...ing,
              materialId: m.id,
              materialName: m.name,
              materialUnit: m.unit || firstUnit,
              price: m.price,
              priceUnit: UNIT_KG,
              cost: round2(((ing.quantity || 0) / 1000) * m.price),
            }
      )
    );
  }, [materials, firstUnit]);

  const performSave = () => {
    const missing: string[] = [];
    if (!name.trim()) missing.push('اسم التركيبة');
    if (!description.trim()) missing.push('الوصف');
    if (!category.trim()) missing.push('القسم');
    if (!code.trim()) missing.push('الكود');
    if (!status) missing.push('الحالة');
    if (!quality) missing.push('درجة الجودة');
    if (missing.length) {
      toast.warning('بيانات ناقصة', `أكمل: ${missing.join('، ')}`);
      return;
    }
    const batchGpu = gramsPerUnitOf(batchUnit);
    /* لا حفظ بمعامل مخترع: وحدة الطلبية أو أي سطر غير معروفة ⇒ نوقف ونسمّي السبب */
    const badUnits = ingredients
      .filter((ing) => gramsPerUnitOf(ing.materialUnit || batchUnit) === null)
      .map((ing) => `${ing.materialName} (${ing.materialUnit || batchUnit || 'بدون وحدة'})`);
    if (batchGpu === null || badUnits.length) {
      toast.error(
        'وحدة غير معروفة',
        `${badUnits.length ? `سطور: ${badUnits.join(' · ')}` : `وحدة الطلبية «${batchUnit}»`} — صحّح الوحدة قبل الحفظ.`,
      );
      return;
    }
    const totalBatch = round2(trialTotalG / batchGpu);
    const ingredientsToSave: FormulaIngredient[] = ingredients.map((ing, idx) => {
      const unit = ing.materialUnit || batchUnit || UNIT_G;
      const gpu = gramsPerUnitOf(unit) ?? batchGpu;
      const quantity = round2((ing.quantity || 0) / gpu);
      const line = resolveMaterialLine({ quantity, price: ing.price ?? 0, factor: unitFactorOf(unit) });
      return {
        ...ing,
        quantity,
        materialUnit: unit,
        priceUnit: UNIT_KG,
        percentage: pctMode === 'auto' ? livePct[idx] : (ing.percentage || 0),
        cost: line.valid ? round2(line.cost ?? 0) : round2(((ing.quantity || 0) / 1000) * (ing.price ?? 0)),
      };
    });
    const payload = {
      code: code.trim(),
      name: name.trim(),
      category,
      categoryColor: '',
      emoji,
      image: image || undefined,
      description: description.trim(),
      baseBatchSize: String(totalBatch),
      batchUnit,
      status,
      quality,
      qualityColor: qualities.find((q) => q.id === quality)?.c || FF_COLORS.violet600,
      ingredientsCount: ingredients.length,
      estimatedCost: unitCost ? String(Math.round(unitCost)) : '0',
      expectedPrice: expectedPrice.trim(),
      productWeight: productWeight.trim(),
      orderQuantity: orderQuantity.trim(),
      orderUnit,
      products: existing?.products || [],
      ingredients: ingredientsToSave,
      steps: methodText.trim() ? methodText.split('\n').map((line, i) => {
        const t = cleanMethodLine(line);
        if (!t) return null;
        const sep = t.indexOf('—');
        const hasSep = sep > 0;
        return {
          id: nuid('step'),
          stepNumber: i + 1,
          title: hasSep ? t.slice(0, sep).trim() : `الخطوة ${i + 1}`,
          description: hasSep ? t.slice(sep + 1).trim() : t,
        };
      }).filter((s): s is NonNullable<typeof s> => s !== null) : [],
      warnings: warningText.trim() ? [warningText.trim()] : [],
      tips: tipText.trim() ? [tipText.trim()] : [],
      section: sectionId,
    };

    let saved: Formula;
    if (existing) {
      try {archiveLocalFormulaRevision(existing);} catch {toast.error('لم يتم الحفظ','تعذر أرشفة النسخة السابقة؛ راجع مساحة تخزين المتصفح');return;}
      saved = updateFormula(existing.id, {...payload,currentVersion:existing.currentVersion+1})!;
    } else {
      saved = createFormula(payload);
    }
    router.push(`${base}/formulas/${saved.id}`);
    toast.warning('حفظ محلي فقط', `التركيبة «${saved.name}» محفوظة في هذا المتصفح فقط وليست في قاعدة البيانات.`);
  };

  const handleSave = () => {
    if (existing && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(existing.id)) { toast.warning('تعديل قاعدة البيانات غير متاح هنا', 'لم تُحفظ التعديلات؛ استخدم المعمل لإنشاء مسودة جديدة حتى يكتمل ربط التعديل.'); return; }
    const missing: string[] = [];
    if (!name.trim()) missing.push('اسم التركيبة');
    if (!description.trim()) missing.push('الوصف');
    if (!category.trim()) missing.push('القسم');
    if (!code.trim()) missing.push('الكود');
    if (!status) missing.push('الحالة');
    if (!quality) missing.push('درجة الجودة');
    if (missing.length) {
      toast.warning('بيانات ناقصة', `أكمل: ${missing.join('، ')}`);
      return;
    }
    if (pctMode === 'manual' && ingredients.length > 0 && !pctValid) {
      setShowPctDialog(true);
      return;
    }
    performSave();
  };

  if (!hydrated) {
    return (
      <div data-section="formulas" style={moduleCssVars('formulas')}>
        <div className="flex flex-col items-center justify-center gap-4 py-24">
          <div className="w-10 h-10 dsr-pill border-4 border-[color:var(--c-violet-200)] border-t-violet-600 animate-spin" />
          <p className="text-sm font-bold text-[color:var(--c-violet-400)]">جاري تحميل التركيبة...</p>
        </div>
      </div>
    );
  }

  // عدّاد إكمال البيانات الأساسية (اسم التركيبة + التصنيف + حجم الطلبية) — زي المواد الخام
  const basicTotal = 3;
  const basicDone = [name.trim() !== '', category.trim() !== '', String(orderQuantity ?? '').trim() !== ''].filter(Boolean).length;

  return (
    <div data-section="formulas" className="form-tinted" style={moduleCssVars('formulas')}>
      {/* الهيدر الموحّد: FormPageTemplate (رجوع للتركيبة في أفعال الهيدر) */}
      <FormPageTemplate
        icon={<FlaskConical />}
        title={existing ? 'تعديل التركيبة' : 'إضافة تركيبة جديدة'}
        subtitle="المكونات، طريقة العمل، التحذيرات والنصائح"
        color={MODULE_COLORS['formulas'].main}
        colorLight={MODULE_COLORS['formulas'].light}
        actions={
          <ButtonLink variant="back" href={editId ? `${base}/formulas/${editId}` : `${base}/formulas`} >
            <ArrowRight size={16} /> رجوع للتركيبة
          </ButtonLink>
        }
      />

      {/* الهيدر الزخرفي بنفس شكل شاشة العرض */}
      <div
        className="bravo-hero-card group relative dsr-control overflow-hidden mb-6 flex items-center ff-auto-6"
        
       style={{ ['--ff-dyn-2' as string]: `linear-gradient(135deg, ${heroSc}, ${heroLight})` }}>
        <div   className="ff-auto-7" />
        <div   className="ff-auto-8" />
        <div className="relative z-10 w-full flex flex-wrap items-center gap-5 text-[color:var(--sys-surface)]">
          <div className="relative flex-shrink-0 transition-transform duration-[var(--ds-t-0p5)] group-hover:scale-110">
            {image ? (
              <Img src={image} alt={name} className="w-44 h-44 sm:w-52 sm:h-52 object-contain animate-float" />
            ) : (
              emoji ? (
                <div className="w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center text-7xl animate-float">{emoji}</div>
              ) : (
                <div className="w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center animate-float"><FlaskConical size={120} strokeWidth={1.4} /></div>
              )
            )}
          </div>
          <div className="flex-1 min-w-[var(--p-px-200)]">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="bravo-badge inline-block cursor-default text-[color:var(--sys-surface)] py-1.5 hover:scale-110 hover:brightness-110 ff-auto-9" >{code || 'FRM-0000'}</span>
              <span className="bravo-badge inline-block cursor-default text-[color:var(--sys-surface)] py-1.5 hover:scale-110 hover:brightness-110 ff-auto-10"  style={{ ['--ff-dyn-3' as string]: `linear-gradient(135deg, ${heroLight}, ${heroSc})`, ['--bu-c' as string]: heroSc }}>القسم: {category}</span>
              <StatusBadge status={status} />
            </div>
            <h2 className="inline-block text-2xl md:text-4xl font-extrabold drop-shadow transition-all duration-[var(--ds-t-0p3)] origin-right hover:-translate-y-1 hover:scale-[1.04] ff-title-hover-shadow">{name || 'اسم التركيبة'}</h2>
            {description && <p className="block text-[color:color-mix(in_srgb,var(--sys-surface)_95%,transparent)] text-base md:text-lg font-semibold mt-2 leading-relaxed drop-shadow transition-all duration-[var(--ds-t-0p3)] hover:-translate-y-0.5 hover:text-[color:var(--sys-surface)]">{description}</p>}
          </div>
        </div>
      </div>

      <div className="formula-form-container space-y-8">
        <div className="space-y-6">
          {/* معلومات أساسية */}
          <FormCard
            title="المعلومات الأساسية"
            subtitle="اسم التركيبة والتصنيف وحجم الطلبية"
            icon={FlaskConical}
            actions={
              <FormProgress done={basicDone} total={basicTotal} check />
            }
          >
              <div className="form-grid-2">
                <Field
          label={<>
            <FieldIcon><Type size={15} /></FieldIcon>اسم التركيبة *
          </>}
          htmlFor="fld-formulaformview-1"
        >
          <TextField bare id="fld-formulaformview-1" value={name} onChange={setName} placeholder="مثال: شامبو يومي" />
        </Field>
                <Field
          label={<>
            <FieldIcon><Hash size={15} /></FieldIcon>الكود
          </>}
          htmlFor="fld-formulaformview-2"
        >
          <TextField bare id="fld-formulaformview-2" className="font-bold text-lg tracking-wide text-right" lang="en" dir="ltr" value={code} onChange={setCode} />
        </Field>
                <div className="sm:col-span-2 form-group-divider" />
                <Field
          label={<>
            <FieldIcon><Tags size={15} /></FieldIcon>اختر التصنيف
          </>}
        >
          <div className="flex items-stretch gap-2">
                              <div className="flex-1 min-w-0">
                                <Select
                                  placeholder="اختر التصنيف"
                                  popupClassName="tinted-popup"
                                  options={categories.map((c) => ({ value: c, label: c }))}
                                  value={category}
                                  onChange={setCategory}
                                />
                              </div>
                              <Link
                                href={`${base}/formulas/categories`}
                                title="إدارة التصنيفات"
                                className="sq-add-btn shrink-0 ff-auto-12"
                      
                              >
                                <Plus size={18} />
                              </Link>
                            </div>
        </Field>
                <Field
          label={<>
            <FieldIcon><Scale size={15} /></FieldIcon>حجم الطلبية (الكمية الكلية المطلوبة)
          </>}
          htmlFor="fld-formulaformview-3"
        >
          <div className="flex items-stretch gap-2">
                              <TextField bare id="fld-formulaformview-3"
                                className="font-bold text-lg tracking-wide text-right"
                                lang="en"
                                dir="ltr"
                                inputMode="decimal"
                                value={orderQuantity}
                                placeholder="مثال: 1000"
                                onChange={(v) => setOrderQuantity(v)}
                              />
                              <Select
                                className="shrink-0"
                                placeholder="الوحدة"
                                popupClassName="tinted-popup"
                                options={unitsState.options}
                                value={orderUnit}
                                onChange={(u) => { setOrderUnit(u); }}
                                minPopupWidth={180}
                              />
                            </div>
        </Field>
                <div className="sm:col-span-2 form-group-divider" />
                <Field
          label={<>
            <FieldIcon><FileText size={15} /></FieldIcon>الوصف
          </>}
          className="sm:col-span-2"
          htmlFor="fld-formulaformview-4"
        >
          <Textarea bare id="fld-formulaformview-4" rows={2} value={description} onChange={(v) => setDescription(v)} />
        </Field>
                <Field
          label={<>
            <FieldIcon><Check size={15} /></FieldIcon>الحالة
          </>}
          className="sm:col-span-2"
        >
          <div className="flex flex-wrap gap-3">
                              {(Object.keys(STATUS_META) as Formula['status'][]).map((s) => {
                                const m = STATUS_META[s];
                                const active = status === s;
                                return (
                                  <Button bare key={s} type="button" onClick={() => setStatus(s)}
                                    aria-pressed={active}
                                    style={{
                                      ['--st' as string]: m.c,
                                      ['--pill-bg' as string]: m.c,
                                      ['--pill-border' as string]: m.c,
                                    } as React.CSSProperties}
                                    className={`rm-status-pill status-btn status-choice${active ? ' status-on' : ''}`}>
                                    {m.label}
                                    {active ? <Check size={14} strokeWidth={3.5} className="shrink-0" /> : null}
                                  </Button>
                                );
                              })}
                            </div>
        </Field>
                <div className="sm:col-span-2 form-group-divider" />
                <BlockRenderer
                  id="quality-family"
                  variant="cards"
                  tone="accent"
                  value={quality}
                  onChange={setQuality}
                  qualities={qualities}
                  className="input-group sm:col-span-2"
                  labelLayout="inline"
                  labelIcon={<FieldIcon><Award size={15} /></FieldIcon>}
                  label="درجة الجودة"
                  gridClassName="grid grid-cols-3 gap-3"
                  manageButtonClassName="sq-add-btn shrink-0"
                  manageButtonStyle={{ width: 'var(--px-26)', height: 'var(--px-26)', borderRadius: 'var(--px-8)', background: 'linear-gradient(135deg, var(--ff-violet-600), var(--ff-violet-700))', border: 'none', color: 'var(--ff-white)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0, boxShadow: '0 var(--px-2) var(--px-8) var(--ff-violet-600-30)', textDecoration: 'none', marginInlineStart: 'var(--rem-0-4)', verticalAlign: 'middle' }}
                  deleteFallbackId="popular"
                  onCreateQuality={(draft) => {
                    const updated = upsertQuality({ id: '', name: draft.name, c: draft.color, cl: draft.color, image: draft.image });
                    setQualities(updated);
                    return updated.find((q) => q.name === draft.name)?.id;
                  }}
                  onUpdateQuality={(id, draft) => {
                    setQualities(upsertQuality({ id, name: draft.name, c: draft.color, cl: draft.color, image: draft.image }));
                  }}
                  onDeleteQuality={(id) => {
                    setQualities(deleteQuality(id));
                  }}
                />
                <div className="sm:col-span-2 form-group-divider" />
                <Field
          label={<>
            <FieldIcon><ImageIcon size={15} /></FieldIcon>صورة من الجهاز
          </>}
          className="sm:col-span-2"
        >
          <div className="flex items-center gap-4 bravo-upload-media-row">
                              {image ? (
                                <Img src={image} alt="معاينة" className="w-40 h-40 dsr-control object-cover border-2 border-[var(--border)] shadow-sm" />
                              ) : (
                                <div className="w-40 h-40 dsr-control bg-[color:var(--c-slate-50)] border-2 border-dashed border-[color:var(--c-slate-300)] flex items-center justify-center text-[color:var(--c-slate-300)]">
                                  <ImageIcon size={40} />
                                </div>
                              )}
                              <div className="flex flex-col items-stretch gap-1 w-40 bravo-upload-media-actions">
                                <Button bare type="button" className="btn btn-violet-solid btn-sm w-full justify-center" onClick={() => fileRef.current?.click()}>
                                  <Upload size={15} /> {image ? 'تغيير الصورة' : 'رفع صورة'}
                                </Button>
                                {image && (
                                  <Button bare type="button" className="btn btn-red-solid btn-sm w-full justify-center" onClick={() => setImage(null)}>
                                    <X size={15} /> إزالة
                                  </Button>
                                )}
                              </div>
                              <FileInput inputRef={fileRef} accept="image/*" ariaLabel="اختيار صورة التركيبة" onChange={onImagePick} />
                            </div>
        </Field>
              </div>
          </FormCard>

          {/* المكونات والخامات — نفس كارت الفورم الموحّد */}
          <FormCard
            title="المكونات والكميات"
            subtitle="تفصيل الخامات والنسب والكميات وتكلفتها"
            icon={FlaskConical}
            actions={
              <>
                <span className="form-card-count"><CountText value={ingredients.length} /> مكون</span>
                <Button
                  bare
                  type="button"
                  className="form-card-action"
                  onClick={() => setShowNewMaterial(true)}
                >
                  <Plus size={16} /> خامة جديدة
                </Button>
                <Button
                  bare
                  type="button"
                  className="form-card-action"
                  onClick={() => setShowPicker(true)}
                >
                  <Plus size={16} /> إضافة خامة
                </Button>
              </>
            }
          >
                  {ingredients.length === 0 ? (
                <EmptyState
                  className="py-12"
                  icon={<FlaskConical />}
                  title="لا توجد خامات بعد"
                  description="ابدأ بإضافة الخامات من زر «إضافة خامة» فوق"
                  descriptionVariant="spaced"
                />
              ) : (
                <>
                  <div className="mb-4 dsr-control border overflow-hidden transition-all duration-[var(--ds-t-0p3)] ff-auto-13" >
                    <Button
                      bare
                      type="button"
                      onClick={() => setShowPctPanel((v) => !v)}
                      className="w-full flex items-center justify-between gap-2 px-4 py-2.5 text-[color:var(--sys-surface)] transition-all duration-[var(--ds-t-0p3)] hover:brightness-110"
                    >
                      <span className="flex items-center gap-2 text-base font-black ff-auto-14" >
                        <span className="grid place-items-center w-8 h-8 dsr-control shrink-0 transition-all duration-[var(--ds-t-0p3)] hover:scale-110 hover:rotate-6 ff-auto-15" >
                          <Percent size={16} strokeWidth={2.5} className="text-[color:var(--sys-surface)] drop-shadow ff-auto-16"   />
                        </span>
                        إعدادات حساب النسب والحفظ
                      </span>
                      <ChevronDown size={20} strokeWidth={2.5} className={`shrink-0 transition-transform duration-[var(--ds-t-0p3)] ${showPctPanel ? '' : '-rotate-90'}`} />
                    </Button>
                    {showPctPanel && (
                    <>
                    <div className="flex flex-col sm:flex-row gap-0">
                      {/* حساب النسب */}
                      <div className="flex-1 px-4 py-3 sm:px-5 sm:py-3.5">
                        <div className="flex items-center gap-2 mb-2.5">
                          <span className="grid place-items-center w-8 h-8 dsr-control shrink-0 transition-all duration-[var(--ds-t-0p3)] hover:scale-110 hover:rotate-6 ff-auto-17" >
                            <Percent size={16} strokeWidth={2.5} className="text-[color:var(--sys-surface)] drop-shadow ff-auto-16"   />
                          </span>
                          <span className="text-base font-black text-[color:var(--sys-surface)] ff-auto-14" >حساب النسب</span>
                          <span className="text-sm font-extrabold text-[color:color-mix(in_srgb,var(--sys-surface)_80%,transparent)]">كيف تحسب نسب المواد؟</span>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            bare
                            type="button"
                            onClick={() => setPctMode('auto')}
                            className={`flex-1 flex flex-col items-center justify-center gap-0.5 dsr-control px-2 py-1.5 text-sm font-black transition-all duration-[var(--ds-t-0p3)] hover:-translate-y-0.5 ${
                              pctMode === 'auto'
                                ? 'text-[color:var(--sys-surface)] shadow-md'
                                : 'bg-[color:var(--sys-surface)] text-[color:var(--c-violet-700)] border border-[color:var(--c-violet-200)] hover:border-[color:var(--c-violet-400)] hover:shadow-sm'
                            }`}
                            style={pctMode === 'auto' ? { background: 'linear-gradient(135deg,var(--ff-violet-600),var(--ff-violet-700))', boxShadow: '0 var(--p-px-4) var(--p-px-12) -3px var(--ff-violet-600-55)', border: 'var(--p-px-1-5) solid var(--ff-white-70)' } : {}}
                          >
                            <span className="flex items-center gap-1.5 text-sm"><Scale size={16} strokeWidth={2.5} /> تلقائي من الوزن</span>
                            {pctMode !== 'auto' && <span className="text-xs font-extrabold text-[color:var(--c-violet-500)]">تُحسب من الأوزان تلقائيًا</span>}
                          </Button>
                          <Button
                            bare
                            type="button"
                            onClick={() => setPctMode('manual')}
                            className={`flex-1 flex flex-col items-center justify-center gap-0.5 dsr-control px-2 py-1.5 text-sm font-black transition-all duration-[var(--ds-t-0p3)] hover:-translate-y-0.5 ${
                              pctMode === 'manual'
                                ? 'text-[color:var(--sys-surface)] shadow-md'
                                : 'bg-[color:var(--sys-surface)] text-[color:var(--c-violet-700)] border border-[color:var(--c-violet-200)] hover:border-[color:var(--c-violet-400)] hover:shadow-sm'
                            }`}
                            style={pctMode === 'manual' ? { background: 'linear-gradient(135deg,var(--ff-violet-600),var(--ff-violet-700))', boxShadow: '0 var(--p-px-4) var(--p-px-12) -3px var(--ff-violet-600-55)', border: 'var(--p-px-1-5) solid var(--ff-white-70)' } : {}}
                          >
                            <span className="flex items-center gap-1.5 text-sm"><Wrench size={16} strokeWidth={2.5} /> يدوي</span>
                            {pctMode !== 'manual' && <span className="text-xs font-extrabold text-[color:var(--c-violet-500)]">تكتب نسب كل مادة بنفسك</span>}
                          </Button>
                        </div>
                      </div>
                      {/* فاصل */}
                      <div className="hidden sm:block w-px my-2 ff-auto-18"   />
                      <div className="block sm:hidden h-px mx-4 ff-auto-19"   />
                      {/* سياسة الحفظ */}
                      <div className="flex-1 px-4 py-3 sm:px-5 sm:py-3.5">
                        <div className="flex items-center gap-2 mb-2.5">
                          <span className="grid place-items-center w-8 h-8 dsr-control shrink-0 transition-all duration-[var(--ds-t-0p3)] hover:scale-110 hover:rotate-6 ff-auto-20" >
                            <AlertTriangle size={16} strokeWidth={2.5} className="text-[color:var(--sys-surface)] drop-shadow ff-auto-16"   />
                          </span>
                          <span className="text-base font-black text-[color:var(--sys-surface)] ff-auto-14" >عند نسب غير مضبوطة</span>
                          <span className="text-sm font-extrabold text-[color:color-mix(in_srgb,var(--sys-surface)_80%,transparent)]">ماذا تفعل عند الحفظ؟</span>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            bare
                            type="button"
                            onClick={() => setSavePctPolicy('block')}
                            className={`flex-1 flex flex-col items-center justify-center gap-0.5 dsr-control px-2 py-1.5 text-sm font-black transition-all duration-[var(--ds-t-0p3)] hover:-translate-y-0.5 ${
                              savePctPolicy === 'block'
                                ? 'text-[color:var(--sys-surface)] shadow-md'
                                : 'bg-[color:var(--sys-surface)] text-[color:var(--c-red-700)] border border-[color:var(--c-red-200)] hover:border-[color:var(--c-red-400)] hover:shadow-sm'
                            }`}
                            style={savePctPolicy === 'block' ? { background: 'linear-gradient(135deg,var(--ff-red-500),var(--ff-red-600))', boxShadow: '0 var(--p-px-4) var(--p-px-12) -3px var(--ff-red-500-55)', border: 'var(--p-px-1-5) solid var(--ff-white-70)' } : {}}
                          >
                            <span className="flex items-center gap-1.5 text-sm">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="m4.9 4.9 14.2 14.2"></path></svg>
                              منع الحفظ
                            </span>
                            {savePctPolicy !== 'block' && <span className="text-xs font-extrabold text-[color:var(--c-red-500)]">يمنع الحفظ حتى تصحح</span>}
                          </Button>
                          <Button
                            bare
                            type="button"
                            onClick={() => setSavePctPolicy('warn')}
                            className={`flex-1 flex flex-col items-center justify-center gap-0.5 dsr-control px-2 py-1.5 text-sm font-black transition-all duration-[var(--ds-t-0p3)] hover:-translate-y-0.5 ${
                              savePctPolicy === 'warn'
                                ? 'text-[color:var(--sys-surface)] shadow-md'
                                : 'bg-[color:var(--sys-surface)] text-[color:var(--c-amber-700)] border border-[color:var(--c-amber-200)] hover:border-[color:var(--c-amber-400)] hover:shadow-sm'
                            }`}
                            style={savePctPolicy === 'warn' ? { background: 'linear-gradient(135deg,var(--ff-amber-500),var(--ff-amber-600))', boxShadow: '0 var(--p-px-4) var(--p-px-12) -3px var(--ff-amber-500-55)', border: 'var(--p-px-1-5) solid var(--ff-white-70)' } : {}}
                          >
                            <span className="flex items-center gap-1.5 text-sm">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"></path><path d="M12 9v4"></path><path d="M12 17h.01"></path></svg>
                              تحذير فقط
                            </span>
                            {savePctPolicy !== 'warn' && <span className="text-xs font-extrabold text-[color:var(--c-amber-500)]">ينبهك ويحفظ على أي حال</span>}
                          </Button>
                        </div>
                      </div>
                    </div>
                    {pctMode === 'auto' && (
                      <div className="px-5 pb-3">
                        <div className="flex items-center gap-2 dsr-chip bg-[color:var(--c-emerald-50)] border border-[color:var(--c-emerald-200)] px-3 py-2">
                          <span className="grid place-items-center w-6 h-6 dsr-pill bg-[color:var(--c-emerald-500)] text-[color:var(--sys-surface)] shrink-0 ff-auto-21" ><Check size={14} strokeWidth={3}   className="ff-auto-16" /></span>
                          <span className="text-sm font-extrabold text-[color:var(--c-emerald-700)]">النسب تُحسب تلقائيًا من الأوزان — لا يمكنك تعديلها يدويًا</span>
                        </div>
                      </div>
                    )}
                    </>)}
                  </div>
                  <IngTableHeader variant="edit" />
                  {ingredients.map((ing, idx) => {
                    const rowMatId = ing.materialId || (ing.materialName ? `custom-${ing.id}` : '');
                    const rowMaterialOptions = !ing.materialId || materials.some((m) => m.id === ing.materialId)
                      ? materials
                      : [...materials, { id: ing.materialId, name: ing.materialName, unit: ing.materialUnit, price: ing.price ?? 0 }];
                    const rowPct = ing.percentage || livePct[idx] || 0;
                    return (
                      <MoneyIngEditRow
                        key={ing.id}
                        idx={idx}
                        materialOptions={rowMaterialOptions.map((m) => ({ value: m.id, label: m.name }))}
                        materialValue={rowMatId}
                        unitOptions={unitsState.symbols.map((s) => ({ value: s, label: s }))}
                        unitValue={ing.materialUnit || batchUnit}
                        qtyText={gramsPerUnitOf(ing.materialUnit || batchUnit) === null
                          ? '—'
                          : String(round4((ing.quantity || 0) / (gramsPerUnitOf(ing.materialUnit || batchUnit) as number)))}
                        pctText={String(round4(rowPct))}
                        pctDisplay={`${formatNumber(rowPct, 2)}%`}
                        pctEditable={pctMode === 'manual'}
                        priceText={String(ing.price ?? 0)}
                        costText={
                          gramsPerUnitOf(ing.materialUnit) === null
                            ? <span title={`الوحدة «${ing.materialUnit || 'بدون وحدة'}» غير معروفة — التكلفة غير متاحة`}>—</span>
                            : <MoneyAmount plain value={round2((ing.quantity || 0) / 1000 * (ing.price ?? 0))} />
                        }
                        onPick={(v) => pickMaterial(ing.id, v)}
                        onUnit={(v) => setTrialUnit(ing.id, v)}
                        onWeight={(v) => setTrialWeight(ing.id, v)}
                        onPct={(v) => setTrialPct(ing.id, v)}
                        onPrice={(v) => setTrialPrice(ing.id, v)}
                        onCopy={() => copyIngredient(ing.id)}
                        onRemove={() => removeIngredient(ing.id)}
                      />
                    );
                  })}
                  <div className="mt-4">
                    <div className="mb-3">
                      <IngSummaryCard label="الإجمالي" value="ملخص الكميات والتكاليف" icon={<ClipboardList size={32} strokeWidth={2.5} className="mx-auto mb-1.5 text-[color:var(--sys-surface)] drop-shadow" />} c={FF_COLORS.amber600} cl={FF_COLORS.amber400} />
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      <IngSummaryCard label="عدد المواد في التركيبة" value={`${formatNumber(ingredients.length, 0)} مادة`} icon={<ListOrdered size={28} strokeWidth={2.5} className="mx-auto mb-1 text-[color:var(--sys-surface)] drop-shadow" />} c={FF_COLORS.violet600} cl={FF_COLORS.violet400} />
                      <IngSummaryCard label="الكمية الكلية" value={`${smartTotalDisplay.value} ${smartTotalDisplay.unit}`} icon={<FlaskConical size={28} strokeWidth={2.5} className="mx-auto mb-1 text-[color:var(--sys-surface)] drop-shadow" />} c={FF_COLORS.blue600} cl={FF_COLORS.blue400} />
                      <IngSummaryCard label="إجمالي النسب" value={`${formatNumber(totalPctSum, 2)}%`} icon={<Percent size={28} strokeWidth={2.5} className="mx-auto mb-1 text-[color:var(--sys-surface)] drop-shadow" />} c={pctValid ? FF_COLORS.emerald600 : FF_COLORS.red600} cl={pctValid ? FF_COLORS.emerald400 : FF_COLORS.red400} />
                      <IngSummaryCard label="التكلفة الإجمالية للطلبية" value={<MoneyAmount plain value={round2(trialCost)} />} icon={<DollarSign size={28} strokeWidth={2.5} className="mx-auto mb-1 text-[color:var(--sys-surface)] drop-shadow" />} c={FF_COLORS.amber600} cl={FF_COLORS.amber400} />
                    </div>
                    {!pctValid && ingredients.length > 0 && (
                      <>
                        <div className="pct-warn-card mt-3 dsr-control p-4 ff-auto-22" >
                          <div className="pct-warn-head flex items-center gap-3 dsr-control px-2 py-1">
                            <span className="flex items-center justify-center w-10 h-10 dsr-pill bg-[color:var(--sys-surface)] shrink-0 leading-none ff-auto-23" >
                              <AlertTriangle size={22} strokeWidth={2.4} className="text-[var(--ff-red-800)] ff-auto-16"   />
                            </span>
                            <p className="text-lg font-black text-[color:var(--sys-surface)] leading-snug ff-auto-14" >النسب غير مضبوطة — اجمعها حتى تكون 100%</p>
                          </div>
                          <div className="mt-3 grid sm:grid-cols-3 gap-2">
                            <WarnStat
                              label="مجموع النسب الحالي"
                              value={`${formatNumber(totalPctSum, 2)}%`}
                              c={FF_COLORS.red900} cl={FF_COLORS.red600} icon={<Percent size={15} strokeWidth={2.5} className="text-[var(--ff-red-900)]" />}
                            />
                            {totalPctSum < 100 ? (
                              <WarnStat
                                label="تحتاج زيادة"
                                value={`${formatNumber(100 - totalPctSum, 2)}%`}
                                c={FF_COLORS.red900} cl={FF_COLORS.red600} icon={<ArrowUpRight size={15} strokeWidth={2.5} className="text-[var(--ff-red-900)]" />}
                              />
                            ) : (
                              <WarnStat
                                label="زيادة فوق الـ 100"
                                value={`${formatNumber(totalPctSum - 100, 2)}%`}
                                c={FF_COLORS.red900} cl={FF_COLORS.red600} icon={<ArrowUpRight size={15} strokeWidth={2.5} className="text-[var(--ff-red-900)]" />}
                              />
                            )}
                            <WarnStat
                              label="المطلوب"
                              value="100%"
                              c={FF_COLORS.emerald700} cl={FF_COLORS.emerald400} icon={<Check size={15} strokeWidth={2.5} className="text-[var(--ff-emerald-800)]" />}
                            />
                          </div>
                          <p className="relative mt-3 text-base font-bold text-[color:color-mix(in_srgb,var(--sys-surface)_95%,transparent)] text-center ff-auto-24" >عدّل نسب إحدى الخامات حتى يصل المجموع إلى 100%</p>
                        </div>
                      </>
                    )}
                  </div>
                </>
              )}
          </FormCard>

          <MethodStepsCard value={methodText} onChange={setMethodText} />

          {/* التحذيرات والنصائح */}
          <div className="grid gap-4 md:grid-cols-2">
            <LinesNoteCard
              variant="warning"
              lines={warningLines}
              onChangeLine={setWarningLine}
              placeholder="اكتب التحذيرات هنا... (كل سطر = تحذير)"
            />
            <LinesNoteCard
              variant="tip"
              lines={tipLines}
              onChangeLine={setTipLine}
              placeholder="اكتب النصائح هنا... (كل سطر = نصيحة)"
            />
          </div>
      </div>

      {/* شريط الحفظ */}
      <FormActionBar
        className="mt-8 bg-gradient-to-br from-[color:var(--sys-brand-soft)] to-[color:var(--sys-info-soft)] border-2 border-[color:var(--c-violet-200)]"
        note={
          <>
    <p className="text-sm font-bold text-[color:var(--c-slate-500)]">راجع البيانات ثم احفظ التغييرات</p>
    {pctSaveBlocked && (
      <p className="text-sm font-extrabold text-[color:var(--c-red-600)]">تنبيه: مجموع النسب غير مضبوط (يجب أن يساوي 100%) — عند الحفظ سيُطلب منك التأكيد</p>
    )}
          </>
        }
      >
        <HeaderActionButton
              label={existing ? 'حفظ التعديلات' : 'حفظ التركيبة'}
              icon={<Save size={20} />}
              color={MODULE_COLORS['formulas'].main}
              colorLight={MODULE_COLORS['formulas'].light}
              index={0}
              type="button"
              onClick={handleSave}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color={FF_COLORS.red600}
              colorLight={FF_COLORS.red200}
              index={1}
              href={editId ? `${base}/formulas/${editId}` : `${base}/formulas`}
            />
      </FormActionBar>
      </div>


      {/* مودال تأكيد الحفظ عند نسب غير مضبوطة — بالقالب الموحّد (Modal) */}
      <Modal
        isOpen={showPctDialog}
        onClose={() => setShowPctDialog(false)}
        tone="danger"
        title="النسب غير مضبوطة"
        subtitle={<span>المجموع الحالي <strong>{formatNumber(totalPctSum, 2)}%</strong> — المطلوب <strong>100%</strong></span>}
        size="md"
      >
        <div className="px-2 py-1">
          <p className="text-base font-extrabold text-center mb-4 ff-auto-25" >اختر ما تريد فعله عند الحفظ:</p>
          <div className="flex flex-col gap-2.5">
            <Button
              bare
              type="button"
              className="w-full flex items-center gap-3 dsr-control px-5 py-4 font-black text-[color:var(--sys-surface)] transition-all duration-[var(--ds-t-0p2)] hover:-translate-y-0.5 hover:scale-[1.02] ff-auto-26"
              
              onClick={() => setShowPctDialog(false)}
            >
              <span className="grid place-items-center w-11 h-11 dsr-control shrink-0 ff-auto-27" >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><path d="m4.9 4.9 14.2 14.2"></path></svg>
              </span>
              <div className="text-right">
                <p className="font-black text-lg">منع الحفظ</p>
                <p className="text-sm font-bold text-[color:color-mix(in_srgb,var(--sys-surface)_90%,transparent)]">العودة لتعديل النسب</p>
              </div>
            </Button>
            <Button
              bare
              type="button"
              className="w-full flex items-center gap-3 dsr-control px-5 py-4 font-black text-[color:var(--sys-surface)] transition-all duration-[var(--ds-t-0p2)] hover:-translate-y-0.5 hover:scale-[1.02] ff-auto-28"
              
              onClick={() => { setShowPctDialog(false); performSave(); }}
            >
              <span className="grid place-items-center w-11 h-11 dsr-control shrink-0 ff-auto-27" >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"></path><path d="M12 9v4"></path><path d="M12 17h.01"></path></svg>
              </span>
              <div className="text-right">
                <p className="font-black text-lg">تحذير فقط</p>
                <p className="text-sm font-bold text-[color:color-mix(in_srgb,var(--sys-surface)_90%,transparent)]">احفظ بالرغم من ذلك</p>
              </div>
            </Button>
          </div>
          <Button
            bare
            type="button"
            className="w-full flex items-center justify-center gap-2 text-base font-extrabold text-[color:var(--sys-surface)] transition-all duration-[var(--ds-t-0p2)] mt-4 py-3 dsr-control hover:-translate-y-0.5 hover:scale-[1.02] ff-auto-29"
            
            onClick={() => setShowPctDialog(false)}
          >
            <ArrowRight size={18} strokeWidth={2.5} />
            رجوع للتركيبة
          </Button>
        </div>
      </Modal>

      {/* مودال اختيار مادة — قالب مشترك بنفس شكل المعمل */}
      {showPicker && (
        <MaterialPickerModal
          title="إضافة مكون"
          subtitle='اختر خامة من القائمة لإضافتها للتركيبة'
          materials={materials.map((m) => ({ id: m.id, name: m.name, unit: m.unit, price: m.price }))}
          addedIds={ingredients.map((i) => i.materialId)}
          unitOptions={unitsState.symbols.map((s) => ({ value: s, label: s }))}
          onConfirm={confirmPickerAdd}
          onClose={() => setShowPicker(false)}
        />
      )}

      {/* مودال خامة جديدة — قالب مشترك بنفس شكل المعمل */}
      {showNewMaterial && (
        <MaterialCreatorModal
          unitOptions={unitsState.symbols.map((s) => ({ value: s, label: s }))}
          saving={savingNewMaterial}
          onClose={() => setShowNewMaterial(false)}
          onSave={(data) => addMaterialToCatalog(data)}
        />
      )}

    </div>
  );
}






