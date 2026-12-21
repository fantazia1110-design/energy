'use client';
import {getCsrfToken} from '@/lib/client-csrf';
import ProductionFormulaPicker from '@/components/production/ProductionFormulaPicker';
import TableAction from '@/design/primitives/table/TableAction';
import { detailSurface } from '@/lib/detail-surface';
import { useRouter } from 'next/navigation';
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
import { useAllUnits } from '@/lib/units';
import { StatCard as StatCard } from '@/design/primitives/Card';
import ListPageTemplate from '@/components/templates/ListPageTemplate';
import {
  Factory,
  Play,
  CheckCircle,
  Eye,
  Edit,
  Trash2,
  Ban,
  CheckSquare,
  X,
  AlertTriangle,
} from 'lucide-react';
import { t, getLocalizedName } from '@/lib/localization';
import { downloadJson } from '@/lib/download-file';
import { formatCurrency, formatNumber, formatDigits } from '@/lib/utils';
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
  requestedProduction?:{quantity:string;symbol:string};
  pieceSpec?:{size:string;symbol:string};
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
  wipStage?: string;
  bulkQuantity?: string;
  qualityResult?: string;
  coaNumber?: string;
  consumptionVarianceCost?: string;
}

const WIP_STAGE_LABELS: Record<string, string> = {
  bulk: 'خلطة تحت التشغيل', filling: 'التعبئة', quality_check: 'فحص الجودة', finished: 'منتج نهائي',
};
const QUALITY_RESULT_LABELS: Record<string, string> = {
  passed: 'جودة مطابقة', conditional: 'مطابقة بشروط', failed: 'جودة غير مطابقة',
};

/** يحول صف قاعدة البيانات إلى شكل عرض الصفحة */
function mapApiBatch(b: Record<string, unknown>): ProductionBatch {
  const snapshot=b.formulaSnapshot as {requestedProduction?:ProductionBatch['requestedProduction'];pieceSpec?:ProductionBatch['pieceSpec']}|null;
  return {
    requestedProduction:snapshot?.requestedProduction,
    pieceSpec:snapshot?.pieceSpec,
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
    wipStage: (b.wipStage as string) || undefined,
    bulkQuantity: b.bulkQuantity == null ? undefined : String(b.bulkQuantity),
    qualityResult: (b.qualityResult as string) || undefined,
    coaNumber: (b.coaNumber as string) || undefined,
    consumptionVarianceCost: b.consumptionVarianceCost == null ? undefined : String(b.consumptionVarianceCost),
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

  const [formulaPickerOpen,setFormulaPickerOpen]=useState(false);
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
  const [rowAction,setRowAction]=useState<ProductionBatch|null>(null);
  const [rowActionBusy,setRowActionBusy]=useState(false);
  const [bulkDeleteModal, setBulkDeleteModal] = useState(false);
  const { success, error } = useToast();

  // إحصائيات
  const activeBatches = batches.filter((b) => !deletedIds.has(b.id));
  const totalBatches = activeBatches.length;
  const inProgress = activeBatches.filter((b) => b.status === 'in_progress').length;
  const paused = activeBatches.filter((b) => b.status === 'paused').length;
  const shortages = activeBatches.filter((b) => ['shortage','awaiting_stock'].includes(b.status)).length;
  const readyCount = activeBatches.filter((b) => b.status === 'ready' || b.status === 'approved').length;
  const completed = activeBatches.filter((b) => b.status === 'completed').length;
  const totalProduced = activeBatches
    .filter((b) => b.status === 'completed')
    .reduce((sum, b) => sum + parseFloat(b.actualQuantity || '0'), 0);
  const totalCostSum = activeBatches.reduce((sum, b) => sum + (parseFloat(b.totalCost || '0') || 0), 0);
  const totalWastage = activeBatches.reduce((sum, b) => sum + (parseFloat(b.wastage || '0') || 0), 0);
  const completionRate = totalBatches > 0 ? (completed / totalBatches) * 100 : 0;

  // فلترة الطلبيات
  const filteredBatches = activeBatches.filter((batch) => {
    if (statusFilter && batch.status !== statusFilter) return false;
    if (unitFilter && batch.unit !== unitFilter) return false;
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      batch.batchNumber.toLowerCase().includes(query) ||
      batch.product.ar.includes(query) ||
      (batch.coaNumber || '').toLowerCase().includes(query) ||
      (WIP_STAGE_LABELS[batch.wipStage || ''] || '').includes(query) ||
      (QUALITY_RESULT_LABELS[batch.qualityResult || ''] || '').includes(query)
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

  const handleRowAction=async()=>{
    if(!rowAction||rowActionBusy)return;
    setRowActionBusy(true);
    try {
      const token=await getCsrfToken();
      if(!token)throw new Error('سجّل الدخول لتنفيذ الإجراء');
      const response=await fetch(`/api/production-batches/${rowAction.id}${rowAction.status==='draft'?'?mode=delete':''}`,{method:'DELETE',headers:{'x-csrf-token':token}});
      const json=await response.json();if(!response.ok||!json.success)throw new Error(json.error||'تعذر تنفيذ الإجراء');
      success(rowAction.status==='draft'?'تم حذف المسودة':'تم إلغاء الطلبية',json.message);setRowAction(null);refresh();
    }catch(e){error('لم يتم تنفيذ الإجراء',e instanceof Error?e.message:'حاول مرة أخرى');}finally{setRowActionBusy(false);}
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
            wipStage: raw.wipStage ? String(raw.wipStage) : undefined,
            bulkQuantity: raw.bulkQuantity == null ? undefined : String(raw.bulkQuantity),
            qualityResult: raw.qualityResult ? String(raw.qualityResult) : undefined,
            coaNumber: raw.coaNumber ? String(raw.coaNumber) : undefined,
            consumptionVarianceCost: raw.consumptionVarianceCost == null ? undefined : String(raw.consumptionVarianceCost),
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
          <Link href={`${base}/production/${item.id}`} className="prod-batch-code" dir="ltr">{formatDigits(item.batchNumber) || 'غير مسجل'}</Link>
        </div>
      ),
    },
    {
      key:'product', header:'المنتج', className:'prod-col-product',
      render:(item:ProductionBatch)=>(
        <div className="prod-cell prod-product">
          <strong>{item.product.ar}</strong>

        </div>
      ),
    },
    {
      key:'quantity',header:'الكمية المخططة',className:'prod-col-quantity',
      render:(item:ProductionBatch)=>(
        <div className="prod-measure">
          <strong dir="ltr">{formatNumber(Number(item.plannedQuantity))}</strong>
          <UnitBadge symbol={item.unit} size="xs"/>
          {item.requestedProduction && <small>حجم الخلطة: {formatNumber(Number(item.requestedProduction.quantity))} {item.requestedProduction.symbol}</small>}
          {item.pieceSpec && <small>وزن / حجم القطعة: {formatNumber(Number(item.pieceSpec.size))} {item.pieceSpec.symbol}</small>}

        </div>
      ),
    },
    {
      key:'status',header:'حالة الطلبية',className:'prod-col-status',
      render:(item:ProductionBatch)=>(<div className="prod-cell">
        <ProductionStatusBadge status={item.status} />
        {item.status !== 'cancelled' && item.wipStage && <small>{WIP_STAGE_LABELS[item.wipStage] || item.wipStage}{item.bulkQuantity ? ` · خلطة ${formatNumber(Number(item.bulkQuantity))}` : ''}</small>}
        {item.qualityResult && <small>{QUALITY_RESULT_LABELS[item.qualityResult] || item.qualityResult}{item.coaNumber ? ` · COA ${item.coaNumber}` : ''}</small>}
        {item.consumptionVarianceCost != null && Number(item.consumptionVarianceCost) !== 0 && <small>انحراف استهلاك <MoneyAmount plain value={item.consumptionVarianceCost} /></small>}
      </div>),
    },
    {
      key:'actions',header:'الإجراءات',className:'rm-col-actions prod-col-actions',
      render:(item:ProductionBatch)=>(
        <div className="table-actions">
          {['completed','cancelled'].includes(item.status)?<TableAction label="تفاصيل" icon={<Eye size={17}/>} kind="info" href={`${base}/production/${item.id}`}/>:<>
          <TableAction label="تعديل" icon={<Edit size={17} />} kind="edit" href={`${base}/production/${item.id}/edit`} />
          <TableAction label={item.status==='draft'?'حذف':'إلغاء'} icon={item.status==='draft'?<Trash2 size={17}/>:<Ban size={17}/>} kind="danger" onClick={()=>setRowAction(item)}/>
          </>}
        </div>
      ),
    },
  ];

  // ألوان القسم - موحدة مع MODULE_COLORS (teal) زي باقي الشاشات
  const sectionColor = PRODUCTION_COLORS.teal600;
  const sectionColorLight = PRODUCTION_COLORS.teal50;

  return (
    <div data-section="production" className="production-workspace production-order-list" style={moduleCssVars('production')}>
      <ListPageTemplate
        title={t('production.title')}
        subtitle="من نسب التركيبة إلى طلبية محسوبة ومخزون منتج نهائي"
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
        primary="بدء التصنيع"
        primaryOnClick={()=>setFormulaPickerOpen(true)}
        beforeTable={<div className="production-history-heading"><h2>سجل طلبيات التصنيع</h2></div>}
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
      <ProductionFormulaPicker open={formulaPickerOpen} onClose={()=>setFormulaPickerOpen(false)} sectionId={sectionId} onSelect={formula=>{setFormulaPickerOpen(false);router.push(`${base}/production/new?formulaId=${encodeURIComponent(formula.id)}&source=${formula.source}`);}}/>
      <FileInput accept="application/json" inputRef={fileInputRef} onChange={handleImport} />

      <DeleteConfirm isOpen={!!rowAction} onCancel={()=>{if(!rowActionBusy)setRowAction(null);}} onConfirm={()=>void handleRowAction()} deleting={rowActionBusy}
        title={rowAction?.status==='draft'?'حذف مسودة التصنيع':'إلغاء طلبية التصنيع'} headline={rowAction?.batchNumber||''}
        confirmLabel={rowAction?.status==='draft'?'حذف المسودة نهائيًا':'تأكيد إلغاء الطلبية'}
        effect={rowAction?.status==='draft'?'تُحذف المسودة فقط إذا لم يبدأ تنفيذها ولم ترتبط بحجز أو حركة مخزون.':'تُلغى الطلبية وتُحرر الحجوزات، ويظل السجل محفوظًا للمراجعة.'}
        warning={rowAction?.status==='draft'?'الحذف نهائي؛ أي ارتباط مخزني يمنع الحذف.':'لا يمكن إلغاء طلبية مكتملة أو إعادة هذا الإجراء من هنا.'}/>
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
