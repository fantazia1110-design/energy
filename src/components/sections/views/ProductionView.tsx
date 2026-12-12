'use client';
import TableAction from '@/design/primitives/table/TableAction';
import { detailSurface } from '@/lib/detail-surface';
import { useRouter } from 'next/navigation';
import { ButtonLink } from '@/design/primitives/Button';
import { BlockRenderer } from '@/design/blocks';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Select from '@/design/primitives/field/Select';
import { Checkbox, FileInput } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { TR } from '@/design/primitives/Table';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import Modal from '@/design/primitives/overlay/Modal';
import { useToast } from '@/design/primitives/feedback/Toast';
import { useConfirm } from '@/design/primitives/Overlay';
import { useAllUnits } from '@/lib/units';
import { StatCard as StatCard } from '@/design/primitives/Card';
import ListPageTemplate from '@/components/templates/ListPageTemplate';
import {
  Factory,
  Play,
  CheckCircle,
  Eye,
  Edit,
  CheckSquare,
  X,
  AlertTriangle,
} from 'lucide-react';
import { t, getLocalizedName } from '@/lib/localization';
import { downloadJson } from '@/lib/download-file';
import { formatCurrency, formatNumber, formatDigits, formatDate } from '@/lib/utils';
import { RMStatusPill } from '@/design/primitives/Badge';
import { RMMoney } from '@/design/primitives/Text';
import { CurrencyBadge as CurrencyBadge } from '@/design/primitives/Badge';
import { UnitBadge as UnitBadge } from '@/design/primitives/UnitBadge';
import { useSectionList } from '@/lib/use-section-list';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import { PRODUCTION_COLORS } from '@/design/palette/screens/production';
import type { SectionId } from '@/config/sections';
import Stable from '@/design/primitives/StableSpan';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { FilterRow } from '@/design/primitives/FilterBar';

interface ProductionBatch {
  id: string;
  batchNumber: string;
  product: { ar: string };
  formulaVersion: string;
  productCode?: string;
  plannedQuantity: string;
  actualQuantity?: string;
  unit: string;
  wastage?: string;
  status:
    | 'draft'
    | 'awaiting_stock'
    | 'planned'
    | 'shortage'
    | 'ready'
    | 'approved'
    | 'in_progress'
    | 'paused'
    | 'quality_check'
    | 'completed'
    | 'cancelled';
  plannedStartDate?: string;
  actualStartDate?: string;
  actualEndDate?: string;
  totalCost: string;
  costPerUnit: string;
  assignedTo?: string;
}

/** يحول صف قاعدة البيانات إلى شكل عرض الصفحة */
function mapApiBatch(b: Record<string, unknown>): ProductionBatch {
  return {
    id: String(b.id),
    batchNumber: (b.batchNumber as string) || '',
    product: { ar: (typeof b.productName === 'string' ? b.productName : getLocalizedName(b.productName as {ar:string})) || 'منتج بدون اسم' },
    productCode: String(b.productCode || ''),
    formulaVersion: b.formulaVersion == null ? '' : String(b.formulaVersion),
    plannedQuantity: (b.plannedQuantity as string) || '0',
    actualQuantity: b.actualQuantity == null || b.actualQuantity === '' ? undefined : String(b.actualQuantity),
    unit: String(b.unitSymbol || b.unit || 'وحدة'),
    wastage: (b.wastage as string) || undefined,
    status: (b.status as ProductionBatch['status']) || 'draft',
    plannedStartDate: (b.plannedStartDate as string) || undefined,
    actualStartDate: (b.actualStartDate as string) || undefined,
    actualEndDate: (b.actualEndDate as string) || undefined,
    totalCost: (b.totalCost as string) || '0',
    costPerUnit: (b.costPerUnit as string) || '0',
  };
}

/**
 * شارة حالة التصنيع — من الملف الموحد rm-table (نفس StatusBadge في الخامات).
 */
function ProductionStatusBadge({ status }: { status: ProductionBatch['status'] | string }) {
  const palette: Record<string, { bg: string; border: string; label: string }> = {
    draft: { bg: PRODUCTION_COLORS.slate500, border: PRODUCTION_COLORS.slate600, label: 'مسودة' },
    awaiting_stock: { bg: PRODUCTION_COLORS.cyan600, border: PRODUCTION_COLORS.cyan700, label: 'بانتظار المخزون' },
    planned: { bg: PRODUCTION_COLORS.indigo500, border: PRODUCTION_COLORS.indigo700, label: 'مخطط' },
    shortage: { bg: PRODUCTION_COLORS.red600, border: PRODUCTION_COLORS.red700, label: 'ناقص مواد' },
    ready: { bg: PRODUCTION_COLORS.teal600, border: PRODUCTION_COLORS.teal700, label: 'جاهز' },
    approved: { bg: PRODUCTION_COLORS.violet600, border: PRODUCTION_COLORS.violet700, label: 'معتمد' },
    in_progress: { bg: PRODUCTION_COLORS.orange600, border: PRODUCTION_COLORS.orange700, label: 'جاري التصنيع' },
    paused: { bg: PRODUCTION_COLORS.slate600, border: PRODUCTION_COLORS.slate700, label: 'متوقف' },
    quality_check: { bg: PRODUCTION_COLORS.blue600, border: PRODUCTION_COLORS.blue700, label: 'فحص الجودة' },
    completed: { bg: PRODUCTION_COLORS.green600, border: PRODUCTION_COLORS.green700, label: 'مكتمل' },
    cancelled: { bg: PRODUCTION_COLORS.red900, border: PRODUCTION_COLORS.red950, label: 'ملغي' },
  };
  const active = palette[status] || { bg: PRODUCTION_COLORS.slate500, border: PRODUCTION_COLORS.slate600, label: status };
  return (
    <RMStatusPill bg={active.bg} border={active.border}>
      {active.label}
    </RMStatusPill>
  );
}

/**
 * صفحة التصنيع - تعمل داخل نطاق أي قسم
 * عند توفر sectionId تجلب البيانات الخاصة بذلك القسم من قاعدة البيانات
 */
export default function ProductionView({ sectionId }: { sectionId?: SectionId }) {
  const router = useRouter();
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const { data: fetchedBatches, loading, usingFallback, refresh } = useSectionList<Record<string, unknown>>(
    '/api/production-batches',
    sectionId
  );

  // طلبيات مستوردة محلياً (وضع عدم توفر قاعدة البيانات)
  const [localBatches, setLocalBatches] = useState<ProductionBatch[]>([]);

  const batches = useMemo<ProductionBatch[]>(() => {
    const base = fetchedBatches.map(mapApiBatch);
    return localBatches.length > 0 ? [...localBatches, ...base] : base;
  }, [fetchedBatches, localBatches]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const { symbols: unitSymbols } = useAllUnits();
  const [unitFilter, setUnitFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('date-desc');
  const [showFilters, setShowFilters] = useState(false);
  const [showStats, setShowStats] = useState(false);

  // الحذف الجماعي
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkDeleteModal, setBulkDeleteModal] = useState(false);
  const { success, error } = useToast();
  const { confirm, confirmDialog } = useConfirm();

  // إحصائيات
  const activeBatches = batches.filter((b) => !deletedIds.has(b.id));
  const totalBatches = activeBatches.length;
  const inProgress = activeBatches.filter((b) => b.status === 'in_progress').length;
  const paused = activeBatches.filter((b) => b.status === 'paused').length;
  const shortages = activeBatches.filter((b) => b.status === 'shortage').length;
  const readyCount = activeBatches.filter((b) => b.status === 'ready' || b.status === 'approved').length;
  const completed = activeBatches.filter((b) => b.status === 'completed').length;
  const totalProduced = activeBatches
    .filter((b) => b.status === 'completed')
    .reduce((sum, b) => sum + parseFloat(b.actualQuantity || '0'), 0);
  const totalCostSum = activeBatches.reduce((sum, b) => sum + (parseFloat(b.totalCost || '0') || 0), 0);
  const totalWastage = activeBatches.reduce((sum, b) => sum + (parseFloat(b.wastage || '0') || 0), 0);
  const completionRate = totalBatches > 0 ? (completed / totalBatches) * 100 : 0;

  /** بدء التصنيع من القائمة (حجز المواد) */
  const handleStart = async (id: string) => {
    try {
      const res = await fetch(`/api/production-batches/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start' }),
      });
      const json = await res.json();
      if (json?.success) {
        success('تم البدء', json.message || 'تم بدء التصنيع وحجز المواد');
        refresh();
      } else {
        error('فشل البدء', json?.error || 'تعذر بدء التصنيع');
      }
    } catch {
      error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    }
  };

  /** إنهاء التصنيع من القائمة (استهلاك مرة واحدة + إضافة المنتج) */
  const handleComplete = async (id: string) => {
    if (!(await confirm({ title: 'إتمام التصنيع', message: 'إتمام التصنيع واستهلاك المواد؟ لا يمكن التراجع.', confirmLabel: 'إتمام التصنيع', tone: 'warning' }))) return;
    try {
      const res = await fetch(`/api/production-batches/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'complete' }),
      });
      const json = await res.json();
      if (json?.success) {
        success('تم الإكمال', json.message || 'تم إكمال الدفعة واستهلاك المواد');
        refresh();
      } else {
        error('فشل الإكمال', json?.error || 'تعذر إكمال التصنيع');
      }
    } catch {
      error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    }
  };

  // فلترة الطلبيات
  const filteredBatches = activeBatches.filter((batch) => {
    if (statusFilter && batch.status !== statusFilter) return false;
    if (unitFilter && batch.unit !== unitFilter) return false;
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      batch.batchNumber.toLowerCase().includes(query) ||
      batch.product.ar.includes(query)
    );
  }).sort((a, b) => {
    const nameA = a.product.ar.toLowerCase();
    const nameB = b.product.ar.toLowerCase();
    const qtyA = parseFloat(a.plannedQuantity || '0') || 0;
    const qtyB = parseFloat(b.plannedQuantity || '0') || 0;
    const dateA = a.plannedStartDate || '';
    const dateB = b.plannedStartDate || '';
    switch (sortBy) {
      case 'name-asc': return nameA.localeCompare(nameB);
      case 'name-desc': return nameB.localeCompare(nameA);
      case 'code': return a.batchNumber.localeCompare(b.batchNumber);
      case 'status': return a.status.localeCompare(b.status) || nameA.localeCompare(nameB);
      case 'qty-asc': return qtyA - qtyB;
      case 'qty-desc': return qtyB - qtyA;
      case 'date-asc': return dateA.localeCompare(dateB);
      case 'date-desc': return dateB.localeCompare(dateA);
      default: return 0;
    }
  });

  // معالجات التحديد
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectAllVisible = () => {
    const allSelected = filteredBatches.length > 0 && filteredBatches.every((b) => selectedIds.has(b.id));
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredBatches.map((b) => b.id)));
    }
  };

  const handleBulkDelete = () => {
    setDeletedIds((prev) => {
      const next = new Set(prev);
      selectedIds.forEach((id) => next.add(id));
      return next;
    });
    setSelectedIds(new Set());
    setSelectionMode(false);
    setBulkDeleteModal(false);
    success('تم الحذف بنجاح', `تم حذف ${selectedIds.size} طلبية`);
  };

  const selectedCount = selectedIds.size;

  // استيراد / تصدير الطلبيات (JSON)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleExport = () => {
    const list: unknown[] = fetchedBatches;
    downloadJson(list, 'production-batches.json');
    success('التصنيع', `تم تصدير ${list.length} طلبية إلى ملف JSON`);
  };
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const data = JSON.parse(String(reader.result));
        const items: Record<string, unknown>[] = Array.isArray(data) ? data : [data];
        if (items.length === 0) throw new Error('empty');

        // وضع العرض التجريبي (بدون قاعدة بيانات) — دمج محلي في القائمة
        if (usingFallback) {
          const mapped: ProductionBatch[] = items.map((raw, i) => ({
            id: raw.id ? String(raw.id) : `imp-${Date.now()}-${i}`,
            batchNumber: (raw.batchNumber as string) || `IMP-${String(i + 1).padStart(3, '0')}`,
            product: typeof raw.product === 'object' && raw.product
              ? (raw.product as ProductionBatch['product'])
              : { ar: (raw.productName as string) || (raw.product as string) || 'منتج مستورد' },
            formulaVersion: (raw.formulaVersion as string) || '',
            plannedQuantity: String(raw.plannedQuantity ?? '0'),
            actualQuantity: raw.actualQuantity ? String(raw.actualQuantity) : undefined,
            unit: (raw.unit as string) || 'وحدة',
            status: (raw.status as ProductionBatch['status']) || 'planned',
            plannedStartDate: raw.plannedStartDate ? String(raw.plannedStartDate) : undefined,
            totalCost: String(raw.totalCost ?? '0'),
            costPerUnit: String(raw.costPerUnit ?? '0'),
          }));
          setLocalBatches((prev) => [...mapped, ...prev]);
          success('التصنيع', `تم استيراد ${mapped.length} طلبية بنجاح`);
          return;
        }

        // وضع قاعدة البيانات — إنشاء كل طلبية عبر الـ API
        let ok = 0;
        let failed = 0;
        for (const it of items) {
          const body: Record<string, unknown> = {
            productId: it.productId,
            plannedQuantity: it.plannedQuantity,
            plannedStartDate: it.plannedStartDate,
            plannedEndDate: it.plannedEndDate,
            notes: it.notes,
            section: it.section || sectionId,
          };
          if (!body.productId || !body.plannedQuantity || !body.section) {
            failed++;
            continue;
          }
          try {
            const res = await fetch('/api/production-batches', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(body),
            });
            const json = await res.json();
            if (json.success) ok++;
            else failed++;
          } catch {
            failed++;
          }
        }
        if (ok > 0) refresh();
        if (ok > 0) {
          success('التصنيع', `تم استيراد ${ok} طلبية${failed ? ` — تعذّر ${failed}` : ''}`);
        } else {
          error('فشل الاستيراد', 'الملف لا يحتوي على طلبية صالحة (يحتاج productId والكمية والقسم)');
        }
      } catch {
        error('فشل الاستيراد', 'تأكد أنه ملف JSON صالح');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

const columns = [
    ...(selectionMode
      ? [
          {
            key: 'select',
            header: (
              <Checkbox
                bare
                checked={filteredBatches.length > 0 && filteredBatches.every((b) => selectedIds.has(b.id))}
                onChange={selectAllVisible}
                title="تحديد الكل"
              />
            ),
render: (item: ProductionBatch) => (
              <Checkbox
                bare
                checked={selectedIds.has(item.id)}
                onChange={() => toggleSelect(item.id)}
                title={selectedIds.has(item.id) ? 'إلغاء التحديد' : 'تحديد'}
              />
            ),
            className: 'w-12 text-center',
          },
        ]
      : []),

    {
      key:'batchNumber', header:'رقم الطلبية', className:'prod-col-batch',
      render:(item:ProductionBatch)=>(
        <div className="prod-cell prod-identity">
          <span className="prod-eyebrow"><Factory size={14} aria-hidden="true" />طلبية تصنيع</span>
          <Link href={`${base}/production/${item.id}`} className="prod-batch-code" dir="ltr">{formatDigits(item.batchNumber) || 'غير مسجل'}</Link>
        </div>
      ),
    },
    {
      key:'product', header:'المنتج والتركيبة', className:'prod-col-product',
      render:(item:ProductionBatch)=>(
        <div className="prod-cell prod-product">
          <strong>{item.product.ar}</strong>
          {item.productCode && <span className="prod-product-code" dir="ltr">{item.productCode}</span>}
          <span className={`prod-version ${item.formulaVersion ? '' : 'is-unset'}`}>
            {item.formulaVersion ? `إصدار التركيبة: ${formatNumber(item.formulaVersion,0)}` : 'إصدار التركيبة غير محدد'}
          </span>
        </div>
      ),
    },
    {
      key:'quantity',header:'الكميات والفاقد',className:'prod-col-quantity',
      render:(item:ProductionBatch)=>{
        const planned=Number(item.plannedQuantity)||0;
        const hasActual=item.actualQuantity!==undefined;
        const actual=Number(item.actualQuantity)||0;
        const waste=Number(item.wastage)||0;
        const ratio=planned>0 ? waste/planned*100 : 0;
        return <div className="prod-cell prod-quantity">
          <div className="prod-qty-pair">
            <div className="prod-measure"><span className="prod-label">المخطط</span><strong dir="ltr">{formatNumber(planned)}</strong><UnitBadge symbol={item.unit} size="xs" /></div>
            <div className="prod-measure"><span className="prod-label">الفعلي</span>{hasActual ? <><strong dir="ltr">{formatNumber(actual)}</strong><UnitBadge symbol={item.unit} size="xs" /></> : <span className="prod-not-recorded">لم يُسجل</span>}</div>
          </div>
          {hasActual && planned>0 && <progress className="prod-output-progress" max={planned} value={Math.min(Math.max(actual,0),planned)} aria-label={`إنجاز ${item.batchNumber}`} />}
          {waste>0 ? <div className="prod-waste"><span>الفاقد · {formatNumber(ratio,1)}٪</span><strong>{formatNumber(waste)}</strong><UnitBadge symbol={item.unit} size="xs" /></div> : <span className="prod-no-waste">بدون فاقد مسجل</span>}
        </div>;
      },
    },
    {
      key:'dates',header:'جدول التنفيذ',className:'prod-col-dates',
      render:(item:ProductionBatch)=>(
        <div className="prod-cell prod-dates">
          {item.plannedStartDate && <div><span>المخطط</span><time dateTime={item.plannedStartDate}>{formatDate(item.plannedStartDate)}</time></div>}
          {item.actualStartDate && <div><span>البدء</span><time dateTime={item.actualStartDate}>{formatDate(item.actualStartDate)}</time></div>}
          {item.actualEndDate && <div className="prod-ended"><span>الانتهاء</span><time dateTime={item.actualEndDate}>{formatDate(item.actualEndDate)}</time></div>}
          {!item.plannedStartDate && !item.actualStartDate && !item.actualEndDate && <span className="prod-not-recorded">لم تحدد مواعيد</span>}
        </div>
      ),
    },
    {
      key:'cost',header:'تكلفة التصنيع',className:'prod-col-cost',
      render:(item:ProductionBatch)=>(
        <div className="prod-cell prod-cost">
          <div className="prod-measure prod-total-cost"><span className="prod-label">الإجمالي</span><MoneyAmount value={item.totalCost} /></div>
          <div className="prod-measure prod-unit-cost"><span className="prod-label">لكل {item.unit}</span><MoneyAmount value={item.costPerUnit} /></div>
        </div>
      ),
    },
    {
      key:'status',header:'حالة الطلبية',className:'prod-col-status',
      render:(item:ProductionBatch)=><ProductionStatusBadge status={item.status} />,
    },
    {
      key:'actions',header:'الإجراءات',className:'rm-col-actions prod-col-actions',
      render:(item:ProductionBatch)=>(
        <div className="table-actions">
          {['draft','planned','awaiting_stock','shortage','ready','approved'].includes(item.status) && <TableAction label="بدء" icon={<Play size={17} />} kind="success" onClick={()=>handleStart(item.id)} />}
          {['in_progress','paused'].includes(item.status) && <TableAction label="إنهاء" icon={<CheckCircle size={17} />} kind="success" onClick={()=>handleComplete(item.id)} />}
          <TableAction label="تعديل" icon={<Edit size={17} />} kind="edit" href={`${base}/production/${item.id}/edit`} />
        </div>
      ),
    },
  ];

  // ألوان القسم - موحدة مع MODULE_COLORS (teal) زي باقي الشاشات
  const sectionColor = PRODUCTION_COLORS.teal600;
  const sectionColorLight = PRODUCTION_COLORS.teal50;

  return (
    <div data-section="production" className="production-workspace" style={moduleCssVars('production')}>
      {confirmDialog}
      <ListPageTemplate
        title={t('production.title')}
        subtitle="إدارة دفعات التصنيع والإنتاج"
        icon={Factory}
        color={sectionColor}
        colorLight={sectionColorLight}
        search={{ value: searchQuery, onChange: setSearchQuery }}
        searchPlaceholder="البحث برقم الطلبية أو اسم المنتج..."
        filtersOpen={showFilters}
        onToggleFilters={() => setShowFilters(!showFilters)}
        selectAction={
          <BlockRenderer
            id="list-selection-actions"
            slot="select"
            variant="standard"
            selectionMode={selectionMode}
            selectedCount={selectedCount}
            color={sectionColor}
            colorLight={sectionColorLight}
            onToggleSelection={() => { setSelectionMode(!selectionMode); setSelectedIds(new Set()); }}
            onBulkDelete={() => setBulkDeleteModal(true)}
            onImport={() => fileInputRef.current?.click()}
            onExport={handleExport}
          />
        }
        importExport={
          <BlockRenderer
            id="list-selection-actions"
            slot="importExport"
            variant="standard"
            selectionMode={selectionMode}
            selectedCount={selectedCount}
            color={sectionColor}
            colorLight={sectionColorLight}
            onToggleSelection={() => { setSelectionMode(!selectionMode); setSelectedIds(new Set()); }}
            onBulkDelete={() => setBulkDeleteModal(true)}
            onImport={() => fileInputRef.current?.click()}
            onExport={handleExport}
          />
        }
        showStats={showStats}
        stats={
          <>
            {[
              { label: 'إجمالي الطلبيات', value: formatNumber(totalBatches), icon: <Factory size={20} /> },
              { label: 'جاري التصنيع', value: formatNumber(inProgress), icon: <Play size={20} /> },
              { label: 'ناقص مواد', value: formatNumber(shortages), icon: <AlertTriangle size={20} /> },
              { label: 'مكتملة', value: formatNumber(completed), icon: <CheckCircle size={20} /> },
            ].map((s, i) => (
              <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} index={i} />
            ))}
          </>
        }
        onToggleStats={() => setShowStats(!showStats)}
        filtersCardClassName="card mb-6"
        filters={
          <FilterRow>
            <Select
              label="الحالة"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-160)]"
              value={statusFilter}
              onChange={(v) => setStatusFilter(v || '')}
              options={[
                { value: '', label: 'الكل' },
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
            />
            <Select
              label="الوحدة"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-160)]"
              value={unitFilter}
              onChange={(v) => setUnitFilter(v || '')}
              options={[
                { value: '', label: 'الكل' },
                ...unitSymbols.map((unit) => ({ value: unit, label: unit })),
                ...(unitFilter && !unitSymbols.includes(unitFilter)
                  ? [{ value: unitFilter, label: unitFilter }]
                  : []),
              ]}
            />
            <Select
              label="ترتيب حسب"
              placeholder="التاريخ (الأحدث)"
              className="flex-1 min-w-[var(--p-px-170)]"
              value={sortBy}
              onChange={(v) => setSortBy(v || 'date-desc')}
              options={[
                { value: 'date-desc', label: 'التاريخ (الأحدث)' },
                { value: 'date-asc', label: 'التاريخ (الأقدم)' },
                { value: 'name-asc', label: 'المنتج (أ-ي)' },
                { value: 'name-desc', label: 'المنتج (ي-أ)' },
                { value: 'code', label: 'رقم الطلبية' },
                { value: 'status', label: 'الحالة' },
                { value: 'qty-asc', label: 'الكمية (الأقل أولًا)' },
                { value: 'qty-desc', label: 'الكمية (الأعلى أولًا)' },
              ]}
            />
            <Button variant="secondary" bare
              className="pv-reset-btn"
              onClick={() => {
                setStatusFilter('');
                setUnitFilter('');
                setSortBy('date-desc');
              }}
            >
              إعادة تعيين
            </Button>
          </FilterRow>
        }
        primary={t('production.add_batch')}
        primaryHref={`${base}/production/new`}
        cardClassName="card rm-table-card"
        tableClassName="production-table"
        columns={columns}
        data={filteredBatches}
        keyExtractor={(item) => item.id}
        isLoading={loading}
        emptyMessage="لا توجد دفعات تصنيع"
        emptyIcon={<Factory />}
        rowWrapper={({ children, item }) => (
          <TR
              {...detailSurface(() => router.push(`${base}/production/${item.id}`))}
            className={`transition-all duration-[var(--ds-t-0p2)] ease-out bravo-prod-row ${selectedIds.has(item.id) ? 'bg-[var(--sc)]/5 pv-row-selected' : ''}`}
            data-selected={selectedIds.has(item.id) ? 'true' : 'false'}
          >
            {children}
          </TR>
        )}
      />
      <FileInput accept="application/json" inputRef={fileInputRef} onChange={handleImport} />

      {/* نافذة تأكيد الحذف الجماعي */}
            <DeleteConfirm
        isOpen={bulkDeleteModal}
        onCancel={() => setBulkDeleteModal(false)}
        onConfirm={handleBulkDelete}
        title={`حذف ${selectedCount} طلبية`}
        headline={`${selectedCount} طلبية`}
        effect={"هذه الطلبيات سيتم حذفها نهائيًا."}
        warning={"الإجراء ده ما بيتترجعش."}
      >
        <div className="rm-delete-card pv-delete-card">
            {filteredBatches.filter((b) => selectedIds.has(b.id)).map((b) => (
              <div key={b.id} className="pv-delete-row">
                <div className="pv-delete-icon">
                  <Factory size={26} color={PRODUCTION_COLORS.red600} />
                </div>
                <div className="pv-delete-main">
                  <p className="pv-delete-name">{b.product.ar}</p>
                  <p className="font-mono pv-delete-code" lang="en" dir="ltr">{b.batchNumber}</p>
                </div>
                <span className="pv-delete-cost"><Stable><MoneyAmount plain value={b.totalCost} /></Stable></span>
              </div>
            ))}
        
        </div>
      </DeleteConfirm>
    </div>
  );
}
