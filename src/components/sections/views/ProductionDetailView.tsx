'use client';

import { ButtonLink } from '@/design/primitives/Button';
import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Beaker,
  CheckCircle2,
  Factory,
  Gauge,
  Layers,
  Package,
  Pencil,
  Printer,
  RefreshCw,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import Modal from '@/design/primitives/overlay/Modal';
import PageHeader from '@/components/shell/PageHeader';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import { FormCard } from '@/design/primitives/Card';
import { FormFooter } from '@/design/primitives/Card';
import { Field as Field } from '@/design/primitives/field/Field';
import { TextField, Textarea } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { THead, TBody, TR, TH, TD } from '@/design/primitives/Table';
import Select from '@/design/primitives/field/Select';
import MeasureField from '@/design/primitives/field/MeasureField';
import NumberField from '@/design/primitives/field/NumberField';
import { CountText, MoneyAmount } from '@/design/primitives/Text';
import { RMStatusPill } from '@/design/primitives/Badge';
import { useToast } from '@/design/primitives/feedback/Toast';
import { useConfirm } from '@/design/primitives/Overlay';
import {
  PackStateControl,
  ProdAlert,
  ProdBlock,
  ProdCoverage,
  ProdEmpty,
  ProdItem,
  ProdSummary,
  ProdTable,
  ProdWarehouseChips,
  packagingTotals,
} from '@/components/production/production-ui';
import type { PackState, ProdFact, ProdLine } from '@/components/production/production-ui';
import { toApiNumber } from '@/lib/display-format';
import { formatDate, formatNumber } from '@/lib/utils';
import { getLocalizedName } from '@/lib/localization';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { PDTL_COLORS } from '@/design/palette/screens/production';
import { CardShell } from '@/design/primitives/Card';

interface BatchData {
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
  formulaSnapshot?: {
    formulaName?: string;
    baseBatchSize?: string;
    batchQuantity?: string;
    scale?: string;
    unit?: string;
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

const toDateInput = (value?: string | null) => {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};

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
  const [status, setStatus] = useState('planned');
  const [actualQuantity, setActualQuantity] = useState('0');
  const [wastage, setWastage] = useState('0');
  const [wastageReason, setWastageReason] = useState('');
  const [totalCost, setTotalCost] = useState('0');
  const [costPerUnit, setCostPerUnit] = useState('0');
  const [qualityNotes, setQualityNotes] = useState('');
  const [planQuantity, setPlanQuantity] = useState('');
  const [planRevision, setPlanRevision] = useState(0);
  const [planBusy, setPlanBusy] = useState(false);
  const [planError, setPlanError] = useState('');
  const [step, setStep] = useState<'raw_material' | 'packaging'>('raw_material');
  const [shortageOpen, setShortageOpen] = useState(false);

  const load = async () => {
    try {
      const res = await fetch(`/api/production-batches/${id}`, { cache: 'no-store' });
      const json = await res.json();
      if (json?.success && json.data) {
        const b: BatchData = json.data;
        setBatch(b);
        setPlanQuantity(String(b.plannedQuantity));
        setStatus(b.status);
        setActualQuantity(String(b.actualQuantity ?? b.plannedQuantity ?? '0'));
        setWastage(String(b.wastage ?? '0'));
        setWastageReason(String(b.wastageReason || ''));
        setTotalCost(String(b.totalCost ?? '0'));
        setCostPerUnit(String(b.costPerUnit ?? '0'));
        setQualityNotes(String(b.qualityNotes || ''));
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
          status,
          actualQuantity: toApiNumber(actualQuantity, 4),
          wastage: toApiNumber(wastage, 4),
          wastageReason: wastageReason || undefined,
          totalCost: toApiNumber(totalCost, 4),
          costPerUnit: toApiNumber(costPerUnit, 4),
          qualityNotes: qualityNotes || undefined,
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
    if (!planQuantity || Number(planQuantity) <= 0) return;
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPlanBusy(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/production-batches/${id}/availability?quantity=${encodeURIComponent(planQuantity)}`, {cache:'no-store', signal:controller.signal});
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.error || 'تعذر حساب احتياجات التركيبة');
        setShortage(json.data);
        setPlanError('');
      } catch (error) {
        if (!controller.signal.aborted) setPlanError(error instanceof Error ? error.message : 'تعذر الاتصال');
      } finally { if (!controller.signal.aborted) setPlanBusy(false); }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [id, planQuantity, planRevision]);
  const checkAvailability = async () => {
    setPlanRevision(value => value + 1);
  };

  /** حذف/إرجاع/حجز عبوة من الدفعة المحفوظة — يعيد حساب الخطة والتكلفة */
  const setPackagingState = async (packagingId: string, next: 'used' | 'reserved' | 'excluded') => {
    if (!batch) return;
    const curExcluded = shortage?.excludedPackagingIds ?? [];
    const curReserved = shortage?.reservedPackagingIds ?? [];
    const nextExcluded =
      next === 'excluded'
        ? [...new Set([...curExcluded.filter((v) => v !== packagingId), packagingId])]
        : curExcluded.filter((v) => v !== packagingId);
    const nextReserved =
      next === 'reserved'
        ? [...new Set([...curReserved.filter((v) => v !== packagingId), packagingId])]
        : curReserved.filter((v) => v !== packagingId);
    setSaving(true);
    try {
      const res = await fetch(`/api/production-batches/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ excludedPackagingIds: nextExcluded, reservedPackagingIds: nextReserved }),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success(
          'تم التحديث',
          next === 'excluded'
            ? 'تم استبعاد العبوة من الدفعة'
            : next === 'reserved'
              ? 'تم حجز العبوة لهذه الدفعة'
              : 'تم إرجاع العبوة للدفعة'
        );
        await load();
        await checkAvailability();
      } else {
        toast.error('فشل التحديث', json?.error || 'تعذر تحديث الدفعة');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setSaving(false);
    }
  };

  /** تحويل نواقص التصنيع إلى أوامر شراء مقترحة لكل مورد */
  const createSuggestedOrders = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/production-batches/${id}/purchase-orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (json?.success) {
        const list = (json.data || []) as Array<{ poNumber: string; supplierName: string; lines: number }>;
        const skipped = (json.skipped || []) as string[];
        toast.success(
          'تم إنشاء أوامر الشراء',
          list.map((o) => `${o.poNumber} (${o.supplierName})`).join(' · ') +
            (skipped.length ? ` — بلا مورد: ${skipped.join('، ')}` : '')
        );
        await load();
        await checkAvailability();
      } else {
        toast.error('تعذّر الإنشاء', json?.error || 'حدث خطأ');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setSaving(false);
    }
  };

  const startBatch = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/production-batches/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start' }),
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
          actualQuantity: toApiNumber(actualQuantity, 4),
          wastage: toApiNumber(wastage, 4),
          wastageReason: wastageReason || undefined,
          qualityNotes: qualityNotes || undefined,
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
  const snapshotRequirements = (batch.formulaSnapshot?.requirements ?? []) as ProdLine[];
  const availability = shortage;

  const rawLines: ProdLine[] = availability
    ? availability.requirements.filter((line) => line.kind === 'raw_material')
    : snapshotRequirements.filter((line) => line.kind === 'raw_material');

  const packagingMap = new Map<string, ProdLine>();
  for (const line of availability?.requirements ?? []) {
    if (line.kind === 'packaging') packagingMap.set(line.id, line);
  }
  for (const line of availability?.reservedPackaging ?? []) {
    if (!packagingMap.has(line.id)) packagingMap.set(line.id, line);
  }
  for (const line of availability?.excludedPackaging ?? []) {
    if (!packagingMap.has(line.id)) packagingMap.set(line.id, line);
  }
  if (!availability) {
    for (const line of snapshotRequirements) {
      if (line.kind === 'packaging') packagingMap.set(line.id, line);
    }
  }
  const pkgLines = Array.from(packagingMap.values());

  /* لو لسه ما اتعملش فحص توفر، نعتمد على لقطة الأمر المحفوظة */
  const excludedIds = availability
    ? availability.excludedPackagingIds ?? []
    : batch.formulaSnapshot?.excludedPackagingIds ?? [];
  const reservedIds = availability
    ? availability.reservedPackagingIds ?? []
    : batch.formulaSnapshot?.reservedPackagingIds ?? [];

  const packStateOf = (packagingId: string): PackState =>
    excludedIds.includes(packagingId)
      ? 'excluded'
      : reservedIds.includes(packagingId)
        ? 'reserved'
        : 'used';

  const activePackaging = pkgLines.filter((line) => packStateOf(line.id) !== 'excluded');
  const { pieces, varieties } = packagingTotals(activePackaging);
  const rawShortageCount = rawLines.filter((line) => line.sufficient === false).length;
  const packShortageCount = activePackaging.filter((line) => line.sufficient === false).length;
  const surplusCount = availability?.surpluses?.length ?? 0;
  const batchSize = Number(availability?.batchQuantity ?? batch.formulaSnapshot?.batchQuantity ?? 0);
  const unitSymbol = availability?.unit || batch.formulaSnapshot?.unit || '';
  const estimatedTotal = Number(availability?.totalCost ?? batch.totalCost ?? 0);

  const summaryFacts: ProdFact[] = [
    { label: 'حجم الدفعة', value: formatNumber(batchSize), unit: unitSymbol },
    { label: 'الكمية المخططة', value: formatNumber(Number(batch.plannedQuantity) || 0), unit: unitSymbol },
    { label: 'قطع التعبئة', value: formatNumber(pieces, 0), unit: 'قطعة' },
    { label: 'أنواع العبوات', value: formatNumber(varieties, 0) },
    { label: 'عدد الخامات', value: formatNumber(rawLines.length, 0) },
    { label: 'التكلفة التقديرية', value: <MoneyAmount plain value={estimatedTotal} /> },
  ];

  const displayLines = (availability?.requirements ?? []).filter(line => line.kind === step);
  const missingLines = displayLines.filter(line => Number(line.requiredQty) > Number(line.available));
  const renderMaterials = (lines: AvailabilityLine[], shortageOnly = false) => (
    <ProdTable minWidth={650} label={shortageOnly ? 'بيان النواقص' : 'احتياجات أمر التصنيع'}>
      <THead><TR><TH>الصنف</TH>{step === 'raw_material' && !shortageOnly && <TH>النسبة ٪</TH>}<TH>المطلوب</TH><TH>المتاح</TH><TH>الناقص</TH><TH>الحالة</TH></TR></THead>
      <TBody>{lines.map(line => {
        const missing = Math.max(0, Number(line.requiredQty)-Number(line.available));
        return <TR key={`${line.kind}-${line.id}`}><TD><ProdItem name={line.name} code={line.code} /></TD>
          {step === 'raw_material' && !shortageOnly && <TD>{line.percentage == null ? '—' : `${formatNumber(Number(line.percentage), 3)}٪`}</TD>}
          <TD>{formatNumber(Number(line.requiredQty),4)}<div className="prod-item-meta">{line.unit}</div></TD>
          <TD>{formatNumber(Number(line.available),4)}<div className="prod-item-meta">{line.unit}</div></TD>
          <TD>{formatNumber(missing,4)}<div className="prod-item-meta">{line.unit}</div></TD>
          <TD><StatusBadge label={missing > 0 ? 'غير متوفر بالكمية المطلوبة' : 'متوفر'} tone={missing > 0 ? 'red' : 'green'} /></TD></TR>;
      })}</TBody>
    </ProdTable>
  );
  return (
    <div data-section="production" className="prod-shell production-order-workflow" style={moduleCssVars('production')}>
      {header}{confirmDialog}
      <FormCard title="كمية أمر التصنيع" icon={Factory} subtitle={getLocalizedName(batch.productName || {ar:'منتج'})}>
        <div className="prod-toolbar">
          <Field label="الكمية المخططة — معاينة الاحتياجات" htmlFor="plan-quantity">
            <NumberField id="plan-quantity" value={planQuantity} onChange={setPlanQuantity} />
          </Field>
          <StatusBadge status={batch.status} />
          {availability && <span>حجم الخلطة: {formatNumber(Number(availability.batchQuantity),4)} {availability.unit}</span>}
        </div>
        <p className="prod-toolbar-note">تتغير احتياجات الخامات والتغليف تلقائيًا مع الكمية مع الحفاظ على نسب التركيبة. هذه معاينة فقط؛ لتغيير كمية الأمر المحفوظة استخدم «تعديل».</p>
      </FormCard>
      <div className="prod-toolbar" role="tablist" aria-label="مراحل أمر التصنيع" style={{marginBlock:'1rem'}}>
        <Button role="tab" aria-selected={step === 'raw_material'} variant={step === 'raw_material' ? 'primary' : 'outline'} onClick={()=>setStep('raw_material')}>١ · الخامات والتركيبة</Button>
        <Button role="tab" aria-selected={step === 'packaging'} variant={step === 'packaging' ? 'primary' : 'outline'} onClick={()=>setStep('packaging')}>٢ · التعبئة والتغليف</Button>
      </div>
      <FormCard title={step === 'raw_material' ? 'جدول خامات التركيبة' : 'جدول التعبئة والتغليف'} icon={step === 'raw_material' ? Beaker : Package}>
        {planBusy ? <p role="status">جاري حساب الكميات وفحص المخزون…</p> : planError ? <div role="alert">{planError}</div> : !availability ? <p>أدخل كمية أكبر من صفر لعرض الاحتياجات.</p> : <>
          <div className="prod-toolbar">
            <span>{availability.formulaName}</span>
            <Button variant={missingLines.length ? 'danger' : 'outline'} onClick={()=>setShortageOpen(true)} disabled={!missingLines.length}>بيان النواقص ({missingLines.length})</Button>
          </div>
          {displayLines.length ? renderMaterials(displayLines) : <ProdEmpty icon={<Package size={24}/>} title={step === 'packaging' ? 'لا توجد عبوات مرتبطة بهذا المنتج' : 'لا توجد خامات مرتبطة بهذه التركيبة'} hint="راجع إعداد المنتج والتركيبة؛ لا تُحسب أصناف غير مسجلة تلقائيًا." />}
          {step === 'raw_material' && <div className="prod-toolbar"><Button variant="primary" onClick={()=>setStep('packaging')}>التالي: التعبئة والتغليف</Button></div>}
        </>}
      </FormCard>
      <Modal isOpen={shortageOpen} onClose={()=>setShortageOpen(false)} title={step === 'raw_material' ? 'بيان نواقص الخامات' : 'بيان نواقص التعبئة والتغليف'} size="full" icon={AlertTriangle}>
        <p>{batch.batchNumber} · الكمية {formatNumber(Number(planQuantity))}</p>
        {renderMaterials(missingLines,true)}
        <ButtonLink variant="primary" href={`/print/production-shortage/${id}?quantity=${encodeURIComponent(planQuantity)}&kind=${step}`} target="_blank"><Printer size={16}/>طباعة البيان</ButtonLink>
      </Modal>
      <details style={{marginTop:'1rem'}}><summary>التنفيذ والجودة — بدء التصنيع وتحديث الأمر</summary>
        <FormCard title="تحديث التنفيذ" icon={CheckCircle2}>
          <form onSubmit={save} className="form-grid-2">
            <Field label="الحالة" htmlFor="status">
              <Select
                options={[
                  { value: 'draft', label: 'مسودة' },
                  { value: 'awaiting_stock', label: 'بانتظار المخزون' },
                  { value: 'planned', label: 'مخطط' },
                  { value: 'shortage', label: 'ناقص مواد' },
                  { value: 'ready', label: 'جاهز' },
                  { value: 'approved', label: 'معتمد' },
                  { value: 'in_progress', label: 'جاري التصنيع' },
                  { value: 'paused', label: 'متوقف' },
                  { value: 'quality_check', label: 'فحص الجودة' },
                  { value: 'completed', label: 'مكتمل' },
                  { value: 'cancelled', label: 'ملغي' },
                ]}
                value={status}
                onChange={setStatus}
              />
            </Field>
            <Field label="الكمية الفعلية" htmlFor="actualQuantity">
              <NumberField id="actualQuantity" value={actualQuantity} onChange={setActualQuantity} />
            </Field>
            <Field label="الهالك" htmlFor="wastage">
              <NumberField id="wastage" value={wastage} onChange={setWastage} />
            </Field>
            <Field label="سبب الهالك" htmlFor="wastageReason">
              <TextField bare id="wastageReason" value={wastageReason} onChange={setWastageReason} />
            </Field>
            <Field label="إجمالي التكلفة" htmlFor="totalCost">
              <MeasureField
                value={totalCost}
                onChange={setTotalCost}
                badge="currency"
                placeholder="0.00"
              />
            </Field>
            <Field label="تكلفة الوحدة" htmlFor="costPerUnit">
              <MeasureField
                value={costPerUnit}
                onChange={setCostPerUnit}
                badge="currency"
                placeholder="0.00"
              />
            </Field>
            <Field label="ملاحظات الجودة" htmlFor="qualityNotes">
              <Textarea bare id="qualityNotes" className="min-h-[var(--p-px-80)]" value={qualityNotes} onChange={setQualityNotes} />
            </Field>
            <div className="text-xs font-bold text-[color:var(--c-amber-700)]">
              عند اختيار «مكتمل» تُضاف الكمية الفعلية إلى مخزون المنتج مرة واحدة.
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" bare type="button" onClick={checkAvailability} disabled={saving}>
                فحص النواقص
              </Button>
              <Button variant="outline"
                bare
                type="button"
                
                onClick={startBatch}
                disabled={saving || ['in_progress', 'paused', 'quality_check', 'completed', 'cancelled'].includes(batch.status)}
              >
                بدء التصنيع (حجز)
              </Button>
              <Button variant="primary"
                bare
                type="button"
                
                onClick={completeBatch}
                disabled={saving || batch.status === 'completed' || batch.status === 'cancelled'}
              >
                إتمام (استهلاك)
              </Button>
              <Button variant="secondary"
                bare
                type="button"
                
                onClick={pauseBatch}
                disabled={saving || batch.status !== 'in_progress'}
              >
                إيقاف مؤقت
              </Button>
              <Button variant="secondary"
                bare
                type="button"
                
                onClick={resumeBatch}
                disabled={saving || batch.status !== 'paused'}
              >
                استئناف
              </Button>
              <Button variant="danger" bare type="button" onClick={cancelBatch} disabled={saving || batch.status === 'cancelled'}>
                إلغاء
              </Button>
            </div>
            <FormFooter align="start">
              <Button variant="primary" bare type="submit" disabled={saving}>
                {saving ? 'جاري الحفظ...' : 'حفظ التحديث'}
              </Button>
            </FormFooter>
          </form>
        </FormCard>
      </details>
    </div>
  );
}
