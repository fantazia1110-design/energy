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

  const load = async () => {
    try {
      const res = await fetch(`/api/production-batches/${id}`, { cache: 'no-store' });
      const json = await res.json();
      if (json?.success && json.data) {
        const b: BatchData = json.data;
        setBatch(b);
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
  const checkAvailability = async () => {
    try {
      const res = await fetch(`/api/production-batches/${id}/availability`, { cache: 'no-store' });
      const json = await res.json();
      if (json?.success) {
        setShortage(json.data as AvailabilityData);
        if (json.data?.shortages?.length) {
          toast.warning('نواقص', `يوجد ${json.data.shortages.length} صنف ناقص`);
        } else {
          toast.success('توفر', 'جميع المواد متوفرة');
        }
      } else {
        toast.error('فشل الفحص', json?.error || 'حدث خطأ');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    }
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

  return (
    <div data-section="production" className="prod-shell" style={moduleCssVars('production')}>
      {header}
      {confirmDialog}

      <ProdSummary
        image={availability?.productImage}
        title={getLocalizedName(batch.productName || { ar: 'منتج' })}
        subtitle={
          <>
            <span className="prod-chip">
              أمر <b>{batch.batchNumber}</b>
            </span>
            {batch.formulaSnapshot?.formulaName ? (
              <span className="prod-chip">
                تركيبة <b>{batch.formulaSnapshot.formulaName}</b>
              </span>
            ) : null}
            {batch.productCode ? (
              <span className="prod-chip" dir="ltr">
                {batch.productCode}
              </span>
            ) : null}
            <StatusBadge status={batch.status} />
            {availability ? (
              <StatusBadge
                label={
                  availability.status === 'ready'
                    ? 'كل المكوّنات متوفرة'
                    : `${availability.shortages.length} صنف ناقص`
                }
                tone={availability.status === 'ready' ? 'green' : 'red'}
              />
            ) : null}
          </>
        }
        facts={summaryFacts}
      />

      <FormCard title="بيانات الأمر" icon={Factory}>
        <dl className="prod-dl">
          <div className="prod-dl-item">
            <dt className="prod-dl-label">المنتج</dt>
            <dd className="prod-dl-value">{getLocalizedName(batch.productName || { ar: 'منتج' })}</dd>
          </div>
          <div className="prod-dl-item">
            <dt className="prod-dl-label">الكود</dt>
            <dd className="prod-dl-value font-mono" dir="ltr">
              {batch.productCode || '—'}
            </dd>
          </div>
          <div className="prod-dl-item">
            <dt className="prod-dl-label">المخزون الحالي للمنتج</dt>
            <dd className="prod-dl-value">{formatNumber(Number(batch.productStock) || 0)}</dd>
          </div>
          <div className="prod-dl-item">
            <dt className="prod-dl-label">البدء المخطط</dt>
            <dd className="prod-dl-value">
              {batch.plannedStartDate ? formatDate(batch.plannedStartDate) : '—'}
            </dd>
          </div>
          <div className="prod-dl-item">
            <dt className="prod-dl-label">الانتهاء المخطط</dt>
            <dd className="prod-dl-value">
              {batch.plannedEndDate ? formatDate(batch.plannedEndDate) : '—'}
            </dd>
          </div>
          <div className="prod-dl-item">
            <dt className="prod-dl-label">البدء الفعلي</dt>
            <dd className="prod-dl-value">
              {batch.actualStartDate ? formatDate(batch.actualStartDate) : '—'}
            </dd>
          </div>
          <div className="prod-dl-item">
            <dt className="prod-dl-label">الانتهاء الفعلي</dt>
            <dd className="prod-dl-value">
              {batch.actualEndDate ? formatDate(batch.actualEndDate) : '—'}
            </dd>
          </div>
          <div className="prod-dl-item prod-dl-wide">
            <dt className="prod-dl-label">ملاحظات</dt>
            <dd className="prod-dl-value whitespace-pre-wrap">{batch.notes || '—'}</dd>
          </div>
        </dl>
      </FormCard>

      {/* ===== بيان الخامات والعبوات + فحص التوفر ===== */}
      <FormCard
        title="بيان الخامات والعبوات"
        subtitle="المطلوب مقابل المتاح في المخزن — والنواقص الجاهزة للشراء"
        icon={Gauge}
        className="mt-5"
      >
        <div className="prod-toolbar">
          <Button variant="primary" bare type="button" onClick={checkAvailability} disabled={saving}>
            <RefreshCw size={16} />
            {availability ? 'إعادة الفحص' : 'فحص التوفر'}
          </Button>
          <Button variant="outline"
            bare
            type="button"
            
            onClick={createSuggestedOrders}
            disabled={saving || !availability || availability.shortages.length === 0}
            title="تحويل كل صنف ناقص إلى أمر شراء مسودة عند مورده"
          >
            <ShoppingCart size={16} />
            طلب شراء مقترح
          </Button>
          <a
            href={`/print/production-shortage/${id}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline pdtl-auto-1"
            
          >
            <Printer size={16} />
            طباعة النواقص
          </a>
          <span className="prod-toolbar-note">
            {availability ? (
              <>
                آخر فحص: {availability.requirements.length} صنف — التكلفة التقديرية{' '}
                <MoneyAmount plain value={Number(availability.totalCost) || 0} />
              </>
            ) : (
              'ابدأ بفحص التوفر لبناء بيان الخامات والعبوات'
            )}
          </span>
        </div>
        {!availability ? (
          <ProdEmpty
            icon={<Gauge size={26} />}
            title="لم يُفحص التوفر بعد"
            hint="اضغط «فحص التوفر» لعرض بيان الخامات والعبوات: المطلوب، المتاح في كل مستودع، الناقص، ونسبة التغطية."
          />
        ) : (
          <>
            <div className="prod-chips mb-4">
              <span className="prod-chip">
                المنتج: <b>{availability.productName}</b>
              </span>
              <span className="prod-chip">
                التركيبة: <b>{availability.formulaName}</b>
              </span>
              <span className="prod-chip">
                حجم الدفعة: <b>{formatNumber(batchSize)} {unitSymbol}</b>
              </span>
              {availability.shortages.length + surplusCount === 0 ? (
                <span className="prod-chip" data-tone="success">
                  كل المكوّنات متوفرة
                </span>
              ) : (
                <>
                  {availability.shortages.length > 0 ? (
                    <span className="prod-chip" data-tone="danger">
                      نواقص: <b><CountText value={availability.shortages.length} /></b>
                    </span>
                  ) : null}
                  {surplusCount > 0 ? (
                    <span className="prod-chip" data-tone="success">
                      فائض: <b>{surplusCount}</b>
                    </span>
                  ) : null}
                </>
              )}
            </div>

            {rawLines.length > 0 ? (
              <ProdBlock
                title="الخامات"
                count={rawLines.length}
                icon={<Beaker size={15} />}
                note={rawShortageCount > 0 ? `${rawShortageCount} صنف ناقص` : 'كل الخامات متوفرة'}
              >
                <ProdTable minWidth={980} label="بيان الخامات والتوفر">
                  <THead>
                    <TR>
                      <TH className="rm-col-text">المادة الخام</TH>
                      <TH>المطلوب</TH>
                      <TH>المتاح</TH>
                      <TH>الفائض</TH>
                      <TH>الناقص</TH>
                      <TH>التغطية</TH>
                      <TH>الحالة</TH>
                      <TH>التكلفة</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {rawLines.map((line) => {
                      const required = Number(line.requiredQty) || 0;
                      const available = Number(line.available) || 0;
                      const shortageQty = Math.max(0, required - available);
                      const surplusQty = Number(line.surplusQty) || 0;
                      return (
                        <TR key={`raw-${line.id}`}>
                          <TD className="rm-col-text">
                            <ProdItem name={line.name} code={line.code} image={line.image} />
                          </TD>
                          <TD>
                            <span className="prod-num">{formatNumber(required)}</span>
                            {line.unit ? <div className="prod-item-meta">{line.unit}</div> : null}
                          </TD>
                          <TD>
                            <span className="prod-num">{formatNumber(available)}</span>
                            <ProdWarehouseChips stocks={line.warehouseStocks} format={formatNumber} />
                          </TD>
                          <TD>
                            {surplusQty > 0 ? (
                              <span className="prod-num text-[color:var(--c-emerald-700)]">{formatNumber(surplusQty)}</span>
                            ) : (
                              <span className="prod-empty-cell">—</span>
                            )}
                          </TD>
                          <TD>
                            {shortageQty > 0 ? (
                              <span className="prod-num text-[color:var(--c-red-600)]">{formatNumber(shortageQty)}</span>
                            ) : (
                              <span className="prod-empty-cell">—</span>
                            )}
                          </TD>
                          <TD>
                            <ProdCoverage required={required} available={available} />
                          </TD>
                          <TD>
                            {line.sufficient !== false ? (
                              <RMStatusPill bg={PDTL_COLORS.green600} border={PDTL_COLORS.green700}>
                                متوفر
                              </RMStatusPill>
                            ) : line.optional ? (
                              <RMStatusPill bg={PDTL_COLORS.amber500} border={PDTL_COLORS.amber600}>
                                اختياري
                              </RMStatusPill>
                            ) : (
                              <RMStatusPill bg={PDTL_COLORS.red600} border={PDTL_COLORS.red700}>
                                ناقص
                              </RMStatusPill>
                            )}
                          </TD>
                          <TD>
                            <MoneyAmount plain value={line.cost ?? 0} />
                          </TD>
                        </TR>
                      );
                    })}
                  </TBody>
                </ProdTable>
              </ProdBlock>
            ) : null}

            {pkgLines.length > 0 ? (
              <ProdBlock
                title="العبوات"
                count={pkgLines.length}
                icon={<Package size={15} />}
                note={
                  packShortageCount > 0
                    ? `${packShortageCount} عبوة ناقصة · حدّد حالة كل عبوة`
                    : 'حدّد حالة كل عبوة: مستخدمة · محجوزة · مستبعدة'
                }
              >
                <ProdTable minWidth={880} label="بيان العبوات والتوفر">
                  <THead>
                    <TR>
                      <TH className="rm-col-text">العبوة</TH>
                      <TH>المطلوب</TH>
                      <TH>المتاح</TH>
                      <TH>الناقص</TH>
                      <TH>التغطية</TH>
                      <TH>الحالة في الدفعة</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {pkgLines.map((line) => {
                      const required = Number(line.requiredQty) || 0;
                      const available = Number(line.available) || 0;
                      const shortageQty = Math.max(0, required - available);
                      const state = packStateOf(line.id);
                      const meta = [
                        line.capacity && Number(line.capacity) > 0
                          ? `${formatNumber(Number(line.capacity))}${
                              line.capacityUnit ? ` ${line.capacityUnit}` : ''
                            }`
                          : '',
                        line.material || '',
                        line.dimensions || '',
                      ]
                        .filter(Boolean)
                        .join(' · ');
                      return (
                        <TR key={`pkg-${line.id}`}  className="pdtl-auto-2" style={{ ['--pdtl-dyn-1' as string]: state === 'excluded' ? 0.72 : 1 }}>
                          <TD className="rm-col-text">
                            <ProdItem name={line.name} code={line.code} image={line.image} meta={meta} />
                          </TD>
                          <TD>
                            <span className="prod-num">{formatNumber(required)}</span>
                            {line.unit ? <div className="prod-item-meta">{line.unit}</div> : null}
                          </TD>
                          <TD>
                            <span className="prod-num">{formatNumber(available)}</span>
                          </TD>
                          <TD>
                            {shortageQty > 0 ? (
                              <span className="prod-num text-[color:var(--c-red-600)]">{formatNumber(shortageQty)}</span>
                            ) : (
                              <span className="prod-empty-cell">—</span>
                            )}
                          </TD>
                          <TD>
                            <ProdCoverage required={required} available={available} />
                          </TD>
                          <TD>
                            <PackStateControl
                              value={state}
                              onChange={(next) => void setPackagingState(line.id, next)}
                              disabled={saving}
                            />
                          </TD>
                        </TR>
                      );
                    })}
                  </TBody>
                </ProdTable>
              </ProdBlock>
            ) : null}

            {availability.shortages.length > 0 ? (
              <ProdAlert
                tone="danger"
                icon={<AlertTriangle size={18} />}
                actions={
                  <>
                    <a
                      href={`/print/production-shortage/${id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-outline pdtl-auto-1"
                      
                    >
                      <Printer size={15} />
                      طباعة كشف النواقص
                    </a>
                    <Button variant="primary"
                      bare
                      type="button"
                      
                      onClick={createSuggestedOrders}
                      disabled={saving}
                    >
                      <ShoppingCart size={15} />
                      أنشئ طلب شراء لكل مورد
                    </Button>
                  </>
                }
              >
                <div>لا يمكن بدء التصنيع قبل توفير النواقص الآتية:</div>
                <ul  className="pdtl-auto-3">
                  {availability.shortages.map((shortageLine) => (
                    <li key={`${shortageLine.kind}-${shortageLine.id}`}>
                      {shortageLine.name} — ناقص{' '}
                      <b>
                        {formatNumber(
                          Math.max(0, Number(shortageLine.requiredQty) - Number(shortageLine.available))
                        )}
                      </b>{' '}
                      {shortageLine.unit || ''}
                    </li>
                  ))}
                </ul>
              </ProdAlert>
            ) : (
              <ProdAlert tone="success" icon={<CheckCircle2 size={18} />}>
                كل الخامات والعبوات متوفرة — يمكن بدء التصنيع ثم إتمامه.
              </ProdAlert>
            )}
          </>
        )}
      </FormCard>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-5 items-start">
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

        <FormCard
          title="خطة المواد المحفوظة"
          subtitle="لقطة وقت البدء — مرجع للمراجعة"
          icon={Layers}
          className="lg:col-span-2"
        >
          {snapshotRequirements.length > 0 ? (
            <>
              <div className="prod-chips mb-4">
                <span className="prod-chip">
                  التركيبة: <b>{batch.formulaSnapshot?.formulaName || '—'}</b>
                </span>
                <span className="prod-chip">
                  كمية الدفعة: <b>{formatNumber(Number(batch.formulaSnapshot?.batchQuantity) || 0)}</b>
                  {batch.formulaSnapshot?.unit ? ` ${batch.formulaSnapshot.unit}` : ''}
                </span>
                <span className="prod-chip">
                  معامل التحجيم: <b>{formatNumber(Number(batch.formulaSnapshot?.scale) || 0)}</b>
                </span>
                <span className="prod-chip">
                  أصناف: <b><CountText value={snapshotRequirements.length} /></b>
                </span>
              </div>
              <ProdTable minWidth={720} label="لقطة خطة المواد">
                <THead>
                  <TR>
                    <TH className="rm-col-text">المكوّن</TH>
                    <TH>النوع</TH>
                    <TH>الكمية</TH>
                    <TH>سعر الوحدة</TH>
                    <TH>التكلفة</TH>
                  </TR>
                </THead>
                <TBody>
                  {snapshotRequirements.map((line) => (
                    <TR key={`snapshot-${line.kind}-${line.id}`}>
                      <TD className="rm-col-text">
                        <ProdItem name={line.name} />
                      </TD>
                      <TD>{line.kind === 'raw_material' ? 'مادة خام' : 'تعبئة'}</TD>
                      <TD>
                        <span className="prod-num">{formatNumber(Number(line.requiredQty) || 0)}</span>
                      </TD>
                      <TD>
                        <MoneyAmount plain value={line.unitPrice ?? 0} />
                      </TD>
                      <TD>
                        <MoneyAmount plain value={line.cost ?? 0} />
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </ProdTable>
            </>
          ) : (
            <ProdEmpty
              icon={<Layers size={24} />}
              title="لم تُحسب خطة المواد بعد"
              hint="تُحفظ اللقطة تلقائياً عند إنشاء الأمر أو عند بدء/إتمام التصنيع."
            />
          )}
        </FormCard>
      </div>
    </div>
  );
}
