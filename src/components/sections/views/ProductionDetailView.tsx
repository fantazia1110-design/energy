'use client';

import ProductionCostControls,{ProductionQuantityUnit} from '@/components/production/ProductionCostControls';
import { Checkbox } from '@/design/primitives/field/ChoiceFields';
import {emptyOperatingCosts,OPERATING_COST_FIELDS,type OperatingCosts} from '@/lib/production-costs';
import {MoneyAmount} from '@/design/primitives/Text';
import { ButtonLink } from '@/design/primitives/Button';
import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Beaker,
  CheckCircle2,
  Factory,
  Play,
  Pause,
  Save,
  Coins,
  Scale,
  ShieldCheck,
  MoveLeft,
  ClipboardCheck,
  Sparkles,
  LoaderCircle,
  Package,
  Pencil,
  Printer,
  Trash2,
} from 'lucide-react';
import { UnitBadge } from '@/design/primitives/UnitBadge';
import Modal from '@/design/primitives/overlay/Modal';
import PageHeader from '@/components/shell/PageHeader';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import { FormCard, StatCard } from '@/design/primitives/Card';
import { Field as Field } from '@/design/primitives/field/Field';
import Select from '@/design/primitives/field/Select';
import { TextField, Textarea } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { THead, TBody, TR, TH, TD } from '@/design/primitives/Table';
import NumberField from '@/design/primitives/field/NumberField';
import { useToast } from '@/design/primitives/feedback/Toast';
import { useConfirm } from '@/design/primitives/Overlay';
import {
  ProdEmpty,
  ProdItem,
  ProdTable,
} from '@/components/production/production-ui';
import { formatDateTime, toApiNumber } from '@/lib/display-format';
import { formatNumber } from '@/lib/utils';
import { getLocalizedName } from '@/lib/localization';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { CardShell } from '@/design/primitives/Card';

interface BatchData extends Partial<OperatingCosts> {
  id: string;
  batchNumber: string;
  section: SectionId;
  productId: string;
  plannedQuantity: string;
  actualQuantity?: string | null;
  wastage?: string | null;
  wastageReason?: string | null;
  status: string;
  plannedStartDate?: string | null;
  plannedEndDate?: string | null;
  actualStartDate?: string | null;
  actualEndDate?: string | null;
  totalCost?: string | null;
  costPerUnit?: string | null;
  notes?: string | null;
  qualityNotes?: string | null;
  wipStage?: string | null;
  bulkQuantity?: string | null;
  qualityResult?: string | null;
  coaNumber?: string | null;
  qualityCheckedBy?: string | null;
  qualityCheckedAt?: string | null;
  consumptionVarianceCost?: string | null;
  formulaSnapshot?: {
    requestedProduction?: {quantity:string;unitId:string;symbol:string};
    formulaName?: string;
    baseBatchSize?: string;
    batchQuantity?: string;
    scale?: string;
    unit?: string;
    packagingDeclaration?: { confirmed:boolean; note:string; at:string; pendingInventoryReceipt?:boolean };
    requirements?: Array<{
      kind: string;
      id: string;
      name: string;
      requiredQty: string;
      unitPrice: string;
      cost: string;
      optional?: boolean;
    }>;
    /** عبوات مستبعدة/محجوزة محفوظة مع اللقطة */
    excludedPackagingIds?: string[];
    reservedPackagingIds?: string[];
  } | null;
  productName?: { ar: string; en?: string } | null;
  productCode?: string | null;
  productStock?: string | null;
}

interface AvailabilityLine {
  kind: 'raw_material' | 'packaging';
  percentage?: string;
  id: string;
  name: string;
  code?: string | null;
  image?: string | null;
  requiredQty: string;
  available: string;
  surplusQty: string;
  unitPrice: string;
  cost: string;
  sufficient: boolean;
  optional: boolean;
  unit?: string;
  capacity?: string;
  capacityUnit?: string;
  material?: string | null;
  dimensions?: string | null;
  warehouseStocks?: Array<{ warehouseId: string; warehouseName: string; quantity: string }>;
}

interface AvailabilityData {
  status: 'ready' | 'shortage';
  productName: string;
  productImage?: string | null;
  formulaName: string;
  requestedProduction?: {quantity:string;unitId:string;symbol:string};
  plannedQuantity: string;
  rawMaterialsCost: string;
  packagingCost: string;
  batchQuantity: string;
  scale: string;
  unit: string;
  totalCost: string;
  requirements: AvailabilityLine[];
  shortages: AvailabilityLine[];
  surpluses?: AvailabilityLine[];
  excludedPackagingIds: string[];
  /** العبوات المستبعدة — تظهر بخيار الإرجاع */
  excludedPackaging?: AvailabilityLine[];
  /** العبوات المحجوزة لهذه الدفعة فقط */
  reservedPackagingIds?: string[];
  /** تفاصيل العبوات المحجوزة */
  reservedPackaging?: AvailabilityLine[];
  canStart: boolean;
}

export default function ProductionDetailView({
  sectionId,
  id,
}: {
  sectionId?: SectionId;
  id: string;
}) {
  const toast = useToast();
  const { confirm, confirmDialog } = useConfirm();
  const [batch, setBatch] = useState<BatchData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [actualQuantity, setActualQuantity] = useState('0');
  const [wastage, setWastage] = useState('0');
  const [wastageReason, setWastageReason] = useState('');
  const [qualityNotes, setQualityNotes] = useState('');
  const [qualityResult, setQualityResult] = useState('');
  const [coaNumber, setCoaNumber] = useState('');
  const [qualityCheckedBy, setQualityCheckedBy] = useState('');
  const [bulkQuantity, setBulkQuantity] = useState('');
  const [actualConsumption, setActualConsumption] = useState<Record<string, string>>({});
  const [quantityUnitId,setQuantityUnitId]=useState('');
  const [operatingCosts,setOperatingCosts]=useState(emptyOperatingCosts);
  const [savedPlan,setSavedPlan]=useState<AvailabilityData|null>(null);
  const [completionPlan,setCompletionPlan]=useState<AvailabilityData|null>(null);
  const [responseKey,setResponseKey]=useState('');
  const [planQuantity, setPlanQuantity] = useState('');
  const [planRevision, setPlanRevision] = useState(0);
  const [planBusy, setPlanBusy] = useState(false);
  const [planError, setPlanError] = useState('');
  const [packagingSaving, setPackagingSaving] = useState(false);
  const [stage, setStage] = useState(0);
  const [step, setStep] = useState<'raw_material' | 'packaging'>('raw_material');
  const [shortageOpen, setShortageOpen] = useState(false);

  const load = async () => {
    try {
      const res = await fetch(`/api/production-batches/${id}`, { cache: 'no-store' });
      const json = await res.json();
      if (json?.success && json.data) {
        const b: BatchData = json.data;
        setBatch(b);
        setSavedPlan(null);
        void fetch(`/api/production-batches/${id}/availability`,{cache:'no-store'}).then(response=>response.json()).then(result=>{if(result.success)setSavedPlan(result.data);}).catch(()=>{});
        const requested=b.formulaSnapshot?.requestedProduction;
        setPlanQuantity(requested?.quantity ?? (b.plannedQuantity == null ? '' : String(b.plannedQuantity)));
        setQuantityUnitId(requested?.unitId ?? '');
        setOperatingCosts(Object.fromEntries(OPERATING_COST_FIELDS.map(([key])=>[key,String(b[key] ?? '0')])) as OperatingCosts);
        setActualQuantity(b.actualQuantity == null ? '' : String(b.actualQuantity));
        setWastage(String(b.wastage ?? '0'));
        setWastageReason(String(b.wastageReason || ''));
        setQualityNotes(String(b.qualityNotes || ''));
        setQualityResult(String(b.qualityResult || ''));
        setCoaNumber(String(b.coaNumber || ''));
        setQualityCheckedBy(String(b.qualityCheckedBy || ''));
        setBulkQuantity(b.bulkQuantity == null ? '' : String(b.bulkQuantity));
        setActualConsumption({});
      } else {
        setBatch(null);
        toast.error('تعذر التحميل', json?.error || 'دفعة التصنيع غير موجودة');
      }
    } catch {
      setBatch(null);
      toast.error('خطأ في الاتصال', 'تعذر تحميل دفعة التصنيع');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const currentSection = sectionId || batch?.section || 'perfumes';
  const base = sectionHref(currentSection as SectionId, '');

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/production-batches/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actualQuantity: toApiNumber(actualQuantity, 4),
          wastage: toApiNumber(wastage, 4),
          wastageReason: wastageReason || undefined,
          operatingCosts,
          qualityNotes,
          qualityResult: qualityResult || null,
          coaNumber: coaNumber || null,
          qualityCheckedBy: qualityCheckedBy || null,
          bulkQuantity: bulkQuantity === '' ? null : toApiNumber(bulkQuantity, 4),
        }),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success('تم الحفظ', json.message || 'تم تحديث دفعة التصنيع');
        await load();
      } else {
        toast.error('فشل الحفظ', json?.error || 'حدث خطأ أثناء التحديث');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setSaving(false);
    }
  };

  const cancelBatch = async () => {
    if (!batch || batch.status === 'cancelled') return;
    if (!(await confirm({ title: 'إلغاء أمر التصنيع', message: 'هل أنت متأكد من إلغاء أمر التصنيع؟', confirmLabel: 'تأكيد الإلغاء', tone: 'danger' }))) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/production-batches/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json?.success) {
        toast.success('تم الإلغاء', json.message || 'تم إلغاء أمر التصنيع');
        await load();
      } else {
        toast.error('فشل الإلغاء', json?.error || 'حدث خطأ أثناء الإلغاء');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setCancelling(false);
    }
  };

  const [shortage, setShortage] = useState<AvailabilityData | null>(null);
  // Read-only preview; cancel stale requests when the quantity changes.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShortage(null);
    setPlanBusy(Number(planQuantity) > 0);
    if (!planQuantity || Number(planQuantity) <= 0) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/production-batches/${id}/availability?quantity=${encodeURIComponent(planQuantity)}&quantityUnitId=${encodeURIComponent(quantityUnitId)}`, {cache:'no-store', signal:controller.signal});
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.error || 'تعذر حساب احتياجات التركيبة');
        setShortage(json.data);
        setResponseKey(`${planQuantity}|${quantityUnitId}`);
        setPlanError('');
      } catch (error) {
        if (!controller.signal.aborted) setPlanError(error instanceof Error ? error.message : 'تعذر الاتصال');
      } finally { if (!controller.signal.aborted) setPlanBusy(false); }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [id, planQuantity, quantityUnitId, planRevision]);
  /* خطة الإتمام (فعلي+هالك) — «المخطط» بجوار الاستهلاك الفعلي يطابق ما
     سيحسبه الإتمام انحرافًا، لا خطة الكمية المخططة الأصلية. */
  useEffect(() => {
    const basis = Number(actualQuantity) + Number(wastage || 0);
    if (!batch || !['in_progress','quality_check','paused'].includes(batch.status) || !(basis > 0)) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/production-batches/${id}/availability?basis=completion&quantity=${encodeURIComponent(String(basis))}`, { cache: 'no-store', signal: controller.signal });
        const json = await res.json();
        if (json?.success) setCompletionPlan(json.data);
      } catch { /* يبقى المخطط الأصلي معروضًا عند تعذر الجلب */ }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, batch?.status, actualQuantity, wastage]);

  const checkAvailability = async () => {
    setPlanRevision(value => value + 1);
  };

  const startBatch = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/production-batches/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start',  }),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success('تم البدء', json.message || 'تم بدء التصنيع');
        await load();
      } else {
        toast.error('فشل البدء', json?.error || 'حدث خطأ');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setSaving(false);
    }
  };

  const completeBatch = async () => {
    if (!(await confirm({ title: 'إتمام التصنيع', message: 'إتمام التصنيع واستهلاك المواد؟', confirmLabel: 'إتمام التصنيع', tone: 'warning' }))) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/production-batches/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'complete',
          ...operatingCosts,
          actualQuantity: toApiNumber(actualQuantity, 4),
          wastage: toApiNumber(wastage, 4),
          wastageReason: wastageReason || undefined,
          qualityNotes,
          qualityResult: qualityResult || '',
          coaNumber: coaNumber || '',
          qualityCheckedBy: qualityCheckedBy || '',
          bulkQuantity: bulkQuantity === '' ? undefined : toApiNumber(bulkQuantity, 4),
          actualConsumption: Object.entries(actualConsumption)
            .filter(([, value]) => value.trim() !== '')
            .map(([key, value]) => {
              const [kind, ...rest] = key.split(':');
              return { kind, id: rest.join(':'), actualQuantity: toApiNumber(value, 6) };
            }),
        }),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success('تم الإكمال', json.message || 'تم إكمال دفعة التصنيع');
        await load();
      } else {
        toast.error('فشل الإكمال', json?.error || 'حدث خطأ');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setSaving(false);
    }
  };

  const pauseBatch = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/production-batches/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'pause' }),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success('تم الإيقاف', json.message || 'تم إيقاف أمر التصنيع');
        await load();
      } else {
        toast.error('فشل الإيقاف', json?.error || 'حدث خطأ');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setSaving(false);
    }
  };

  const resumeBatch = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/production-batches/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'resume' }),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success('تم الاستئناف', json.message || 'تم استئناف أمر التصنيع');
        await load();
      } else {
        toast.error('فشل الاستئناف', json?.error || 'حدث خطأ');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setSaving(false);
    }
  };

  const advanceWipStage = async (wipStage: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/production-batches/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'wip_stage', wipStage, bulkQuantity: bulkQuantity === '' ? undefined : toApiNumber(bulkQuantity, 4) }),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success('تم نقل المرحلة', json.message || 'تم تحديث مرحلة التشغيل');
        await load();
      } else {
        toast.error('فشل نقل المرحلة', json?.error || 'حدث خطأ');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <PageHeader
      icon={<Factory />}
      title={batch?.batchNumber ? `أمر تصنيع ${batch.batchNumber}` : 'تفاصيل أمر التصنيع'}
      subtitle={batch ? getLocalizedName(batch.productName || { ar: 'منتج' }) : 'متابعة مراحل التصنيع'}
      actions={
        <div className="flex items-center gap-2 flex-wrap">
          <ButtonLink variant="back" href={`${base}/production`} >
            <ArrowRight size={18} />
            رجوع للتصنيع
          </ButtonLink>
          {batch && batch.status !== 'completed' && batch.status !== 'cancelled' && (
            <ButtonLink variant="secondary" href={`${base}/production/${batch.id}/edit`} >
              <Pencil size={17} />
              تعديل
            </ButtonLink>
          )}
          {batch && batch.status !== 'completed' && batch.status !== 'cancelled' && (
            <Button variant="danger" bare type="button" onClick={cancelBatch} disabled={cancelling}>
              <Trash2 size={17} />
              {cancelling ? 'جاري الإلغاء...' : 'إلغاء الأمر'}
            </Button>
          )}
        </div>
      }
    />
  );

  if (loading) {
    return (
      <div data-section="production" className="prod-shell" style={moduleCssVars('production')}>
        {header}
        <CardShell className="card-body text-center py-16 font-bold text-[color:var(--c-slate-500)]">
          جاري تحميل أمر التصنيع...
        </CardShell>
      </div>
    );
  }

  if (!batch) {
    return (
      <div data-section="production" className="prod-shell" style={moduleCssVars('production')}>
        {header}
        <CardShell className="card-body text-center py-16">
          <p className="text-lg font-extrabold mb-2">أمر التصنيع غير موجود</p>
          <ButtonLink variant="primary" href={`${base}/production`} className="mt-4">
            رجوع للتصنيع
          </ButtonLink>
        </CardShell>
      </div>
    );
  }

  /* ===== ملخّص الطلبية وبيان الخامات والعبوات ===== */
  const availability = responseKey === `${planQuantity}|${quantityUnitId}` ? shortage : null;
  const displayLines = (availability?.requirements ?? []).filter(line => line.kind === step);
  const missingLines = displayLines.filter(line => Number(line.requiredQty) > Number(line.available));
  const rawItems = (availability?.requirements ?? []).filter(line=>line.kind === 'raw_material');
  const packItems = (availability?.requirements ?? []).filter(line=>line.kind === 'packaging');
  const packagingOptions = [...new Map([...(availability?.requirements ?? []).filter(line=>line.kind==='packaging'),...(availability?.excludedPackaging ?? []),...(availability?.reservedPackaging ?? [])].map(line=>[line.id,line])).values()];
  const rawMissing = rawItems.filter(line=>Number(line.requiredQty)>Number(line.available)).length;
  const packMissing = packItems.filter(line=>Number(line.requiredQty)>Number(line.available)).length;
  const isRunning = ['in_progress','paused','quality_check'].includes(batch.status);
  const wipStage = batch.wipStage || (batch.status === 'completed' ? 'finished' : batch.status === 'quality_check' ? 'quality_check' : 'bulk');
  const wipStageLabel = ({ bulk: 'خلطة تحت التشغيل', filling: 'التعبئة', quality_check: 'فحص الجودة', finished: 'منتج نهائي' } as Record<string, string>)[wipStage] || wipStage;
  const nextWipStage = wipStage === 'bulk' ? 'filling' : wipStage === 'filling' ? 'quality_check' : null;
  const prevWipStage = wipStage === 'quality_check' ? 'filling' : wipStage === 'filling' ? 'bulk' : null;
  const isFinished = batch.status === 'completed';
  const isClosed = isFinished || batch.status === 'cancelled';
  const previewMatches = !planBusy && (quantityUnitId ? Number(availability?.plannedQuantity) === Number(batch.plannedQuantity) : Number(planQuantity) === Number(batch.plannedQuantity));
  const rawReady = !!availability && rawItems.length > 0 && rawMissing === 0 && !planBusy;
  const packReady = !!availability && packMissing === 0 && !planBusy;
  const openStage = (index:number) => { setStage(index); if(index===0) setStep('raw_material'); if(index===1) setStep('packaging'); };
  const openExecutionReview = () => {
    setStage(3);
    const el=document.getElementById('factory-execution') as HTMLDetailsElement|null;
    if(el){el.open=true;requestAnimationFrame(()=>{el.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});document.getElementById('actualQuantity')?.focus({preventScroll:true});});}
  };
  const stages = [
    {title:'تجهيز الخامات',sub:!availability ? 'فحص مكونات التركيبة' : rawMissing ? `${rawMissing} خامة تحتاج توفير` : rawReady ? 'الخامات متوفرة' : 'راجع مكونات التركيبة',icon:Beaker,done:rawReady},
    {title:'التعبئة والتغليف',sub:!availability ? 'فحص العبوات' : packMissing ? `${packMissing} صنف تغليف ناقص` : packReady ? 'العبوات جاهزة للتعبئة' : 'راجع إعداد التعبئة',icon:Package,done:packReady},
    {title:'التصنيع والخلط',sub:isFinished ? 'تم التصنيع' : batch.status === 'paused' ? 'التصنيع متوقف مؤقتًا' : isRunning ? 'جاري التصنيع' : 'بانتظار بدء التصنيع',icon:Factory,done:isFinished},
    {title:'الإتمام والجودة',sub:isFinished ? 'اكتمل أمر التصنيع' : 'المراجعة ثم إضافة المنتج للمخزون',icon:ClipboardCheck,done:isFinished},
  ];
  // Milestone indicator, not a measurement of produced quantity.
  const progressMarks = [isFinished || rawReady, isFinished || packReady, isRunning || isFinished, isFinished];
  const progressPercent = batch.status === 'cancelled' ? 0 : progressMarks.filter(Boolean).length * 25;
  const nextStage = !rawReady ? 0 : !packReady ? 1 : !isRunning && !isFinished ? 2 : 3;
  const progressMessage = batch.status === 'cancelled' ? 'الأمر ملغي' : isFinished ? 'اكتمل المسار وتم تسجيل الإنتاج' : batch.status === 'paused' ? 'التصنيع متوقف مؤقتًا' : isRunning ? 'التصنيع جاري — الإتمام بعد مراجعة الجودة' : !rawReady ? 'الخطوة القادمة: استكمال جاهزية الخامات' : !packReady ? 'الخطوة القادمة: تجهيز العبوات والتغليف' : 'كل المتطلبات جاهزة — يمكنك بدء التصنيع';
  const visualState = isFinished ? 'complete' : batch.status==='cancelled' ? 'cancelled' : rawMissing>0 || packMissing>0 ? 'shortage' : isRunning ? 'running' : rawReady && packReady ? 'ready' : 'pending';
  const stateAccent = visualState==='complete' || visualState==='ready' ? 'var(--c-emerald-700)' : visualState==='shortage' ? 'var(--c-red-700)' : visualState==='running' ? 'var(--c-amber-600)' : visualState==='cancelled' ? 'var(--c-slate-600)' : undefined;
  const displayBatchQuantity=availability ? Number(quantityUnitId && availability.requestedProduction ? availability.requestedProduction.quantity : availability.plannedQuantity) : null;
  const displayBatchUnit=availability ? (quantityUnitId && availability.requestedProduction ? availability.requestedProduction.symbol : 'وحدة منتج') : '';
  const packagingPieces=packItems.reduce((sum,line)=>sum+Number(line.requiredQty),0);
  // Presentation only: preserve calculated precision without padding whole quantities with zeros.
  const summaryNumber=(value:number)=>Number.isFinite(value) ? formatNumber(value,Math.min(4,(String(Math.round(value*10000)/10000).split('.')[1] || '').length)) : '—';
  const quantityCaption=availability ? `${summaryNumber(displayBatchQuantity ?? NaN)} ${displayBatchUnit}` : 'جاري حساب الكمية والوحدة';
  const savePackagingChoice = async (packagingId:string, included:boolean) => {
    const excluded = new Set(availability?.excludedPackagingIds ?? []);
    if (included) excluded.delete(packagingId); else excluded.add(packagingId);
    setPackagingSaving(true);
    try {
      const response=await fetch(`/api/production-batches/${id}`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({excludedPackagingIds:[...excluded]})});
      const json=await response.json();if(!response.ok || !json.success) throw new Error(json.error || 'تعذر حفظ اختيار العبوات');
      await load();setPlanRevision(value=>value+1);
    } catch(error) {toast.error('اختيار العبوات',error instanceof Error?error.message:'تعذر الحفظ');}
    finally {setPackagingSaving(false);}
  };
  const renderMaterials = (lines: AvailabilityLine[], shortageOnly = false) => (
    <ProdTable minWidth={shortageOnly?650:950} label={shortageOnly ? 'بيان النواقص' : 'احتياجات أمر التصنيع'}>
      <THead><TR><TH>الصنف</TH>{step === 'raw_material' && !shortageOnly && <TH>النسبة %</TH>}<TH>المطلوب</TH><TH>المتاح</TH><TH>الناقص</TH><TH>الحالة</TH>{!shortageOnly && <><TH>سعر وحدة الخامة/العبوة</TH><TH>تكلفة الصنف</TH></>}</TR></THead>
      <TBody>{lines.map(line => {
        const missing = Math.max(0, Number(line.requiredQty)-Number(line.available));
        return <TR key={`${line.kind}-${line.id}`}><TD><ProdItem name={line.name} code={line.code} image={line.image} meta={line.kind === 'packaging' && (!line.image || line.image.startsWith('data:image/svg+xml')) ? 'صورة رمزية — أضف صورة فعلية من سجل العبوة' : undefined} /></TD>
          {step === 'raw_material' && !shortageOnly && <TD>{line.percentage == null ? '—' : `${formatNumber(Number(line.percentage), 3)}%`}</TD>}
          <TD><div className="factory-measure"><strong>{formatNumber(Number(line.requiredQty),step === 'raw_material' ? 4 : 0)}</strong><UnitBadge symbol={line.unit || '—'} size="xs" /></div></TD>
          <TD><div className="factory-measure"><strong>{formatNumber(Number(line.available),step === 'raw_material' ? 4 : 0)}</strong><UnitBadge symbol={line.unit || '—'} size="xs" /></div></TD>
          <TD><div className="factory-measure"><strong>{formatNumber(missing,step === 'raw_material' ? 4 : 0)}</strong><UnitBadge symbol={line.unit || '—'} size="xs" /></div></TD>
          <TD><StatusBadge label={missing > 0 ? 'غير متوفر بالكمية المطلوبة' : 'متوفر'} tone={missing > 0 ? 'red' : 'green'} /></TD>{!shortageOnly && <><TD><MoneyAmount value={Number(line.unitPrice)}/></TD><TD><MoneyAmount value={Number(line.cost)}/></TD></>}</TR>;
      })}</TBody>
    </ProdTable>
  );
  return (
    <div data-section="production" className="prod-shell production-order-workflow" data-production-state={visualState} style={{...moduleCssVars('production'),...(stateAccent ? {'--sc':stateAccent} : {})} as React.CSSProperties}>
      {header}{confirmDialog}
      <section className="factory-overview" aria-label="ملخص أمر التصنيع">
        <div className="factory-overview-title"><span className="factory-emblem"><Factory size={32}/></span><div><span className="factory-kicker">مسار الإنتاج · من التركيبة إلى المنتج</span><h2>{getLocalizedName(batch.productName || {ar:'منتج'})}</h2><p>{availability?.formulaName || 'جارٍ تحميل التركيبة'} <span>•</span> {batch.productCode}</p></div><StatusBadge status={batch.status}/></div>
        <div className="factory-order-facts">
          <div className="production-quantity-fields"><ProductionQuantityUnit value={quantityUnitId} onChange={setQuantityUnitId}/><Field label="كمية الإنتاج — معاينة" htmlFor="plan-quantity"><NumberField id="plan-quantity" value={planQuantity} onChange={setPlanQuantity}/></Field>{availability && <p className="execution-field-hint">تعادل {formatNumber(Number(availability.plannedQuantity),4)} وحدة منتج مكافئة حسب حجم العبوة. مستلزمات التغليف تُقرَّب لأعلى إلى قطع كاملة.</p>}</div>
          <div className="factory-stat-context"><strong>إحصائيات الكمية المعروضة: {quantityCaption}</strong>{availability && <span>ما يعادل {summaryNumber(Number(availability.batchQuantity))} {availability.unit} بوحدة التركيبة</span>}</div>
          <div className="factory-program-stats" aria-label="إحصائيات أمر التصنيع">
            <StatCard label={quantityUnitId ? "كمية الخلطة" : "كمية المنتج"} value={displayBatchQuantity!==null ? summaryNumber(displayBatchQuantity) : '—'} subtitle={displayBatchUnit || 'حسب الوحدة المختارة'} icon={<Beaker size={22}/>} index={0}/>
            <StatCard label="مكونات التركيبة" value={availability ? formatNumber(rawItems.length,0) : '—'} subtitle={availability ? `مادة خام · لإنتاج ${quantityCaption}` : 'بانتظار حساب الخطة'} icon={<Factory size={22}/>} index={1}/>
            <StatCard label="التعبئة والتغليف" value={availability ? formatNumber(packItems.length,0) : '—'} subtitle={availability ? `صنف تعبئة · ${formatNumber(packagingPieces,0)} قطعة مطلوبة إجمالًا` : 'بانتظار حساب الخطة'} icon={<Package size={22}/>} index={2}/>
          </div>
        </div>
        <aside className="factory-guidance" aria-label="طريقة حساب الكميات وحفظها">
          <div><span className="factory-guidance-icon"><Sparkles size={23}/></span><div><strong>الحساب تلقائي… والنسب ثابتة</strong><p>غيّر كمية المعاينة، وسنحسب احتياجات الخامات والتغليف فورًا وفق نسب التركيبة.</p></div></div>
          <div><span className="factory-guidance-icon"><Pencil size={23}/></span><div><strong>المعاينة ليست حفظًا للأمر</strong><p>تُعرض أولًا الكمية والوحدة المسجلتان في الأمر، وليستا قيمًا افتراضية. تغيير المعاينة لا يغيّر المخزون أو الكمية المحفوظة. لاعتماد كمية جديدة، افتح «تعديل» ثم احفظ.</p></div></div>
        </aside>
      </section>
      <section className="factory-power" aria-label="لوحة تقدم مسار الإنتاج" data-complete={isFinished} style={{'--factory-progress':`${progressPercent}%`} as React.CSSProperties}>
        <div className="factory-power-top">
          <div className="factory-power-copy"><span className="factory-power-eyebrow"><Factory size={18}/> متابعة مسار الإنتاج</span><h2>خطوة بخطوة… حتى المنتج النهائي</h2><p>{progressMessage}</p><span className="factory-power-tag">{previewMatches ? 'حسب الأمر وجاهزية المخزون الحالية' : 'معاينة جاهزية بالكمية المختارة — لم تُحفظ'}</span></div>
          <div className="factory-power-meter" aria-hidden="true"><div><strong>{formatNumber(progressPercent,0)}<small>%</small></strong><span>تقدم المسار</span></div></div>
        </div>
        <div className="factory-production-progress factory-power-track" role="progressbar" aria-label="تقدم جاهزية وتنفيذ الإنتاج" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPercent} aria-valuetext={`${progressPercent} بالمئة من محطات المسار: جاهزية الخامات والتغليف وبدء التصنيع والإتمام`}>
          <span style={{width:`${progressPercent}%`}}/>{[25,50,75].map(value=><i key={value} style={{insetInlineStart:`${value}%`}}/>)}
        </div>
        <div className="factory-power-scale" aria-hidden="true">{[0,25,50,75,100].map(value=><span key={value}>{value}%</span>)}</div>
      <nav className="factory-steps" aria-label="خطوات التصنيع">
        {stages.map((item,index)=><button type="button" key={item.title} data-state={index===0 ? rawMissing?'shortage':rawReady?'ready':'pending' : index===1 ? packMissing?'shortage':packReady?'ready':'pending' : index===2 ? isFinished?'complete':isRunning?'running':'pending' : isFinished?'complete':'pending'} className={`factory-step ${stage===index?'is-active':''} ${item.done?'is-done':''}`} aria-current={stage===index?'step':undefined} onClick={()=>openStage(index)}>
          <span className="factory-step-icon">{item.done ? <CheckCircle2 size={25}/> : <item.icon size={25}/>}<b>{index+1}</b></span>
          <span><strong>{item.title}</strong><small>{item.sub}</small><em className="factory-step-state">{index===0 ? rawReady?'✓ جاهزة':rawMissing?'! نواقص':'لم تُفحص' : index===1 ? packReady?'✓ جاهزة':packMissing?'! نواقص':'لم تُفحص' : index===2 ? isFinished?'✓ تمت':isRunning?batch.status==='paused'?'متوقف مؤقتًا':'● جارية':'○ لم تبدأ' : isFinished?'✓ مكتملة':'○ لم تكتمل'}</em><span className="factory-step-contribution">{batch.status==='cancelled' ? 'الأمر متوقف' : progressMarks[index] ? '25% من المسار · تحققت' : '25% عند تحقق المحطة'}</span></span>
        </button>)}
      </nav>
        <div className="factory-power-bottom"><p>كل محطة تضيف 25%: جاهزية الخامات، جاهزية التغليف، بدء التصنيع، ثم الإتمام. المؤشر لا يقيس كمية الإنتاج الفعلية.</p><Button variant="outline" onClick={()=>openStage(isFinished?3:nextStage)}>{isFinished?'مراجعة الإتمام':'انتقل للخطوة المطلوبة'}<MoveLeft size={17}/></Button></div>
      </section>

      <section className="factory-stage-panel" data-stage={stage} key={stage} aria-label={stages[stage].title}>
        <div className="factory-stage-heading"><div><span className="factory-kicker">المرحلة {stage+1} من 4</span><h2>{stages[stage].title}</h2><p>{stage===0 ? 'بيان منظم لمكونات التركيبة ونسبها واحتياجات المخزون' : stage===1 ? 'بيان مستقل للعبوات ومستلزمات التغليف المطلوبة للإنتاج' : stages[stage].sub}</p></div><span className="factory-panel-icon">{stage===0?<Beaker/>:stage===1?<Package/>:stage===2?<Factory/>:<ClipboardCheck/>}</span></div>
        {(stage===0 || stage===1) ? <>
          {stage===1 && availability && <div className="factory-packaging-selection">
            <h3>اختيار العبوات والتغليف لهذا الأمر</h3>
            <p>اختر الأصناف المرتبطة بالمنتج. بعد بدء التصنيع يُقفل الاختيار لحماية الحجز والمخزون.</p><ButtonLink variant="outline" href={`${base}/packaging`}>كتالوج العبوات والصور</ButtonLink>
            <div className="factory-packaging-options">{packagingOptions.map(line=><label key={line.id} className={`factory-package-option ${packItems.some(item=>item.id===line.id)?'is-selected':''}`}>
              <Checkbox bare ariaLabel={`استخدام ${line.name}`} checked={packItems.some(item=>item.id===line.id)} disabled={packagingSaving || isRunning || isClosed || !previewMatches} onChange={checked=>void savePackagingChoice(line.id,checked)}/>
              <ProdItem name={line.name} code={line.code} image={line.image} meta={line.image && !line.image.startsWith('data:image/svg+xml') ? undefined : 'صورة رمزية — أضف صورة فعلية من سجل العبوة'}/>
            </label>)}</div>
            {packMissing>0 && !isRunning && !isClosed && <div className="factory-notice is-warning" role="alert">لا يمكن بدء التصنيع قبل تسجيل رصيد مستلزمات التغليف الناقصة في المخزن.</div>}
            {batch.formulaSnapshot?.packagingDeclaration && <div className="factory-notice is-warning"><strong>تم بدء الأمر بإقرار مسؤولية عن العبوات</strong><p>{batch.formulaSnapshot.packagingDeclaration.note} — يلزم تسجيل الرصيد قبل الإتمام.</p></div>}
          </div>}
          {planBusy ? <div className="factory-loading" role="status"><LoaderCircle/>جاري حساب الاحتياجات وفحص المخزون…</div> : planError ? <div role="alert" className="factory-notice is-warning">{planError}<Button onClick={checkAvailability}>إعادة المحاولة</Button></div> : !availability ? <p>أدخل كمية أكبر من صفر لعرض الاحتياجات.</p> : <>
            <div className={`factory-notice ${missingLines.length?'is-warning':'is-ready'}`}>
              {missingLines.length ? <AlertTriangle size={24}/> : <CheckCircle2 size={24}/>}
              <div><strong>{missingLines.length ? `يوجد ${missingLines.length} صنف يحتاج توفير` : displayLines.length ? stage===0 ? 'الخامات متوفرة — التالي فحص العبوات والتغليف' : 'مستلزمات التعبئة متوفرة' : 'لم تُربط أصناف بهذه المرحلة'}</strong><p>{missingLines.length?'راجع بيان النواقص قبل بدء التنفيذ.':stage===0?'يجب مراجعة توفر العبوات والتغليف أولًا، ثم بدء التصنيع.':'جاهزية العبوات لا تعني تنفيذ التعبئة؛ الإتمام يُسجل بعد المراجعة.'}</p></div>
              <Button variant={missingLines.length?'danger':'outline'} onClick={()=>setShortageOpen(true)} disabled={!missingLines.length}>بيان النواقص ({missingLines.length})</Button>
            </div>
            <div className="factory-ledger-heading"><h3>{stage===0 ? 'بيان مكونات التركيبة' : 'بيان التعبئة والتغليف'}</h3><span>{displayLines.length} أصناف · الخلطة {quantityCaption}</span></div>
            {displayLines.length ? renderMaterials(displayLines) : <ProdEmpty icon={<Package size={24}/>} title={stage===1?'لا توجد عبوات مرتبطة بهذا المنتج':'لا توجد خامات مرتبطة بهذه التركيبة'} hint="راجع إعداد المنتج والتركيبة قبل التصنيع."/>}
          </>}
          <div className="factory-stage-footer"><span>الانتقال بين الخطوات للعرض فقط ولا يغيّر المخزون.</span><Button variant="primary" onClick={()=>openStage(stage===0?1:2)}>{stage===0?'التالي: اختيار العبوات والتغليف':'التالي: التصنيع والخلط'}<MoveLeft size={18}/></Button></div>
        </> : stage===2 ? <div className="factory-operation">
          <div className={`factory-machine ${isRunning?'is-running':''}`}><Factory size={56}/><span/><span/></div>
          <h3>{isFinished?'تم الانتهاء من التصنيع':batch.status==='paused'?'التصنيع متوقف مؤقتًا':isRunning?'جاري التصنيع والخلط':rawReady?'الخامات جاهزة لبدء التصنيع':'بانتظار توفير الخامات'}</h3>
          <p>{isRunning?'عند انتهاء التصنيع فعليًا، اضغط «مراجعة وإتمام التصنيع»، ثم راجع الكمية والهالك واعتماد الجودة وأكّد الإتمام.':'لا يُسجل بدء التصنيع إلا عند الضغط على بدء التصنيع؛ فحص التوفر وحده لا يحجز المواد.'}</p>
          {!previewMatches && <p className="factory-preview-note">كمية المعاينة مختلفة عن الأمر. ارجع للكمية المحفوظة قبل التنفيذ.</p>}
          <div className="factory-operation-actions">
            {!isRunning && !isClosed && <Button variant="primary" onClick={startBatch} disabled={saving || !rawReady || !packReady || !previewMatches}><Play size={18}/>بدء التصنيع (حجز)</Button>}
            {['in_progress','quality_check'].includes(batch.status) && <Button bare variant="outline" onClick={pauseBatch} disabled={saving}><span className="factory-operation-icon"><Pause size={24} strokeWidth={2.7}/></span><span className="factory-operation-label"><strong>إيقاف مؤقت</strong><small>توقّف الآن واستأنف لاحقًا</small></span></Button>}
            {batch.status==='paused' && <Button bare variant="outline" onClick={resumeBatch} disabled={saving}><span className="factory-operation-icon"><Play size={24} strokeWidth={2.7}/></span><span className="factory-operation-label"><strong>استئناف التصنيع</strong><small>أكمل العمل قبل الإتمام</small></span></Button>}
            {isRunning && batch.status!=='paused' && prevWipStage && <Button variant="outline" onClick={()=>void advanceWipStage(prevWipStage)} disabled={saving}>رجوع لمرحلة {prevWipStage==='bulk'?'الخلطة':'التعبئة'}</Button>}
            {isRunning && batch.status!=='paused' && nextWipStage && <Button variant="outline" onClick={()=>void advanceWipStage(nextWipStage)} disabled={saving}>نقل لمرحلة {nextWipStage==='filling'?'التعبئة':'فحص الجودة'}</Button>}
            <Button bare variant="primary" onClick={openExecutionReview} disabled={saving || (!isRunning && !isFinished) || batch.status==='paused'}><span className="factory-operation-icon"><ClipboardCheck size={24} strokeWidth={2.7}/></span><span className="factory-operation-label"><strong>مراجعة وإتمام التصنيع</strong><small>الكمية الفعلية · الهالك · الجودة</small></span></Button>
          </div>
          <p className="factory-preview-note">بدء الأمر يحجز الخامات والعبوات المتوفرة. الإقرار بالعبوات الناقصة لا يضيف مخزونًا؛ يلزم تسجيل التوريد قبل الإتمام.</p>
        </div> : <div className="factory-operation"><div className="factory-machine"><ClipboardCheck size={56}/></div><h3>{isFinished?'اكتمل أمر التصنيع بنجاح':'مراجعة الإنتاج قبل الإتمام'}</h3><p>راجع الكمية الفعلية والهالك والجودة من لوحة التنفيذ أدناه. الإتمام يستهلك المواد ويضيف المنتج للمخزون مرة واحدة.</p><Button variant="outline" onClick={openExecutionReview}>فتح لوحة التنفيذ والجودة</Button></div>}
      </section>
      <div className="factory-quick-nav" aria-label="البيانات التفصيلية"><Button variant="outline" onClick={()=>openStage(0)}>1 · الخامات والتركيبة</Button><Button variant="outline" onClick={()=>openStage(1)}>2 · التعبئة والتغليف</Button></div>
      <Modal isOpen={shortageOpen} onClose={()=>setShortageOpen(false)} title={step === 'raw_material' ? 'بيان نواقص الخامات' : 'بيان نواقص التعبئة والتغليف'} size="full" icon={AlertTriangle}>
        <p>{batch.batchNumber} · الخلطة {quantityCaption}</p>
        {renderMaterials(missingLines,true)}
        <ButtonLink variant="primary" href={`/print/production-shortage/${id}?quantity=${encodeURIComponent(availability?.plannedQuantity || planQuantity)}&kind=${step}`} target="_blank"><Printer size={16}/>طباعة البيان</ButtonLink>
      </Modal>
      <details id="factory-execution" className="factory-execution"><summary>التنفيذ والجودة — بدء التصنيع وتحديث الأمر</summary>
      <div className="execution-workspace">
        <div className="execution-intro"><span className="factory-panel-icon"><ClipboardCheck size={26}/></span><div><h2>مراجعة التنفيذ واعتماد الجودة</h2><p className="factory-review-help">راجع الكميات والتكاليف، ثم سجّل نتيجة فحص الجودة. حفظ البيانات لا يُنهي الأمر؛ الإتمام يحتاج تأكيدًا مستقلًا. فتح هذه اللوحة وحده لا ينهي التصنيع.</p></div><StatusBadge status={batch.status}/></div>
        <div className="execution-saved-quantity"><Scale size={20}/><span>هذه المراجعة تخص الكمية المحفوظة: <strong>{formatNumber(Number(batch.plannedQuantity))}</strong>، وليست كمية المعاينة.</span></div>
        <form onSubmit={save} aria-label="مراجعة تنفيذ أمر التصنيع">
          <fieldset disabled={saving || isClosed} className="execution-fieldset">
            <div className="execution-sections grid">
              <FormCard title="1 · الكمية المنتَجة" subtitle="سجّل ناتج التصنيع الفعلي" icon={Factory} className="execution-card">
                <div className="execution-fields grid">
                  <Field label="الكمية المخططة بوحدات المنتج"><div className="execution-reference-value">{formatNumber(Number(batch.plannedQuantity))}</div></Field>
                  <Field label="الكمية الفعلية بوحدات المنتج" htmlFor="actualQuantity" required><NumberField id="actualQuantity" value={actualQuantity} onChange={setActualQuantity}/></Field>
                  <Field label="كمية الخلطة قبل التعبئة" htmlFor="bulkQuantity"><NumberField id="bulkQuantity" value={bulkQuantity} onChange={setBulkQuantity}/></Field>
                  <Field label="مرحلة التشغيل الحالية"><div className="execution-reference-value">{wipStageLabel}</div></Field>
                </div>
                <p className="execution-field-hint">الكمية الفعلية هي التي ستُضاف إلى مخزون المنتج عند الإتمام. كمية الخلطة لمتابعة المنتج تحت التشغيل قبل التعبئة، وهي مطلوبة قبل النقل لمرحلة التعبئة.</p>
                {Number(bulkQuantity) > 0 && Number(actualQuantity) > 0 && <p className="execution-field-hint">عائد الخلطة: الناتج مع الهالك {formatNumber(Number(actualQuantity) + Number(wastage || 0), 4)} من خلطة {formatNumber(Number(bulkQuantity), 4)} ({formatNumber(((Number(actualQuantity) + Number(wastage || 0)) / Number(bulkQuantity)) * 100, 2)}٪)</p>}
              </FormCard>
              <FormCard title="2 · الهالك وأسبابه" subtitle="لضبط الفاقد ومراجعة كفاءة الإنتاج" icon={Scale} className="execution-card">
                <div className="execution-fields grid">
                  <Field label="كمية الهالك بوحدات المنتج" htmlFor="wastage"><NumberField id="wastage" value={wastage} onChange={setWastage}/></Field>
                  <Field label="سبب الهالك" htmlFor="wastageReason"><TextField bare id="wastageReason" value={wastageReason} onChange={setWastageReason} placeholder="مثال: فاقد أثناء الخلط أو التعبئة"/></Field>
                </div>
                <p className="execution-field-hint">إذا لم يوجد هالك، اترك الكمية صفرًا.</p>
              </FormCard>
              <FormCard title="3 · الخامات والتشغيل وتكلفة الطلبية" subtitle="حساب إجمالي الطلبية وتكلفة وحدة المنتج" icon={Coins} className="execution-card execution-cost-card">
                {savedPlan ? <ProductionCostControls costs={operatingCosts} onChange={setOperatingCosts} rawCost={Number(savedPlan.rawMaterialsCost)} packagingCost={Number(savedPlan.packagingCost)} outputQuantity={Number(batch.plannedQuantity)} batchQuantity={Number(savedPlan.batchQuantity)} batchUnit={savedPlan.unit} readOnly={isClosed}/> : <p role="status">تعذر عرض تكلفة الكمية المحفوظة أو لا تزال قيد التحميل. أعد فتح الصفحة إذا استمر ذلك؛ لن تُعرض تكلفة المعاينة بدلًا منها.</p>}
                <p className="execution-field-hint">ملخص التكلفة هنا خاص بكمية الأمر المحفوظة، ولا يتغير عند تجربة كمية أخرى أعلى الصفحة.</p>
                <p className="execution-field-hint">عند الإتمام تُعاد حسابات التكلفة وفق الاستهلاك الفعلي والكمية المنتجة. أسعار كل خامة وتكلفتها معروضة في بيان المكونات.</p>
              </FormCard>
              <FormCard title="4 · الاستهلاك الفعلي والانحراف" subtitle="اترك الخانة فارغة إذا استُهلك المخطط بالضبط" icon={Scale} className="execution-card">
                {(completionPlan ?? savedPlan) ? <div className="execution-fields grid">
                  {(completionPlan ?? savedPlan)!.requirements.map(line => {
                    const key = `${line.kind}:${line.id}`;
                    const entered = actualConsumption[key];
                    const variance = entered !== undefined && entered.trim() !== '' ? Number(entered) - Number(line.requiredQty) : null;
                    return <Field key={key} label={`${line.name} — المخطط ${formatNumber(Number(line.requiredQty), 4)} ${line.unit || ''}`} htmlFor={`actual-${key}`}>
                      <NumberField id={`actual-${key}`} value={entered ?? ''} onChange={value=>setActualConsumption(prev=>({...prev,[key]:value}))}/>
                      {variance !== null && Number.isFinite(variance) && <p className="execution-field-hint">الانحراف: {variance > 0 ? '+' : ''}{formatNumber(variance, 4)} {line.unit || ''} · تكلفته <MoneyAmount value={variance * Number(line.unitPrice)} /></p>}
                    </Field>;
                  })}
                </div> : <p role="status">بيان المكونات قيد التحميل؛ بدون إدخال يُستهلك المخطط بالضبط.</p>}
                <p className="execution-field-hint">المخطط محسوب على الكمية الفعلية مع الهالك{completionPlan ? '' : ' (جارٍ تحديثه)'}، والانحراف يُسجَّل على الدفعة ويدخل تكلفتها الفعلية.</p>
                {isFinished && batch.consumptionVarianceCost != null && <p className="execution-field-hint">تكلفة انحراف الاستهلاك المسجلة: <MoneyAmount value={Number(batch.consumptionVarianceCost)}/></p>}
              </FormCard>
              <FormCard title="5 · فحص واعتماد الجودة" subtitle="دوّن نتيجة الفحص قبل استلام المنتج النهائي" icon={ShieldCheck} className="execution-card">
                <div className="execution-fields grid">
                  <Field label="نتيجة فحص الجودة" htmlFor="qualityResult"><Select ariaLabel="نتيجة فحص الجودة" placeholder="اختر نتيجة الفحص" value={qualityResult} onChange={setQualityResult} options={[{value:'passed',label:'مطابقة'},{value:'conditional',label:'مطابقة بشروط'},{value:'failed',label:'غير مطابقة'}]}/></Field>
                  <Field label="رقم شهادة التحليل COA" htmlFor="coaNumber"><TextField bare id="coaNumber" value={coaNumber} onChange={setCoaNumber} placeholder="مثال: COA-2026-001"/></Field>
                  <Field label="اسم الفاحص" htmlFor="qualityCheckedBy"><TextField bare id="qualityCheckedBy" value={qualityCheckedBy} onChange={setQualityCheckedBy} placeholder="من فحص واعتمد الدفعة"/></Field>
                </div>
                <Field label="ملاحظات واعتماد الجودة" htmlFor="qualityNotes" required><Textarea bare id="qualityNotes" value={qualityNotes} onChange={setQualityNotes} placeholder="نتيجة الفحص، المطابقة، وأي ملاحظات قبل اعتماد الدفعة"/></Field>
                <p className="execution-field-hint">نتيجة «غير مطابقة» تمنع استلام المنتج النهائي، ومع نتيجة مطابقة يُسجَّل رقم شهادة التحليل COA قبل الاستلام. مثال: تم فحص اللون والرائحة والتجانس وسلامة التعبئة واعتماد الدفعة.</p>
                {batch.qualityCheckedAt && <p className="execution-field-hint">آخر فحص جودة مسجل: {formatDateTime(batch.qualityCheckedAt)}{batch.qualityCheckedBy ? ` بواسطة ${batch.qualityCheckedBy}` : ''}</p>}
              </FormCard>
            </div>
          </fieldset>
          <div className="execution-save-bar"><div><strong>حفظ بيانات المراجعة</strong><p>يحفظ الكميات والتكاليف والهالك وملاحظات الجودة دون إنهاء التصنيع أو تحريك المخزون.</p></div><Button variant="primary" type="submit" disabled={saving || isClosed}><Save size={20}/>{saving?'جاري الحفظ…':'حفظ بيانات التنفيذ'}</Button></div>
        </form>
        <div className="execution-controls" aria-label="إجراءات مرحلة التصنيع"><strong>التحكم في التشغيل</strong><div>
          <Button variant="outline" onClick={checkAvailability} disabled={saving}><LoaderCircle size={18}/>إعادة فحص التوفر</Button>
          {!isRunning && !isClosed && <Button variant="outline" onClick={startBatch} disabled={saving || !rawReady || !packReady || !previewMatches}><Play size={18}/>بدء التصنيع وحجز المواد</Button>}
          {['in_progress','quality_check'].includes(batch.status) && <Button variant="outline" onClick={pauseBatch} disabled={saving}><Pause size={18}/>إيقاف مؤقت</Button>}
          {batch.status==='paused' && <Button variant="outline" onClick={resumeBatch} disabled={saving}><Play size={18}/>استئناف التصنيع</Button>}
        </div></div>
        <section className="execution-approval" aria-label="اعتماد وإتمام التصنيع">
          <div className="execution-approval-title"><span className="factory-panel-icon"><ShieldCheck size={28}/></span><div><h3>{isFinished?'تم إتمام هذا الأمر':'اعتماد الدفعة واستلام المنتج'}</h3><p>خطوة نهائية مستقلة: استهلاك المواد وإضافة الكمية الفعلية إلى مخزون المنتج مرة واحدة.</p></div></div>
          <ul className="execution-checklist">
            <li data-ready={Number(actualQuantity)>0}><CheckCircle2 size={18}/>كمية فعلية أكبر من صفر</li>
            <li data-ready={!!qualityNotes.trim() && qualityResult!=='failed' && (!qualityResult || !!coaNumber.trim())}><CheckCircle2 size={18}/>{qualityResult==='failed' ? 'نتيجة الفحص غير مطابقة — الاستلام ممنوع' : qualityResult && !coaNumber.trim() ? 'سجّل رقم شهادة التحليل COA مع نتيجة الفحص' : 'تسجيل نتيجة واعتماد الجودة'}</li>
            <li data-ready={isRunning && batch.status!=='paused' || isFinished}><CheckCircle2 size={18}/>التصنيع بدأ وغير متوقف</li>
          </ul>
          {batch.status==='paused' && <p className="execution-field-hint">استأنف التصنيع أولًا قبل الإتمام.</p>}
          <div className="execution-approval-footer"><span>سيظهر تأكيد قبل تنفيذ الإتمام. فتح هذه اللوحة وحده لا ينهي التصنيع.</span><Button variant="primary" onClick={completeBatch} disabled={saving || isClosed || !isRunning || batch.status==='paused' || Number(actualQuantity)<=0 || !qualityNotes.trim() || qualityResult==='failed' || (!!qualityResult && !coaNumber.trim())}><ClipboardCheck size={22}/>{isFinished?'مكتمل بالفعل':'اعتماد وإتمام التصنيع'}</Button></div>
        </section>
      </div>
      </details>
    </div>
  );
}
