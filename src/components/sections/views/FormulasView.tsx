'use client';
import { useRouter } from 'next/navigation';
import { BlockRenderer } from '@/design/blocks';
import { Img } from '@/design/primitives/Image';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';

import { formatNumber } from '@/lib/utils';
import { downloadJson } from '@/lib/download-file';
import { sectionHref } from '@/lib/section-api';
import { loadFormulas, type Formula as StoredFormula } from '@/lib/formula-store';
import { ErrorState, LoadingState } from '@/design/primitives/feedback/Feedback';
import { getCsrfToken } from '@/lib/client-csrf';
import { getCategory } from '@/lib/category-store';
import Select from '@/design/primitives/field/Select';
import { Button } from '@/design/primitives/Button';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import Modal from '@/design/primitives/overlay/Modal';
import { StatCard as StatCard } from '@/design/primitives/Card';
import ListPageTemplate from '@/components/templates/ListPageTemplate';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import { useToast } from '@/design/primitives/feedback/Toast';
import { moduleCssVars, SECTIONS } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { SectionImageFilter, useSectionFilterDesign } from '@/components/formula/SectionFilterGallery';
import FormulaDesignCard, { useFormulaCardDesign } from '@/components/formula/FormulaDesignCard';
import { FILTER_CATEGORIES } from '@/config/category-filter';
import {
  AlertTriangle,
  Archive,
  Award,
  BarChart3,
  Beaker,
  CheckSquare,
  Eye,
  FileEdit,
  FileText,
  Filter,
  FlaskConical,
  History,
  Info,
  Layers,
  Plus,
  Search,
  Edit,
  Square,
  X,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import NextImage from 'next/image';
import React, { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Stable from '@/design/primitives/StableSpan';
import { SECTION_STATS, StatIcon } from '@/config/section-stats';
import DataTable from '@/design/primitives/table/DataTable';
import ViewModeToggle from '@/design/primitives/ViewModeToggle';
import { imageColumn, actionsColumn } from '@/design/primitives/table/viewColumns';
import { FORMULAS_COLORS } from '@/design/palette/screens/formulas';
import { CardShell } from '@/design/primitives/Card';
import { usePolicyViewMode } from '@/design/control/usePolicyViewMode';
import { FilterRow } from '@/design/primitives/FilterBar';
import EmptyState from '@/design/primitives/feedback/EmptyState';

const FORMULAS_CHANGED = 'bravo:formulas-changed';
const getServerFormulaSnapshot = () => null;
const getFormulaSnapshot = () => JSON.stringify(loadFormulas());

function subscribeFormulas(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === 'bravo_formulas_v1') onChange();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener('focus', onChange);
  window.addEventListener(FORMULAS_CHANGED, onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('focus', onChange);
    window.removeEventListener(FORMULAS_CHANGED, onChange);
  };
}

export function notifyFormulasChanged() {
  window.dispatchEvent(new Event(FORMULAS_CHANGED));
}

export function useFormulaStore() {
  const snapshot = useSyncExternalStore(subscribeFormulas, getFormulaSnapshot, getServerFormulaSnapshot);
  return useMemo<StoredFormula[] | null>(() => snapshot === null ? null : JSON.parse(snapshot), [snapshot]);
}

interface Formula {
  id: string;
  code: string;
  name: string;
  category: string;
  categoryColor: string;
  emoji: string;
  image?: string;
  description: string;
  baseBatchSize: string;
  batchUnit: string;
  targetPh?: string;
  status: 'draft' | 'testing' | 'approved' | 'archived';
  quality?: string;
  qualityColor?: string;
  currentVersion: number;
  ingredientsCount: number;
  estimatedCost: string;
  costDefined?: boolean;
  section?: string | null;
  updatedAt?: string;
  products: string[];
}

interface DbFormulaRow {
  id: string; code: string | null;
  name: { ar?: string; en?: string } | string;
  description?: { ar?: string } | string | null;
  categoryName?: { ar?: string; en?: string } | string | null; emoji?: string | null;
  images?: string[] | null; baseBatchSize: string;
  unitSymbol?: string | null; targetPh?: string | null;
  status: Formula['status']; currentVersion: number;
  ingredientsCount: number; estimatedCost: string | null;
  costDefined?: boolean; section?: string | null; updatedAt?: string;
}

function mapDbFormula(row: DbFormulaRow): Formula {
  const name = typeof row.name === 'string' ? row.name : row.name?.ar || row.name?.en || 'بدون اسم';
  const description = typeof row.description === 'string' ? row.description : row.description?.ar || '';
  return {
    id: row.id, code: row.code || '', name,
    category: (typeof row.categoryName === 'string' ? row.categoryName : row.categoryName?.ar || row.categoryName?.en) || 'بدون قسم', categoryColor: '',
    emoji: row.emoji || '🧪', image: row.images?.[0],
    description, baseBatchSize: String(row.baseBatchSize ?? ''),
    batchUnit: row.unitSymbol || '', targetPh: row.targetPh ?? undefined,
    status: row.status, currentVersion: row.currentVersion,
    ingredientsCount: Number(row.ingredientsCount) || 0,
    estimatedCost: row.estimatedCost ?? '',
    costDefined: Boolean(row.costDefined),
    section: row.section, updatedAt: row.updatedAt, products: [],
  };
}

// أقسام التركيبات
// مصدر الأقسام/الفئات الديناميكي القابل للإدارة من داخل صفحة التعديل/الإضافة
function categoryColorFor(name: string): { c: string; cl: string } {
  const cat = getCategory(name);
  return cat ? { c: cat.c, cl: cat.cl } : DEFAULT_FORMULA_COLOR;
}

const DEFAULT_FORMULA_COLOR = { c: FORMULAS_COLORS.violet600, cl: FORMULAS_COLORS.violet500 };

/** كارت التركيبة — يستخدم أحد التصاميم العشرة المشتركة */
function FormulaCard({
  formula,
  base,
  index,
  selectionMode,
  selected,
  onToggle,
  catCount,
  design,
  sectionColor,
}: {
  formula: Formula;
  base: string;
  index: number;
  selectionMode?: boolean;
  selected?: boolean;
  onToggle?: (id: string) => void;
  catCount?: number;
  design: number;
  sectionColor?: string;
}) {
  const col = categoryColorFor(formula.category);
  const detailHref = `${base}/formulas/${formula.id}`;

  const btn = (href: string, label: string, icon: React.ReactNode, modifier = '') => (
    <Link
      href={href}
      className={`fcd-act${modifier ? ` ${modifier}` : ''}`}
      onClick={(e) => e.stopPropagation()}
    >
      {icon}
      <span>{label}</span>
    </Link>
  );

  const btnRow = (
    <>
      {btn(`${base}/formulas/${formula.id}/edit`, 'تعديل', <Edit size={19} />)}
      {btn(`${base}/formulas/${formula.id}/versions`, 'النسخ', <History size={19} />)}
    </>
  );

  const selectionControl = selectionMode ? (
    <div
      role="button"
      aria-label={selected ? 'إلغاء التحديد' : 'تحديد التركيبة'}
      onClick={(e) => { e.stopPropagation(); onToggle?.(formula.id); }}
      className={`fcd-select${selected ? ' is-selected' : ''}`}
    >
      {selected ? <CheckSquare size={18} /> : <Square size={18} />}
    </div>
  ) : null;

  return (
    <FormulaDesignCard
      design={design}
      formula={formula}
      catCount={catCount ?? 0}
      accent={col.c}
      accentLight={col.cl}
      sectionColor={sectionColor}
      actions={btnRow}
      onOpen={() => { window.location.href = detailHref; }}
      selectionControl={selectionControl}
      className="animate-slide-up"
      selected={selected}
      animationDelay={`${0.05 + index * 0.06}s`}
    />
  );
}
/* ── صفحات الحالة: مؤرشفة / مسودة / تحت الاختبار ──
 *  كل واحدة فيهم صفحة مستقلة (/formulas/archived …) بتمرّر `statusView`
 *  فيقفل الفلتر على الحالة دي ويغيّر العنوان والأيقونة. */
type StatusView = 'archived' | 'draft' | 'testing';

export interface FormulasViewProps {
  sectionId?: SectionId;
  /** لو الصفحة مخصوصة لحالة معيّنة، الفلتر بيتقفل عليها */
  statusView?: StatusView;
}

const STATUS_VIEW_META: Record<StatusView, { title: string; sub: string; color: string; icon: LucideIcon }> = {
  archived: { title: 'التركيبات المؤرشفة', sub: 'التركيبات اللي اتأرشفت — بتظهر هنا وبتتفتح عادي لو عايز ترجّعها', color: FORMULAS_COLORS.blue600, icon: Archive },
  draft: { title: 'مسودات التركيبات', sub: 'التركيبات اللي لسه مسودة — تقدر تكمّل عليها في أي وقت', color: FORMULAS_COLORS.slate500, icon: FileEdit },
  testing: { title: 'التركيبات تحت الاختبار', sub: 'التركيبات اللي بتُختبر دلوقتي — الحالة بتتغير مع كل مراجعة', color: FORMULAS_COLORS.amber600, icon: FlaskConical },
};

export default function FormulasView({ sectionId, statusView }: FormulasViewProps) {
  const router = useRouter();
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const mainSectionColor = sectionId ? SECTIONS[sectionId]?.color : undefined;
  // القائمة من قاعدة البيانات مباشرة (لا localStorage ولا بذور محلية).
  // الصفحة العامة بلا sectionId تجلب كل الأقسام.
  const [formulas, setFormulas] = useState<Formula[]>([]);
  const [dbStats, setDbStats] = useState<{ total: number; approved: number; testing: number; draft: number; archived: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    (async () => {
      try {
        const all: Formula[] = [];
        let page = 1;
        let totalPages = 1;
        do {
          const params = new URLSearchParams({ page: String(page), limit: '500' });
          if (sectionId) params.set('section', sectionId);
          const res = await fetch(`/api/formulas?${params.toString()}`, { cache: 'no-store' });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const json = await res.json();
          if (!json?.success || !Array.isArray(json.data)) throw new Error('استجابة غير صالحة');
          all.push(...(json.data as DbFormulaRow[]).map(mapDbFormula));
          if (json.stats && !cancelled) setDbStats(json.stats);
          totalPages = Math.max(1, Number(json.pagination?.totalPages) || 1);
          page += 1;
        } while (page <= totalPages);
        if (!cancelled) setFormulas(all);
      } catch {
        if (!cancelled) setLoadError('تعذّر تحميل التركيبات من قاعدة البيانات. لم تُعرض نسخة المتصفح بدلًا منها.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [sectionId, reloadTick]);

  const handleExport = () => {
    downloadJson(formulas, `formulas-${sectionId || 'all'}.json`);
    toast.success('تم التصدير', `تم تصدير ${formulas.length} تركيبة من قاعدة البيانات.`);
  };
  const unavailableImport = () => toast.warning('الاستيراد غير متاح', 'استيراد التركيبات إلى قاعدة البيانات لم يُفعّل؛ لم تتغير أي بيانات.');

/* الافتراضي من التحكم المركزي (table_grid.defaultViewMode)، واختيار المستخدم يتفوّق عليه. */
  const policyViewMode = usePolicyViewMode('grid');
  const [viewOverride, setViewOverride] = useState<'grid' | 'table' | null>(null);
  const viewMode = viewOverride ?? policyViewMode;
  const setViewMode = setViewOverride;
const [searchQuery, setSearchQuery] = useState('');
const [selectedCategory, setSelectedCategory] = useState('all');
const [statusFilter, setStatusFilter] = useState<string>(statusView ?? '');
const [ingredientsFilter, setIngredientsFilter] = useState<string>('');
const [costFilter, setCostFilter] = useState<string>('');
const [sortBy, setSortBy] = useState<string>('name-asc');
const [showFilters, setShowFilters] = useState(false);
  const [showStats, setShowStats] = useState(false);

  // التحديد المتعدد والحذف الجماعي
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteModal, setBulkDeleteModal] = useState(false);
  const toast = useToast();

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const selectAllVisible = () => {
    setSelectedIds((prev) =>
      prev.length === filteredFormulas.length
        ? []
        : filteredFormulas.map((f) => f.id)
    );
  };

  const handleBulkDelete = async () => {
    setBulkDeleteModal(false);
    const ids = [...selectedIds];
    if (!ids.length) return;
    try {
      const csrf = await getCsrfToken();
      if (!csrf) throw new Error('سجّل الدخول أولًا لأرشفة التركيبات');
      for (const id of ids) {
        const res = await fetch(`/api/formulas/${id}`, { method: 'DELETE', headers: { 'x-csrf-token': csrf } });
        if (!res.ok) throw new Error(`تعذّرت أرشفة تركيبة (${res.status})`);
      }
      toast.success('تمت الأرشفة', `تمت أرشفة ${ids.length} تركيبة في قاعدة البيانات.`);
      setSelectedIds([]);
      setSelectionMode(false);
      setReloadTick((n) => n + 1);
    } catch (error) {
      toast.error('تعذّرت الأرشفة', error instanceof Error ? error.message : 'حدث خطأ غير متوقع');
    }
  };

  // إحصائيات من قاعدة البيانات (stats في الاستجابة)، والقائمة احتياطي فقط
  const totalFormulas = dbStats?.total ?? formulas.length;
  const approvedFormulas = dbStats?.approved ?? formulas.filter((f) => f.status === 'approved').length;
  const testingFormulas = dbStats?.testing ?? formulas.filter((f) => f.status === 'testing').length;
  const draftFormulas = dbStats?.draft ?? formulas.filter((f) => f.status === 'draft').length;

  // فلترة التركيبات
  const filteredFormulas = formulas.filter((formula) => {
    if (selectedCategory !== 'all' && formula.category !== selectedCategory) return false;
    if (statusFilter && formula.status !== statusFilter) return false;
    if (ingredientsFilter) {
      const n = formula.ingredientsCount;
      if (ingredientsFilter === 'lt5' && (n >= 5)) return false;
      if (ingredientsFilter === '5to10' && (n < 5 || n > 10)) return false;
      if (ingredientsFilter === 'gt10' && (n <= 10)) return false;
    }
    if (costFilter) {
      const c = parseFloat(String(formula.estimatedCost || '0'));
      if (costFilter === 'lt5000' && (isNaN(c) || c >= 5000)) return false;
      if (costFilter === '5to10k' && (isNaN(c) || c < 5000 || c > 10000)) return false;
      if (costFilter === 'gt10k' && (isNaN(c) || c <= 10000)) return false;
    }
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      formula.name.toLowerCase().includes(query) ||
      formula.code.toLowerCase().includes(query) ||
      formula.description.toLowerCase().includes(query)
    );
  }).sort((a, b) => {
    const nameA = a.name.toLowerCase();
    const nameB = b.name.toLowerCase();
    const costA = parseFloat(String(a.estimatedCost || '0')) || 0;
    const costB = parseFloat(String(b.estimatedCost || '0')) || 0;
    const idA = a.id;
    const idB = b.id;
    switch (sortBy) {
      case 'name-asc': return nameA.localeCompare(nameB);
      case 'name-desc': return nameB.localeCompare(nameA);
      case 'category-asc': return a.category.localeCompare(b.category) || nameA.localeCompare(nameB);
      case 'category-desc': return b.category.localeCompare(a.category) || nameB.localeCompare(nameA);
      case 'status-asc': return a.status.localeCompare(b.status) || nameA.localeCompare(nameB);
      case 'status-desc': return b.status.localeCompare(a.status) || nameB.localeCompare(nameA);
      case 'code-asc': return a.code.localeCompare(b.code);
      case 'code-desc': return b.code.localeCompare(a.code);
      case 'ingredients-asc': return a.ingredientsCount - b.ingredientsCount;
      case 'ingredients-desc': return b.ingredientsCount - a.ingredientsCount;
      case 'cost-asc': return costA - costB;
      case 'cost-desc': return costB - costA;
      default: return idA.localeCompare(idB);
    }
  });

  // عدّادات الأقسام من قائمة قاعدة البيانات نفسها
  const catList = [...new Set(formulas.map((f) => f.category))].map((name) => ({ name }));
  const countedCategories = [
    { id: 'all', name: 'الكل', count: formulas.length },
    ...catList.map((c) => ({
      id: c.name,
      name: c.name,
      count: formulas.filter((f) => f.category === c.name).length,
    })),
  ];

  const { design: filterDesign } = useSectionFilterDesign();
  const { design: cardDesign } = useFormulaCardDesign();
  const liveFilterCategories = useMemo(
    () =>
      FILTER_CATEGORIES.map((c) => {
        if (c.id === 'all' || c.id === 'formula') return { ...c, count: formulas.length };
        const real = formulas.filter((f) => f.category === c.label).length;
        return { ...c, count: real > 0 ? real : c.count };
      }),
    [formulas],
  );
  const imageFilterValue =
    selectedCategory === 'all'
      ? 'all'
      : FILTER_CATEGORIES.find((c) => c.label === selectedCategory)?.id ?? 'all';
  const onImageFilterChange = (id: string) => {
    const cat = FILTER_CATEGORIES.find((c) => c.id === id);
    if (!cat || cat.id === 'all' || cat.id === 'formula') setSelectedCategory('all');
    else setSelectedCategory(cat.label);
  };

  const ST = SECTION_STATS.formulas;
  const statCards = [
    { ...ST[0], value: formatNumber(totalFormulas, 0), icon: <StatIcon def={ST[0]} /> },
    { ...ST[1], value: formatNumber(approvedFormulas, 0), icon: <StatIcon def={ST[1]} /> },
    { ...ST[2], value: formatNumber(testingFormulas, 0), icon: <StatIcon def={ST[2]} /> },
    { ...ST[3], value: formatNumber(draftFormulas, 0), icon: <StatIcon def={ST[3]} /> },
  ];

  // ألوان القسم - موحد مع نمط المواد الخام
  const sectionColor = FORMULAS_COLORS.violet600;
  const sectionColorLight = FORMULAS_COLORS.violet100;

  const HeadIcon = statusView ? STATUS_VIEW_META[statusView].icon : Beaker;

  /* أعمدة وضع الجدول — نفس هيكل جدول العبوات والتغليف */
  const formulaColumns = [
    imageColumn<Formula>({
      src: (f) => f.image || undefined,
      alt: (f) => f.name,
      emoji: (f) => f.emoji || '🧪',
      fallback: <Beaker size={18} />,
    }),
    { key: 'code', header: 'الكود', align: 'start', render: (f: Formula) => f.code },
    { key: 'name', header: 'الاسم', align: 'start', render: (f: Formula) => f.name },
    { key: 'category', header: 'القسم', align: 'start', render: (f: Formula) => f.category },
    { key: 'version', header: 'الإصدار', render: (f: Formula) => `v${f.currentVersion}` },
    { key: 'ingredients', header: 'المكونات', render: (f: Formula) => formatNumber(f.ingredientsCount, 0) },
    { key: 'cost', header: 'التكلفة', render: (f: Formula) => f.costDefined ? formatNumber(Number(f.estimatedCost), 2) : '—' },
    { key: 'status', header: 'الحالة', render: (f: Formula) => <StatusBadge status={f.status} /> },
    actionsColumn<Formula>((f) => [

      { href: `${base}/formulas/${f.id}/edit`, label: 'تعديل', icon: <Edit size={14} />, kind: 'edit' },
    ]),
  ];

  return (
    <div data-section="formulas" style={moduleCssVars('formulas')}>
      <ListPageTemplate
        title={statusView ? STATUS_VIEW_META[statusView].title : 'التركيبات'}
        subtitle={statusView ? STATUS_VIEW_META[statusView].sub : 'إدارة تركيبات ووصفات المنتجات'}
        icon={HeadIcon}
        color={sectionColor}
        colorLight={sectionColorLight}
        search={{ value: searchQuery, onChange: setSearchQuery }}
        searchPlaceholder="بحث: اسم، كود، وصف..."
        filtersOpen={showFilters}
        onToggleFilters={() => setShowFilters(!showFilters)}
        selectAction={
          <BlockRenderer
            id="list-selection-actions"
            slot="select"
            variant="with-select-all"
            selectionMode={selectionMode}
            selectedCount={selectedIds.length}
            color={sectionColor}
            colorLight={sectionColorLight}
            onToggleSelection={() => { setSelectionMode(!selectionMode); setSelectedIds([]); }}
            onBulkDelete={() => setBulkDeleteModal(true)}
            onImport={unavailableImport}
            onExport={handleExport}
            selectAll={{ label: 'تحديد الكل', icon: 'check-square', iconOnly: true, onClick: selectAllVisible }}
          />
        }
        importExport={
          <BlockRenderer
            id="list-selection-actions"
            slot="importExport"
            variant="with-select-all"
            selectionMode={selectionMode}
            selectedCount={selectedIds.length}
            color={sectionColor}
            colorLight={sectionColorLight}
            onToggleSelection={() => { setSelectionMode(!selectionMode); setSelectedIds([]); }}
            onBulkDelete={() => setBulkDeleteModal(true)}
            onImport={unavailableImport}
            onExport={handleExport}
            selectAll={{ label: 'تحديد الكل', icon: 'check-square', iconOnly: true, onClick: selectAllVisible }}
          />
        }
        onToggleStats={() => setShowStats(!showStats)}
        titleActions={<ViewModeToggle mode={viewMode} onChange={setViewMode} />}
        extraActions={
          <>
            <HeaderActionButton label="الأقسام" icon={<Layers size={20} />} color={sectionColor} colorLight={sectionColorLight} index={5} href={`${base}/formulas/categories`} />
            <HeaderActionButton label="الجودات" icon={<Award size={20} />} color={sectionColor} colorLight={sectionColorLight} index={6} href={`${base}/formulas/qualities`} />
          </>
        }
        primary="تركيبة جديدة"
        primaryHref={`${base}/formulas/new`}
        showStats={showStats}
        stats={
          <>
            {statCards.map((card, index) => (
              <StatCard key={card.label} label={card.label} value={card.value} icon={card.icon} index={index} />
            ))}
          </>
        }
        filtersCardClassName="card mb-6"
        filters={
          <FilterRow>
            <Select
              label="الحالة"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-160)]"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: '', label: 'الكل' },
                { value: 'approved', label: 'معتمدة' },
                { value: 'testing', label: 'تحت الاختبار' },
                { value: 'draft', label: 'مسودة' },
                { value: 'archived', label: 'مؤرشفة' },
              ]}
            />
            <Select
              label="القسم"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-160)]"
              value={selectedCategory}
              onChange={(v) => setSelectedCategory(v || 'all')}
              options={[
                { value: 'all', label: 'كل الأقسام' },
                ...countedCategories
                  .filter((c) => c.id !== 'all')
                  .map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
            <Select
              label="عدد المكونات"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-160)]"
              value={ingredientsFilter}
              onChange={(v) => setIngredientsFilter(v || '')}
              options={[
                { value: '', label: 'الكل' },
                { value: 'lt5', label: 'أقل من 5' },
                { value: '5to10', label: 'من 5 إلى 10' },
                { value: 'gt10', label: 'أكثر من 10' },
              ]}
            />
            <Select
              label="تقدير التكلفة"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-160)]"
              value={costFilter}
              onChange={(v) => setCostFilter(v || '')}
              options={[
                { value: '', label: 'الكل' },
                { value: 'lt5000', label: 'أقل من 5000' },
                { value: '5to10k', label: 'من 5000 إلى 10000' },
                { value: 'gt10k', label: 'أكثر من 10000' },
              ]}
            />
            <Select
              label="ترتيب حسب"
              placeholder="الاسم (تصاعدي)"
              className="flex-1 min-w-[var(--p-px-180)]"
              value={sortBy}
              onChange={(v) => setSortBy(v || 'name-asc')}
              options={[
                { value: 'name-asc', label: 'الاسم (تصاعدي)' },
                { value: 'name-desc', label: 'الاسم (تنازلي)' },
                { value: 'category-asc', label: 'القسم (تصاعدي)' },
                { value: 'category-desc', label: 'القسم (تنازلي)' },
                { value: 'status-asc', label: 'الحالة (تصاعدي)' },
                { value: 'status-desc', label: 'الحالة (تنازلي)' },
                { value: 'code-asc', label: 'الكود (تصاعدي)' },
                { value: 'code-desc', label: 'الكود (تنازلي)' },
                { value: 'ingredients-asc', label: 'المكونات (تصاعدي)' },
                { value: 'ingredients-desc', label: 'المكونات (تنازلي)' },
                { value: 'cost-asc', label: 'التكلفة (تصاعدي)' },
                { value: 'cost-desc', label: 'التكلفة (تنازلي)' },
              ]}
            />
            <Button bare
              className="btn fmv-reset-btn"
              onClick={() => {
                setStatusFilter('');
                setSelectedCategory('all');
                setIngredientsFilter('');
                setCostFilter('');
                setSortBy('name-asc');
              }}
            >
              إعادة تعيين
            </Button>
          </FilterRow>
        }
        columns={formulaColumns}
            onRowClick={(item) => router.push(`${base}/formulas/${item.id}`)}
        data={filteredFormulas}
        keyExtractor={(item) => item.id}
        emptyMessage="لا توجد تركيبات"
      >
      {loading ? (
        <LoadingState label="جاري تحميل التركيبات من قاعدة البيانات…" onRetry={() => setReloadTick((n) => n + 1)} />
      ) : loadError ? (
        <ErrorState description={loadError} onRetry={() => setReloadTick((n) => n + 1)} />
      ) : (
      <>
      {/* أقسام التركيبات */}
      {showFilters && (
          <SectionImageFilter
            design={filterDesign}
            categories={liveFilterCategories}
            value={imageFilterValue}
            onChange={onImageFilterChange}
            showResult={false}
          />
      )}

      {/* قائمة التركيبات — شبكة أو جدول بنفس هيكل العبوات والتغليف */}
      {viewMode === 'table' ? (
        <CardShell>
          <DataTable
            columns={formulaColumns}
            onRowClick={(item) => router.push(`${base}/formulas/${item.id}`)}
            data={filteredFormulas}
            keyExtractor={(item) => item.id}
            isLoading={false}
            emptyMessage="لا توجد تركيبات"
            emptyIcon={<Beaker size={34} />}
            tableClassName="p-4"
          />
        </CardShell>
      ) : (
        <>
      <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-6">
        {filteredFormulas.map((formula, index) => (
          <FormulaCard
            key={formula.id}
            design={cardDesign}
            formula={formula}
            base={base}
            sectionColor={mainSectionColor}
            index={index}
            selectionMode={selectionMode}
            selected={selectedIds.includes(formula.id)}
            onToggle={toggleSelect}
            catCount={countedCategories.find((c) => c.id === formula.category)?.count ?? 0}
          />
        ))}
      </div>

      {filteredFormulas.length === 0 && (
        <EmptyState
          icon={<Beaker />}
          title="لا توجد تركيبات"
          description="لم يتم العثور على تركيبات تطابق البحث"
          descriptionVariant="spaced"
        />
      )}
        </>
      )}
      </>
      )}
      </ListPageTemplate>
      {/* مودال تأكيد الحذف الجماعي */}
            <DeleteConfirm
        isOpen={bulkDeleteModal}
        onCancel={() => setBulkDeleteModal(false)}
        onConfirm={handleBulkDelete}
        title={`حذف ${selectedIds.length} تركيبة`}
        headline={`${selectedIds.length} تركيبة`}
        effect={"ستُؤرشف التركيبات المحددة في قاعدة البيانات."}
        warning={"الأرشفة تخفي التركيبة من القوائم النشطة ويمكن مراجعتها من المؤرشفة."}
      >
        <div className="rm-delete-card fmv-delete-card">
            {formulas.filter((f) => selectedIds.includes(f.id)).map((f) => (
              <div key={f.id} className="fmv-delete-row">
                <div className="fmv-delete-thumb">
                  {f.image ? <Img src={f.image} alt="" className="fmv-delete-img" /> : (f.emoji || '🧪')}
                </div>
                <span className="fmv-delete-name">
                  {f.name}
                </span>
                <span className="font-mono fmv-delete-code" lang="en" dir="ltr">{f.code}</span>
              </div>
            ))}
        
        </div>
      </DeleteConfirm>
    </div>
  );
}
