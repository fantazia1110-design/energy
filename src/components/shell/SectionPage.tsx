'use client';
import StatRow from '@/design/primitives/StatRow';

import { ButtonLink } from '@/design/primitives/Button';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import { CountText, MoneyAmount, NumberText, PercentText } from '@/design/primitives/Text';
import { useToast } from '@/design/primitives/feedback/Toast';
import { formatCurrency } from '@/lib/utils';
import { currencySymbol, formatMoneyLean, formatNumber as formatDisplayNumber } from '@/lib/display-format';
import { downloadJson } from '@/lib/download-file';

import {
  AlertTriangle,
  ArrowDownRight,
  BarChart3, Beaker, Calculator, Calendar, CheckCircle,
  Clock, CreditCard, DollarSign,
  Factory, FileText, FlaskConical,
  Layers,
  Mail, Package, PackageCheck, Phone,
  Plus, Receipt, Search, Settings, ShoppingCart, Sparkles,
  TrendingUp,
  Truck,
  Users, Warehouse,
  Eye, Pencil, Trash2,
  XCircle
} from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Img } from '@/design/primitives/Image';
import { FormCard } from '@/design/primitives/Card';
import Select from '@/design/primitives/field/Select';
import { TextField } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { Table, THead, TBody, TR, TH, TD } from '@/design/primitives/Table';
import EntityDetailsModal, { toDetailsData } from '@/design/primitives/overlay/EntityDetailsModal';

import { QuickActionLink, SectionLink, AddButton, SectionTableCard, ListItem, TableRowWithHover, ProgressBar, type SectionPageProps } from './SectionPage.parts';
import SectionHeaderBar from './SectionHeaderBar';
import HomeWelcomeBanner from './HomeWelcomeBanner';
import SectionAreasGrid from './SectionAreasGrid';
import SectionDashboardInsights from './SectionDashboardInsights';
import SectionTradeTab from './SectionTradeTab';
import SectionLearningTab from './SectionLearningTab';
import { productionCompletion } from '@/lib/section-report-display.mjs';
import { calculateLabEstimate, parseLabNumber, convertLabQuantity, type LabUnit } from '@/lib/section-lab-estimate.mjs';
import { useSectionInsights } from '@/lib/use-section-insights';
import { estimateIngredientQuantity, mapSectionMaterial } from '@/lib/section-dashboard-mapping.mjs';
import { loadSectionLabMaterials } from '@/lib/section-insights-loader.mjs';
import { buildSectionNav } from '@/config/navigation';
import type { SectionId } from '@/config/sections';

export default function SectionPage({ section, rawMaterials, formulas, products, suppliers, recentProduction, totals, formulaEmojis = {} }: SectionPageProps) {
  const router = useRouter();
  const toast = useToast();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const activeTab = searchParams.get('tab') || 'overview';
  const { insights, loading: insightsLoading, error: insightsError, retry: retryInsights } = useSectionInsights(section.id as SectionId);
  const [category, setCategory] = useState<string>();
  const [orderUnit, setOrderUnit] = useState('');
  const [labUnits, setLabUnits] = useState<LabUnit[]>([]);
  const orderUnitSymbol = labUnits.find(u => u.id === orderUnit)?.symbol || '';
  const [labSaving, setLabSaving] = useState(false);
  const [savedLabId, setSavedLabId] = useState('');
  const labSaveKey = useRef<{payload: string; key: string} | null>(null);
  const [rawQuery, setRawQuery] = useState('');
  const [rawLowOnly, setRawLowOnly] = useState(false);
  const [detailsRaw, setDetailsRaw] = useState<SectionPageProps['rawMaterials'][number] | null>(null);
  const [supplierQuery, setSupplierQuery] = useState('');
  const [formulaQuery, setFormulaQuery] = useState('');
  const [productQuery, setProductQuery] = useState('');
  const [productCategory, setProductCategory] = useState('الكل');
  const [productionQuery, setProductionQuery] = useState('');
  const [productionStatus, setProductionStatus] = useState('الكل');
  // معمل المنتجات: حالة محلية محسوبة من بيانات القسم المعروضة (بلا تخزين أو واجهة جديدة)
  const [labName, setLabName] = useState('');
  const [labDate, setLabDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [batchInput, setBatchInput] = useState('100');
  const batchSize = parseLabNumber(batchInput);
  type LabMaterial = SectionPageProps['rawMaterials'][number] & {unitId: string};
  const [labIngredients, setLabIngredients] = useState<LabMaterial[]>([]);
  const [ingredientPercents, setIngredientPercents] = useState<Record<string, string>>({});
  const [selectedIngredient, setSelectedIngredient] = useState('');
  const [labMaterials, setLabMaterials] = useState<LabMaterial[] | null>(null);
  const [labMaterialsError, setLabMaterialsError] = useState(false);
  const [labLoadAttempt, setLabLoadAttempt] = useState(0);
  const [labCostInputs, setLabCostInputs] = useState({ packaging: '0', labor: '0', electricity: '0', overhead: '0', lossPct: '0', marginPct: '0' });
  const labCosts = { packaging: parseLabNumber(labCostInputs.packaging), labor: parseLabNumber(labCostInputs.labor), electricity: parseLabNumber(labCostInputs.electricity), overhead: parseLabNumber(labCostInputs.overhead), lossPct: parseLabNumber(labCostInputs.lossPct), marginPct: parseLabNumber(labCostInputs.marginPct) };

  // Fetch the complete bounded section catalog when entering the lab. Never use
  // stale or partial records after a failed reload or section switch.
  useEffect(() => {
    if (activeTab !== 'formula-lab') return;
    const controller = new AbortController();
    (async () => {
      setLabMaterials(null); setLabMaterialsError(false); setLabUnits([]); setOrderUnit(''); setSavedLabId(''); labSaveKey.current = null;
      setLabIngredients([]); setIngredientPercents({}); setSelectedIngredient('');
      const [rows, units] = await Promise.all([
        loadSectionLabMaterials(section.id as SectionId, { signal: controller.signal }),
        fetch('/api/units', {signal: controller.signal, cache:'no-store'}).then(async response => {
          const body = await response.json();
          if (!response.ok || !body?.success || !Array.isArray(body.data)) throw new Error('units unavailable');
          const nextUnits = body.data as LabUnit[];
          if (!nextUnits.length || nextUnits.some(u => !u || typeof u.id !== 'string' || typeof u.symbol !== 'string') || new Set(nextUnits.map(u => u.id)).size !== nextUnits.length) throw new Error('invalid units');
          return nextUnits;
        }),
      ]);
      if (!controller.signal.aborted) { setLabUnits(units); setOrderUnit(units.find(u => u.symbol === 'كجم')?.id || units[0].id); setLabMaterials(rows.map(r => ({...mapSectionMaterial(r), unitId: typeof r.unitId === 'string' ? r.unitId : ''}))); }
    })().catch(() => { if (!controller.signal.aborted) setLabMaterialsError(true); });
    return () => controller.abort();
  }, [activeTab, section.id, labLoadAttempt]);

  const ingredientKey = (r: SectionPageProps['rawMaterials'][number]) => r.id || r.code || r.name;
  const labEstimate = calculateLabEstimate({
    batchSize, unit: orderUnit, costs: labCosts, units: labUnits,
    ingredients: labIngredients.map(r => ({ percent: parseLabNumber(ingredientPercents[ingredientKey(r)] ?? ''), unit: r.unitId, price: r.price })),
  });
  const labMessages = {
    batch: 'أدخل حجم طلبية موجبًا وصالحًا.', ingredients: 'اختر مادة خام واحدة على الأقل.',
    percent: 'يجب أن تكون نسبة كل مكون بين 0 و100٪.', total: 'يجب أن يكون مجموع نسب المكونات 100٪.',
    unit: 'الوحدات غير متوافقة أو معامل التحويل غير متاح؛ لا يُحوّل الوزن إلى حجم دون كثافة.',
    price: 'سعر خامة مفقود أو غير صالح.', costs: 'أدخل تكاليف ونسبًا غير سالبة وصالحة.',
    overflow: 'الأرقام كبيرة جدًا للحساب؛ راجع المدخلات.',
  };

  const saveLabFormula = async () => {
    const name = labName.trim();
    const ingredients = labIngredients.map(r => ({rawMaterialId:r.id || '', unitId:r.unitId, percentage:String(parseLabNumber(ingredientPercents[ingredientKey(r)] ?? ''))}));
    if (!name || !labEstimate.ok || !labMaterials || ingredients.some(i => !i.rawMaterialId || !i.unitId || Number(i.percentage) <= 0 || !/^\d{1,9}(?:\.\d{1,6})?$/.test(i.percentage)) || !/^\d{1,9}(?:\.\d{1,4})?$/.test(String(batchSize))) {
      toast.warning('راجع البيانات', 'أدخل اسمًا وحجمًا صالحًا ونسبًا موجبة بدقة حتى ٦ منازل، وتأكد من صحة الحساب.'); return;
    }
    const payload = JSON.stringify({section:section.id,name,baseBatchSize:String(batchSize),batchUnitId:orderUnit,ingredients});
    if (!labSaveKey.current || labSaveKey.current.payload !== payload) labSaveKey.current = {payload,key:crypto.randomUUID()};
    setLabSaving(true);
    try {
      const response = await fetch('/api/lab-formulas',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':labSaveKey.current.key},body:payload});
      const body = await response.json();
      if (!response.ok || !body.success || !body.data?.id) throw new Error(body.error || 'تعذر الحفظ');
      setSavedLabId(body.data.id);
      toast.success('تم حفظ مسودة التركيبة', 'حُفظ الاسم والحجم والوحدة والمكونات والنسب فقط. التكاليف والتصنيف والتاريخ تقديرية ولم تُحفظ.');
    } catch (error) { toast.error('لم يتأكد الحفظ', error instanceof Error ? error.message : 'تحقق من الاتصال وأعد المحاولة دون تغيير البيانات'); }
    finally { setLabSaving(false); }
  };

  const addLabIngredient = () => {
    const next = labMaterials?.find((r) => ingredientKey(r) === selectedIngredient && !labIngredients.some((x) => ingredientKey(x) === ingredientKey(r)));
    if (!next) {
      toast.info('المكونات', 'اختر مادة خام متاحة أولاً');
      return;
    }
    setLabIngredients((prev) => [...prev, next]);
    setIngredientPercents((prev) => ({ ...prev, [ingredientKey(next)]: '0' }));
    setSelectedIngredient('');
  };
  const removeLabIngredient = (key: string) => {
    setLabIngredients((prev) => prev.filter((r) => ingredientKey(r) !== key));
    setIngredientPercents((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const selectedCategory = category ?? formulas[0]?.category ?? section.name;
  const c = section.color; const cl = section.colorLight;
  const base = `/${section.id}`;
  /* رابط المخازن من تعريف القائمة الجانبية نفسه — أي تغيير في المسار ينعكس هنا تلقائياً. */
  const inventoryHref = buildSectionNav(section.id as SectionId).find((item) => item.key === 'inventory')?.href ?? `${base}/inventory`;

  const booksHref = buildSectionNav(section.id as SectionId).find((item) => item.key === 'books')?.href ?? `${base}/books`;

  /** بحث/فلترة تبويب المواد الخام — تعمل على البيانات الحقيقية دون تغيير الشكل الافتراضي. */
  const rawSearch = rawQuery.trim().toLowerCase();
  const rawFilterActive = rawSearch.length > 0 || rawLowOnly;
  const filteredRawMaterials = useMemo(
    () =>
      rawMaterials
        .map((r) => ({
          ...r,
          code: r.code || '',
          scientificName: r.scientificName ?? '',
          unitPrice: r.price ?? null,
          reserved: r.reserved ?? null,
          available: r.available ?? null,
        }))
        .filter(
          (r) =>
            (!rawLowOnly || r.status === 'منخفض') &&
            (!rawSearch ||
              r.name.toLowerCase().includes(rawSearch) ||
              r.code.toLowerCase().includes(rawSearch) ||
              r.scientificName.toLowerCase().includes(rawSearch) ||
              r.unit.toLowerCase().includes(rawSearch)),
        ),
    [rawMaterials, rawSearch, rawLowOnly],
  );

  /** بحث الموردين والتركيبات — نفس نمط المواد الخام: يعمل على البيانات الحقيقية. */
  const supplierSearch = supplierQuery.trim().toLowerCase();
  const filteredSuppliers = useMemo(
    () =>
      suppliers.filter(
        (s) =>
          !supplierSearch ||
          s.name.toLowerCase().includes(supplierSearch) ||
          s.material.toLowerCase().includes(supplierSearch) ||
          s.phone.toLowerCase().includes(supplierSearch),
      ),
    [suppliers, supplierSearch],
  );
  const formulaSearch = formulaQuery.trim().toLowerCase();
  const filteredFormulas = useMemo(
    () =>
      formulas.filter(
        (f) =>
          !formulaSearch ||
          f.name.toLowerCase().includes(formulaSearch) ||
          f.category.toLowerCase().includes(formulaSearch) ||
          f.status.toLowerCase().includes(formulaSearch),
      ),
    [formulas, formulaSearch],
  );

  /** بحث/فلترة المنتجات — «الكل» تعني بلا فلترة تصنيف. */
  const productSearch = productQuery.trim().toLowerCase();
  const filteredProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          (!productSearch ||
            p.name.toLowerCase().includes(productSearch) ||
            p.category.toLowerCase().includes(productSearch)) &&
          (productCategory === 'الكل' || p.category === productCategory),
      ),
    [products, productSearch, productCategory],
  );

  /** بحث/فلترة طلبات التصنيع بالطلبية أو المنتج أو الحالة. */
  const productionSearch = productionQuery.trim().toLowerCase();
  const filteredProduction = useMemo(
    () =>
      recentProduction.filter(
        (b) =>
          (!productionSearch ||
            b.batch.toLowerCase().includes(productionSearch) ||
            b.product.toLowerCase().includes(productionSearch) ||
            b.status.toLowerCase().includes(productionSearch)) &&
          (productionStatus === 'الكل' || b.status === productionStatus),
      ),
    [recentProduction, productionSearch, productionStatus],
  );

  /** تصدير حقيقي لبيانات المواد الخام المعروضة في اللوحة (لا مجرد إشعار). */
  const exportRawMaterials = () => {
    downloadJson(rawMaterials, `raw-materials-${section.id}.json`);
    toast.success('تصدير مواد خام', `تم تصدير ${rawMaterials.length} مادة`);
  };

  /** نسخ ملخص التركيبات والمنتجات المعروضة في اللوحة إلى الحافظة. */
  const copyFormulaSummary = async () => {
    const summary = [
      `ملخص ${section.name}`,
      'التركيبات:',
      ...formulas.map((f, i) => `${i + 1}. ${f.name} — ${f.category} (${f.ingredients == null ? 'عدد المكونات غير متاح' : `${f.ingredients} مكون`}) — ${f.status}`),
      'المنتجات:',
      ...products.map((p, i) => `${i + 1}. ${p.name} — ${p.category} — ${p.price == null ? 'السعر غير متاح' : formatCurrency(p.price)} — مخزون ${p.stock ?? 'غير متاح'}`),
    ].join('\n');
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(summary);
      toast.success('تم نسخ التركيبة', `تم نسخ ${formulas.length} تركيبة و${products.length} منتج`);
    } catch {
      toast.error('تعذّر نسخ التركيبة', 'تحقق من صلاحيات المتصفح وحاول مرة أخرى');
    }
  };

  const quickActions = [
    { label: 'إضافة مادة خام', href: `?tab=raw`, icon: <FlaskConical size={24} /> },
    { label: 'تركيبة جديدة', href: `?tab=formula-lab`, icon: <Beaker size={24} /> },
    { label: 'بدء تصنيع', href: `?tab=production`, icon: <Factory size={24} /> },
    { label: 'فاتورة جديدة', href: `?tab=invoices`, icon: <FileText size={24} /> },
    { label: 'التقارير', href: `${base}/reports`, icon: <BarChart3 size={24} /> },
    { label: 'المخزون', href: inventoryHref, icon: <Warehouse size={24} /> },
  ];
  const tabColors: Record<string, { color: string; colorLight: string }> = {
    overview: { color: c, colorLight: cl },
    dashboard: { color: c, colorLight: cl },
    raw: { color: 'var(--sp-blue-600)', colorLight: 'var(--sp-blue-400)' },
    suppliers: { color: 'var(--sp-teal-600)', colorLight: 'var(--sp-teal-400)' },
    formulas: { color: 'var(--sp-purple-600)', colorLight: 'var(--sp-violet-400)' },
    'formula-lab': { color: 'var(--sp-amber-500)', colorLight: 'var(--sp-amber-400)' },
    products: { color: 'var(--sp-green-600)', colorLight: 'var(--sp-green-400)' },
    production: { color: 'var(--sp-cyan-600)', colorLight: 'var(--sp-cyan-400)' },
    sales: { color: 'var(--sp-lime-500)', colorLight: 'var(--sp-lime-400)' },
    invoices: { color: 'var(--sp-red-500)', colorLight: 'var(--sp-red-400)' },
    customers: { color: 'var(--sp-indigo-500)', colorLight: 'var(--sp-indigo-400)' },
    debts: { color: 'var(--sp-pink-500)', colorLight: 'var(--sp-pink-300)' },
    expenses: { color: 'var(--sp-yellow-500)', colorLight: 'var(--sp-yellow-400)' },
    reports: { color: 'var(--sp-fuchsia-500)', colorLight: 'var(--sp-fuchsia-400)' },
    academy: { color: 'var(--sp-pink-500)', colorLight: 'var(--sp-pink-400)' },
    books: { color: 'var(--sp-teal-500)', colorLight: 'var(--sp-teal-400)' },
    settings: { color: 'var(--sp-gray-500)', colorLight: 'var(--sp-gray-400)' },
  };
  const tc = tabColors[activeTab] || { color: c, colorLight: cl };
  const tColor = tc.color;
  const tLight = tc.colorLight;

  return (
    <div className="space-y-8 sp-page form-tinted" data-section={section.id}
      style={{ ['--sp-c' as string]: c, ['--sp-cl' as string]: cl, ['--sp-tc' as string]: tColor, ['--sp-tcl' as string]: tLight } as React.CSSProperties}>
      <SectionHeaderBar
        title={section.name}
        subtitle={section.description}
        icon={section.icon}
        color={c}
        colorLight={cl}
        hideSearch
        hideFilter
        hideSelect
        hideImportExport
        hideStats
        search={{ value: '', onChange: () => {} }}
        filtersOpen={false}
        onToggleFilters={() => {}}
      />
      {(activeTab === 'overview' || activeTab === 'dashboard') && (
        <>
          <HomeWelcomeBanner booksHref={booksHref} />
          {/* صورة القسم — نفس الغلاف الموحّد في components.css (sp-auto-5..10) */}
          <div className="sp-auto-5">
            <Img src={section.image} alt={section.name} className="sp-auto-6" />
            <div className="sp-auto-7" />
            <div className="sp-auto-8">
              <h2 className="sp-auto-9">{section.name}</h2>
              <p className="sp-auto-10">{section.description}</p>
            </div>
          </div>

          <SectionAreasGrid sectionId={section.id as SectionId} />

          <SectionDashboardInsights
            sectionId={section.id}
            sectionName={section.name}
            color={c}
            colorLight={cl}
            insights={insights}
            loading={insightsLoading}
            error={insightsError}
            onRetry={retryInsights}
            inventoryHref={inventoryHref}
            counts={totals}
          />

          <FormCard
            className="animate-slide-up sp-auto-11"
            title="إجراءات سريعة"
            subtitle="أقصر طريق لأهم العمليات"
            icon={ShoppingCart}
          ><div className="qa-strip-grid">{quickActions.map((action, index) => (<QuickActionLink key={action.label} action={action} index={index} sectionColor={c} />))}</div></FormCard>
          <div className="two-col-layout dash-equal-grid">
            <FormCard className="animate-slide-up" title={`آخر التركيبات - ${section.name}`} icon={Beaker} accent="var(--sp-violet-600)" bodyClassName="p-0"
              actions={<SectionLink label="عرض الكل" color="var(--sp-violet-600)" href={`${pathname}?tab=formulas`} />}>
              <div className="space-y-1">{formulas.slice(0, 4).map((f, i) => (<Link key={f.id || i} href={f.id ? `${base}/formulas/${encodeURIComponent(f.id)}` : `${base}/formulas`}><ListItem name={f.name} subtitle={<><span>{f.category}</span> • {f.ingredients == null ? 'عدد المكونات غير متاح' : <><CountText value={f.ingredients} /> مكون</>}</>} badge={f.status} emoji={formulaEmojis[f.name] || '🧪'} color="var(--sp-violet-600)" /></Link>))}{formulas.length === 0 && <p className="px-4 py-3 text-sm text-[var(--text-secondary)] m-0">لا توجد تركيبات بعد.</p>}</div>
            </FormCard>
            <FormCard className="animate-slide-up" title={`منتجات القسم - ${section.name}`} icon={Package} accent="var(--sp-orange-500)" bodyClassName="p-0"
              actions={<SectionLink label="عرض الكل" color="var(--sp-orange-500)" href={`${pathname}?tab=products`} />}>
              <div className="space-y-1">{products.slice(0, 4).map((p, i) => (<ListItem key={i} name={p.name} subtitle={<><span>{p.category}</span> • مخزون: {p.stock == null ? '—' : <NumberText value={p.stock} />}</>} value={p.price == null ? '—' : <MoneyAmount plain value={p.price} />} emoji="📦" color="var(--sp-orange-500)" />))}{products.length === 0 && <p className="px-4 py-3 text-sm text-[var(--text-secondary)] m-0">لا توجد منتجات بعد.</p>}</div>
            </FormCard>
            <FormCard className="animate-slide-up" title={`آخر دفعات التصنيع - ${section.name}`} icon={Factory} accent="var(--sp-cyan-600)" bodyClassName="p-0"
              actions={<SectionLink label="عرض الكل" color="var(--sp-cyan-600)" href={`${pathname}?tab=production`} />}>
              <div className="space-y-1">
                {recentProduction.slice(0,4).map((b,i)=>(
                  <ListItem key={b.id || i} name={b.product} subtitle={<>{b.qty == null ? 'الكمية غير متاحة' : <NumberText value={b.qty} />}{b.progress !== null && <> • كمية منتجة: <PercentText value={b.progress} /></>}</>} badge={b.status} emoji={<CountText value={i + 1} />} color="var(--sp-cyan-600)" />
                ))}
              {recentProduction.length === 0 && <p className="px-4 py-3 text-sm text-[var(--text-secondary)] m-0">لا توجد دفعات تصنيع بعد.</p>}</div>
            </FormCard>
          </div>
          {rawMaterials.filter(r => r.status === 'منخفض').length > 0 && (
            <FormCard className="animate-slide-up section-color-red" title="⚠️ تنبيه: مخزون منخفض" subtitle={`من ${rawMaterials.length} خامة معروضة من أصل ${totals.rawMaterials}؛ راجع قائمة المخزون لباقي الأصناف`} icon={AlertTriangle} accent="var(--sp-red-600)"
              actions={<SectionLink label="إدارة المخازن" color="var(--sp-red-600)" href={inventoryHref} />}>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {rawMaterials.filter(r => r.status === 'منخفض').map((item, index) => (
                    <div
                      key={index}
                      className="relative p-5 dsr-control border-2 border-[color:var(--c-red-500)] hover:border-[color:var(--c-red-700)] hover:shadow-xl hover:shadow-red-500/25 transition-all duration-[var(--ds-t-0p3)] overflow-hidden group animate-slide-up secp-auto-1"

                     style={{ ['--secp-dyn-1' as string]: `${1.2 + index * 0.1}s`, ['--secp-dyn-2' as string]: 'var(--sp-red-100)' }}>
                      <div className="absolute -top-10 -right-10 w-20 h-20 dsr-pill opacity-25 group-hover:scale-150 transition-transform duration-[var(--ds-t-0p5)] sp-auto-32" />
                      <div className="relative">
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="sp-auto-33">{item.name}</h3>
                          <StatusBadge status="منخفض" />
                        </div>
                        <div className="flex items-center gap-2 mb-3">
                          <ArrowDownRight className="sp-auto-34" size={22} />
                          <span className="sp-auto-35">{item.stock == null ? '—' : <NumberText value={item.stock} />}</span>
                          <span className="sp-auto-36">{item.unit}</span>
                        </div>
                        <div className="sp-auto-37">
                          الحد الأدنى: {item.min == null ? '—' : <NumberText value={item.min} />} {item.unit}
                        </div>
                        <div className="sp-auto-38">
                          <div   className="secp-auto-2" style={{ ['--secp-dyn-3' as string]: `${item.stock != null && item.min != null && item.min > 0 ? Math.max(0, Math.min((item.stock / item.min) * 100, 100)) : 0}%`, ['--secp-dyn-4' as string]: 'var(--sp-red-600)' }} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
            </FormCard>
          )}
        </>
      )}

      {(() => {
        const previews = {
          raw: { shown: rawMaterials.length, total: totals.rawMaterials, href: `${base}/raw-materials`, name: 'الخامات' },
          formulas: { shown: formulas.length, total: totals.formulas, href: `${base}/formulas`, name: 'التركيبات' },
          products: { shown: products.length, total: totals.products, href: `${base}/products`, name: 'المنتجات' },
          suppliers: { shown: suppliers.length, total: totals.suppliers, href: `${base}/suppliers`, name: 'الموردين' },
          production: { shown: recentProduction.length, total: totals.production, href: `${base}/production`, name: 'دفعات التصنيع' },
        };
        const preview = previews[activeTab as keyof typeof previews];
        return preview && preview.total > preview.shown ? <div role="note" className="rounded-lg border border-[var(--border-color)] p-4 text-sm">
          تعرض هذه الصفحة {preview.shown} من أصل {preview.total} سجلًا. البحث والتصفية هنا ضمن المعروض فقط.{' '}
          <Link href={preview.href} className="font-bold underline">افتح قائمة {preview.name} الكاملة</Link>
        </div> : null;
      })()}
      {activeTab === 'raw' && (
        <div className="space-y-6">
          <FormCard title={`المواد الخام (${rawFilterActive ? `${filteredRawMaterials.length} من ${rawMaterials.length}` : rawMaterials.length}) - ${section.name}`}
            icon={FlaskConical} accent={c}
            actions={<div className="sp-auto-43">
                <Link href={`${base}/raw-materials`} className="lab-shine bravo-sp-lab-action secp-auto-3" style={{ ['--secp-dyn-5' as string]: `var(--px-1-5) solid ${tColor}25`, ['--sp-action-color' as string]: tColor, ['--sp-action-shadow' as string]: `0 var(--px-8) var(--px-16) -4px ${tColor}66` }}>📥 استيراد</Link>
                <Button bare type="button" onClick={exportRawMaterials} className="lab-shine bravo-sp-lab-action secp-auto-3" style={{ ['--secp-dyn-5' as string]: `var(--px-1-5) solid ${tColor}25`, ['--sp-action-color' as string]: tColor, ['--sp-action-shadow' as string]: `0 var(--px-8) var(--px-16) -4px ${tColor}66` }}>📤 تصدير</Button>
                <AddButton label="إضافة مادة" color={tColor} colorLight={tLight} href={`${base}/raw-materials/new`} />
              </div>}>
            <div className="space-y-5">
              <div className="sp-auto-44">
                <div className="sp-auto-45">
                  <Search size={18} className="sp-auto-46" />
                  <TextField plain ariaLabel="بحث في المواد الخام" value={rawQuery} placeholder="🔍 ابحث بالاسم، الكود، الاسم العلمي..." className="sp-auto-47" onChange={setRawQuery} />
                </div>
                <div
                  role="button"
                  tabIndex={0}
                  aria-pressed={rawLowOnly}
                  onKeyDown={(e)=>{ if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setRawLowOnly(v => !v); } }}
                  onClick={()=>setRawLowOnly(v => !v)}
                  className="lab-shine bravo-sp-lab-action secp-auto-4"

                 style={{ ['--secp-dyn-6' as string]: `var(--px-1-5) solid ${rawLowOnly ? tColor : `${tColor}20`}`, ['--secp-dyn-7' as string]: rawLowOnly ? tColor : undefined, ['--secp-dyn-8' as string]: rawLowOnly ? 'white' : undefined, ['--sp-action-color' as string]: tColor, ['--sp-action-shadow' as string]: `0 var(--px-8) var(--px-16) calc(-1 * var(--px-4)) ${tColor}66` }}>🔧 {rawLowOnly ? 'منخفض فقط' : 'فلترة'}</div>
              </div>
              {rawFilterActive && filteredRawMaterials.length === 0 ? (
                <p className="text-center font-bold text-[color:var(--c-slate-500)] py-8">
                  لا توجد مواد خام مطابقة {rawLowOnly ? 'للفلتر «منخفض فقط»' : 'للبحث الحالي'}
                </p>
              ) : (
              <div className="table-container overflow-x-auto">
              <Table className="table">
                <THead>
                  <TR>
                    <TH className="sp-auto-48">الكود</TH>
                    <TH className="sp-auto-48">اسم المادة</TH>
                    <TH className="sp-auto-48">التصنيف</TH>
                    <TH className="sp-auto-48">السعر</TH>
                    <TH className="sp-auto-48">الكمية</TH>
                    <TH className="sp-auto-48">الحالة</TH>
                    <TH className="sp-auto-48">الإجراءات</TH>
                  </TR>
                </THead>
                <TBody>
                  {filteredRawMaterials.map((r, index) => (
                    <TableRowWithHover key={r.id || `${r.code}-${index}`} color={c} onOpen={() => setDetailsRaw(r)}>
                      <TD className="sp-auto-49">{r.code || '—'}</TD>
                      <TD>
                        <div>
                          <p className="sp-auto-50">{r.name}</p>
                          <p className="sp-auto-51">{r.unit} • علمي</p>
                        </div>
                      </TD>
                      <TD><span className="sp-auto-52">{section.name}</span></TD>
                      <TD className="sp-auto-53">{r.unitPrice !== null ? <><MoneyAmount plain value={r.unitPrice} />/{r.unit}</> : '—'}</TD>
                      <TD>
                        <div>
                          <p className="sp-auto-54">{r.stock == null ? '—' : <NumberText value={r.stock} />} {r.unit || '—'}</p>
                          <p className="sp-auto-55">محجوز: {r.reserved !== null ? <CountText value={r.reserved} /> : '—'} | متاح: {r.available !== null ? <CountText value={r.available} /> : '—'}</p>
                        </div>
                      </TD>
                      <TD><StatusBadge status={r.status} /></TD>
                      <TD>
                        <div className="sp-auto-56">

                          {r.id && <Button variant="row" bare type="button" onClick={()=> router.push(`${base}/raw-materials/${encodeURIComponent(r.id!)}/edit`)} title="تعديل" className="secp-auto-6"  style={{ ['--secp-dyn-10' as string]: 'var(--sp-amber-600)', ['--btn-c' as string]: 'var(--sp-amber-600)' }}><Pencil size={17} /><span>تعديل</span></Button>}
                          <Button variant="row" bare type="button" onClick={()=> { toast.info('حذف المادة', `انتقل لصفحة المواد الخام لحذف «${r.name}» نهائياً`); router.push(`${base}/raw-materials`); }} title="حذف" className="secp-auto-7"  style={{ ['--secp-dyn-4' as string]: 'var(--sp-red-600)', ['--btn-c' as string]: 'var(--sp-red-600)' }}><Trash2 size={17} /><span>حذف</span></Button>
                        </div>
                      </TD>
                    </TableRowWithHover>
                  ))}
                </TBody>
              </Table>
              </div>
              )}
            </div>
          </FormCard>
        </div>
      )}
      {activeTab === 'suppliers' && (
        <div className="space-y-6">
          <StatRow>
            {[
              { label: 'الموردون المعروضون', value: suppliers.length, icon: <Truck size={20} /> },
              { label: 'أرصدة الموردين المعروضين', value: suppliers.every(s => s.balance != null) ? <MoneyAmount plain value={suppliers.reduce((n, s) => n + (s.balance ?? 0), 0)} /> : '—', icon: <CreditCard size={20} /> },
              { label: 'مواد الموردين المعروضين', value: suppliers.every(s => s.materialsCount != null) ? suppliers.reduce((n, s) => n + (s.materialsCount ?? 0), 0) : '—', icon: <FlaskConical size={20} /> },
            ].map((s, i) => (
              <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} index={i} />
            ))}
          </StatRow>
          <FormCard title={`الموردون - ${section.name}`} icon={Truck} accent={c}
            actions={<div className="sp-auto-43">
                <div className="sp-auto-58">
                  <Search size={16} className="sp-auto-59" />
                  <TextField plain ariaLabel="بحث في الموردين" value={supplierQuery} placeholder="ابحث عن مورد..." className="sp-auto-60" onChange={setSupplierQuery} />
                </div>
                <AddButton label="إضافة مورد" color={c} colorLight={cl} href={`${base}/suppliers/new`} />
              </div>}>{supplierSearch.length > 0 && filteredSuppliers.length === 0 && (<p className="text-center font-bold text-[color:var(--c-slate-500)] py-8">لا يوجد موردون مطابقون لبحثك</p>)}<div className="grid grid-cols-1 sm:grid-cols-2 gap-5">{filteredSuppliers.map((s, i) => {
                  const accent = ['var(--sp-blue-600)', 'var(--sp-violet-600)', 'var(--sp-emerald-600)', 'var(--sp-amber-600)'][i % 4];
                  return (
                    <FormCard key={s.id || `${s.name}-${i}`} title={s.name} subtitle={s.material} icon={Truck} accent={accent}
                      className="sp-auto-61 hover:shadow-xl transition-all">
                      <div className="sp-auto-64">
                        <p className="sp-auto-68"><Phone size={12} /> {s.phone} • {section.name}</p>
                        <div className="sp-auto-69">
                          <div><p className="sp-auto-70">المواد</p><p className="sp-auto-71">{s.materialsCount ?? '—'}</p></div>
                          <div><p className="sp-auto-70">الرصيد</p><p className="sp-auto-71">{s.balance != null ? <MoneyAmount plain value={s.balance} /> : '—'}</p></div>
                        </div>
                        <div className="sp-auto-72">
                          {s.id && <><Link className="sp-auto-73" href={`${base}/suppliers/${encodeURIComponent(s.id)}`}>👁️ عرض التفاصيل</Link>
                          <Link className="sp-auto-74" href={`${base}/suppliers/${encodeURIComponent(s.id)}/materials`}>📦 المواد الخام</Link></>}
                        </div>
                      </div>
                    </FormCard>
                  );
                })}</div>
          </FormCard>
        </div>
      )}
      {activeTab === 'formulas' && (
        <div className="space-y-6">
          <FormCard title={`التركيبات (${formulas.length}) - ${section.name}`} icon={Beaker} accent="var(--sp-violet-600)"
            actions={<div className="sp-auto-43">
                <div className="page-header-search">
                  <Search size={15} aria-hidden="true" />
                  <TextField bare ariaLabel="بحث في التركيبات" value={formulaQuery} placeholder="ابحث في التركيبات..." className="hdr-search-input header-search-input" onChange={setFormulaQuery} />
                </div>
                <AddButton label="تركيبة جديدة" color="var(--sp-violet-600)" colorLight="var(--sp-violet-400)" href={`${base}/formulas/new`} />
              </div>}
            footer={<div className="sp-auto-76 flex items-center justify-between w-full"><span className="sp-auto-77">المعروض {formulas.length} من {totals.formulas} تركيبة في {section.name}</span><div className="sp-auto-43"><StatusBadge label={`✓ ${formulas.filter(f=>f.status==='معتمدة').length} معتمدة`} tone="green" /><StatusBadge label={`🧪 ${formulas.filter(f=>f.status==='تحت الاختبار').length} اختبار`} tone="blue" /></div></div>}>
            <div className="space-y-5">
              {formulaSearch.length > 0 && filteredFormulas.length === 0 ? (<p className="text-center font-bold text-[color:var(--c-slate-500)] py-8">لا توجد تركيبات مطابقة لبحثك</p>) : filteredFormulas.map((f, i) => (<Link key={f.id || i} href={f.id ? `${base}/formulas/${encodeURIComponent(f.id)}` : `${base}/formulas`}><ListItem name={f.name} subtitle={`${f.category} • ${f.ingredients == null ? 'عدد المكونات غير متاح' : `${f.ingredients} مكون`} • ${section.name}`} badge={f.status} emoji={formulaEmojis[f.name] || '🧪'} color="var(--sp-violet-600)" /></Link>))}
            </div>
          </FormCard>
        </div>
      )}
      {activeTab === 'formula-lab' && (
        <div className="space-y-6">
          <FormCard title={`معمل المنتجات - ${section.name}`} subtitle={`إنشاء وحساب تكاليف المنتجات - ${section.name}`} icon={Sparkles} accent="var(--sp-amber-600)"
            actions={<div className="sp-auto-43">
                <Button bare type="button" onClick={copyFormulaSummary} className="sp-auto-80" ariaLabel="نسخ ملخص التركيبات والمنتجات المعروضة">📋 نسخ الملخص</Button>
                <Button type="button" disabled={labSaving || !labMaterials} onClick={saveLabFormula}>{labSaving ? 'جاري الحفظ...' : 'حفظ مسودة التركيبة'}</Button>
                <AddButton label="فتح المعمل الكامل" color="var(--sp-amber-600)" colorLight="var(--sp-amber-400)" href={`${base}/formula-lab`} />
              </div>}>
            <p>الحساب تقريبي ويحوّل وحدات الوزن أو الحجم داخل النوع نفسه حسب معاملات قاعدة البيانات؛ لا يحوّل بين الوزن والحجم. الحفظ ينشئ مسودة بالاسم والحجم والوحدة والمكونات والنسب فقط، ولا يحفظ الأسعار أو التكاليف أو التصنيف أو التاريخ، ولا يعتمدها للتصنيع. عند تعذر تأكيد الحفظ أعد المحاولة دون تغيير البيانات لتجنب التكرار.</p>
            {labMaterialsError ? <div role="alert"><p>تعذّر تحميل قائمة خامات القسم كاملة، أو تجاوزت ٥٠٠٠ خامة. لم تُعرض قائمة ناقصة.</p><Button type="button" onClick={() => setLabLoadAttempt(n => n + 1)}>إعادة المحاولة</Button></div> : labMaterials === null ? <p role="status">جاري تحميل خامات القسم…</p> : <p>تم تحميل {labMaterials.length} خامة من القسم للاختيار. الأسعار وقت التحميل وقد تتغير.</p>}
            {savedLabId && <p role="status">حُفظت المسودة برقم {savedLabId}. <Link href={`${base}/formulas`}>فتح قائمة التركيبات</Link></p>}
            {!labEstimate.ok && <p role="alert">{labMessages[labEstimate.reason]} النتائج محجوبة حتى تصحيح البيانات.</p>}
            <span className="sr-only">لوحة حساب التركيبات</span>
          </FormCard>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FormCard className="sp-auto-81" title="معلومات التركيبة" icon={Beaker} accent="var(--sp-amber-600)" bodyClassName="sp-auto-84">
                <div><label className="sp-auto-85">اسم التركيبة</label><TextField plain placeholder={`مثال: ${formulas[0]?.name || 'تركيبة جديدة'}`} value={labName} onChange={setLabName} className="sp-auto-86" /></div>
                <div><label className="sp-auto-85">التصنيف - {section.name}</label><Select value={selectedCategory} onChange={setCategory} options={[{ value: selectedCategory, label: selectedCategory }, { value: `${section.name} - مبتكر`, label: `${section.name} - مبتكر` }]} placeholder="اختر التصنيف" /></div>
                <div><label className="sp-auto-85">حجم الطلبية</label><div className="sp-auto-43"><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={batchInput} onChange={setBatchInput} className="sp-auto-87" /><Select value={orderUnit} onChange={setOrderUnit} options={labUnits.map((unit) => ({ value: unit.id, label: unit.symbol }))} placeholder="الوحدة" /></div></div>
                <div><label className="sp-auto-85">تاريخ الإنشاء</label><TextField plain type="date" value={labDate} onChange={setLabDate} className="sp-auto-88" /></div>
            </FormCard>
            <FormCard className="sp-auto-89" title="ملخص التركيبة الحالية" icon={BarChart3} accent="var(--sp-amber-600)" bodyClassName="sp-auto-91">
                <div className="sp-auto-92"><span className="sp-auto-93">المكونات المختارة</span><span className="sp-auto-94"><CountText value={labIngredients.length} /></span></div>
                <div className="sp-auto-95"><span className="sp-auto-96">مجموع النسب</span><span className="sp-auto-97">{labIngredients.every(r => Number.isFinite(parseLabNumber(ingredientPercents[ingredientKey(r)] ?? ''))) ? <PercentText value={labIngredients.reduce((sum, r) => sum + parseLabNumber(ingredientPercents[ingredientKey(r)] ?? ''), 0)} /> : '—'}</span></div>
                <div className="sp-auto-98"><span className="sp-auto-99">حجم الطلبية</span><span className="sp-auto-100">{Number.isFinite(batchSize) ? <NumberText value={batchSize} /> : '—'} {orderUnitSymbol}</span></div>
            </FormCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FormCard className="sp-auto-81" title={`المكونات - ${section.name}`} icon={Layers} accent="var(--sp-amber-600)" bodyClassName="p-0"
              actions={<AddButton label="خامة جديدة" color="var(--sp-amber-600)" colorLight="var(--sp-amber-400)" href={`${base}/raw-materials/new`} />}>
                <Table className="table">
                  <THead><TR><TH className="sp-auto-101">المادة</TH><TH className="sp-auto-101">النسبة %</TH><TH className="sp-auto-101">الكمية</TH><TH className="sp-auto-101">التكلفة</TH><TH className="sp-auto-101">إجراء</TH></TR></THead>
                  <TBody>
                    {labIngredients.map((r)=>{
                      const key = ingredientKey(r);
                      const pct = parseLabNumber(ingredientPercents[key] ?? '');
                      const quantity = estimateIngredientQuantity(batchSize, pct);
                      const pricedQuantity = convertLabQuantity(quantity, orderUnit, r.unitId, labUnits);
                      return (
                      <TR key={key} className="sp-auto-102">
                        <TD><div className="sp-auto-103"><div className="sp-auto-104">🧪</div><span className="sp-auto-53">{r.name}</span></div></TD>
                        <TD><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={ingredientPercents[key] ?? ''} onChange={(v) => setIngredientPercents((prev) => ({ ...prev, [key]: v }))} className="sp-auto-105" ariaLabel={`نسبة ${r.name}`} /> %</TD>
                        <TD className="sp-auto-53">{Number.isFinite(batchSize) && batchSize > 0 && Number.isFinite(pct) && pct >= 0 && pct <= 100 && Number.isFinite(quantity) ? <NumberText value={quantity} /> : '—'} {orderUnitSymbol}</TD>
                        <TD className="sp-auto-106">{r.price != null && r.price >= 0 && pricedQuantity !== null && Number.isFinite(quantity) && quantity >= 0 && Number.isFinite(pricedQuantity * r.price) && pct >= 0 && pct <= 100 ? <MoneyAmount plain value={pricedQuantity! * r.price} /> : '—'}</TD>
                        <TD><Button bare type="button" onClick={() => removeLabIngredient(key)} className="sp-auto-107" ariaLabel={`إزالة ${r.name}`}>✕</Button></TD>
                      </TR>
                    );})}
                    {labIngredients.length === 0 && <TR><TD colSpan={5} className="sp-auto-108">لا توجد مكونات إضافية - ابدأ بإضافة المواد الخام للتركيبة</TD></TR>}
                  </TBody>
                </Table>
                <div className="sp-auto-109"><Select ariaLabel="اختر مادة خام لإضافتها" value={selectedIngredient} onChange={setSelectedIngredient} options={(labMaterials ?? []).filter(r => !labIngredients.some(x => ingredientKey(x) === ingredientKey(r))).map(r => ({ value: ingredientKey(r), label: `${r.name}${r.code ? ` • ${r.code}` : ''}${r.unit ? ` (${r.unit})` : ''}` }))} disabled={!labMaterials} placeholder="اختر مادة خام" /><Button bare type="button" onClick={addLabIngredient} className="sp-auto-110"><Plus size={16} /> إضافة مكون</Button></div>
            </FormCard>

            <div className="space-y-4">
              <FormCard className="sp-auto-89" title="حساب التكلفة" icon={Calculator} accent="var(--sp-amber-600)" bodyClassName="sp-auto-111">
                  <div><label className="sp-auto-112">تكلفة المواد الخام</label><div className="sp-auto-113"><TextField plain readOnly value={labEstimate.ok ? formatDisplayNumber(labEstimate.raw, 2) : '—'} className="sp-auto-114" ariaLabel="تكلفة المواد الخام" /><span className="sp-auto-115">{currencySymbol()}</span></div></div>
                  <div><label className="sp-auto-112">تكلفة التعبئة والتغليف</label><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={labCostInputs.packaging} onChange={(v) => setLabCostInputs((prev) => ({ ...prev, packaging: v }))} className="sp-auto-116" /></div>
                  <div><label className="sp-auto-112">تكلفة العمالة</label><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={labCostInputs.labor} onChange={(v) => setLabCostInputs((prev) => ({ ...prev, labor: v }))} className="sp-auto-116" /></div>
                  <div><label className="sp-auto-112">تكلفة الكهرباء</label><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={labCostInputs.electricity} onChange={(v) => setLabCostInputs((prev) => ({ ...prev, electricity: v }))} className="sp-auto-116" /></div>
                  <div><label className="sp-auto-112">المصروفات العامة</label><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={labCostInputs.overhead} onChange={(v) => setLabCostInputs((prev) => ({ ...prev, overhead: v }))} className="sp-auto-116" /></div>
                  <div><label className="sp-auto-112">نسبة الفاقد المتوقع %</label><div className="sp-auto-117"><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={labCostInputs.lossPct} onChange={(v) => setLabCostInputs((prev) => ({ ...prev, lossPct: v }))} className="sp-auto-118" /><span className="sp-auto-119">{Number.isFinite(labCosts.lossPct) ? labCosts.lossPct : '—'}%</span></div></div>
                  <div className="sp-auto-120"><div className="sp-auto-121"><span className="sp-auto-99">تكلفة الفاقد</span><span className="sp-auto-100">{labEstimate.ok ? <MoneyAmount plain value={labEstimate.loss} /> : '—'}</span></div></div>
            </FormCard>

              <FormCard className="sp-auto-122" title="ملخص التكلفة" icon={Receipt} accent="var(--sp-amber-600)" bodyClassName="sp-auto-125">
                  <div className="sp-auto-126"><span className="sp-auto-127">المواد الخام</span><span className="sp-auto-54">{labEstimate.ok ? <MoneyAmount plain value={labEstimate.raw} /> : '—'}</span></div>
                  <div className="sp-auto-126"><span className="sp-auto-127">الفاقد ({Number.isFinite(labCosts.lossPct) ? labCosts.lossPct : '—'}%)</span><span className="sp-auto-54">{labEstimate.ok ? <MoneyAmount plain value={labEstimate.loss} /> : '—'}</span></div>
                  <div className="sp-auto-126"><span className="sp-auto-127">التعبئة والتغليف</span><span className="sp-auto-54">{Number.isFinite(labCosts.packaging) ? <MoneyAmount plain value={labCosts.packaging} /> : '—'}</span></div>
                  <div className="sp-auto-126"><span className="sp-auto-127">العمالة</span><span className="sp-auto-54">{Number.isFinite(labCosts.labor) ? <MoneyAmount plain value={labCosts.labor} /> : '—'}</span></div>
                  <div className="sp-auto-126"><span className="sp-auto-127">الكهرباء</span><span className="sp-auto-54">{Number.isFinite(labCosts.electricity) ? <MoneyAmount plain value={labCosts.electricity} /> : '—'}</span></div>
                  <div className="sp-auto-126"><span className="sp-auto-127">المصروفات العامة</span><span className="sp-auto-54">{Number.isFinite(labCosts.overhead) ? <MoneyAmount plain value={labCosts.overhead} /> : '—'}</span></div>
                  <div className="sp-auto-128" />
                  <div className="sp-auto-121"><span className="sp-auto-129">إجمالي التكلفة</span><span className="sp-auto-130">{labEstimate.ok ? <MoneyAmount plain value={labEstimate.total} /> : '—'}</span></div>
                  <div className="sp-auto-121"><span className="sp-auto-93">تكلفة الوحدة</span><span className="sp-auto-131">{labEstimate.ok ? <>{formatMoneyLean(labEstimate.unitCost, { bare: true })}/{orderUnitSymbol}</> : '—'}</span></div>
            </FormCard>

              <FormCard className="sp-auto-132" title="سعر البيع" icon={DollarSign} accent="var(--sp-amber-600)" bodyClassName="sp-auto-91">
                  <div><label className="sp-auto-112">نسبة الزيادة على التكلفة %</label><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={labCostInputs.marginPct} onChange={(v) => setLabCostInputs((prev) => ({ ...prev, marginPct: v }))} className="sp-auto-135" /></div>
                  <div className="sp-auto-136"><p className="sp-auto-137">سعر البيع المقترح</p><p className="sp-auto-138">{labEstimate.ok ? <><MoneyAmount plain value={labEstimate.price} /> / {orderUnitSymbol}</> : '—'}</p></div>
                  <div className="sp-auto-139"><p className="sp-auto-140">الربح المتوقع للطلبية</p><p className="sp-auto-141">{labEstimate.ok ? <MoneyAmount plain value={labEstimate.profit} /> : '—'}</p></div>
            </FormCard>
            </div>
          </div>
        </div>
      )}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <StatRow>
            {[
              { label: 'المنتجات المعروضة', value: products.length, icon: <Package size={20} /> },
              { label: 'قيمة المعروض بسعر البيع', value: products.every(p => p.price != null && p.stock != null) ? <MoneyAmount plain value={products.reduce((s, p) => s + p.price! * p.stock!, 0)} /> : '—', icon: <DollarSign size={20} /> },
              { label: 'مخزون منخفض', value: products.filter(p => p.isLow).length, icon: <AlertTriangle size={20} /> },
              { label: 'غير منخفض', value: products.filter(p => p.isLow === false).length, icon: <CheckCircle size={20} /> },
            ].map((s, i) => (
              <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} index={i} />
            ))}
          </StatRow>
          <SectionTableCard
            title={`المنتجات (${filteredProducts.length !== products.length ? `${filteredProducts.length} من ${products.length}` : products.length}) - ${section.name}`}
            subtitle="قائمة المنتجات والأسعار والمخزون"
            icon={Package}
            actions={
              <>
                <div className="sp-auto-58"><Search size={16} className="sp-auto-59" /><TextField plain ariaLabel="بحث في المنتجات" value={productQuery} placeholder="ابحث في المنتجات..." className="sp-auto-142" onChange={setProductQuery} /></div>
                <AddButton label="منتج جديد" color={c} colorLight={cl} href={`${base}/products/new`} />
              </>
            }
            sectionId={section.id}
            color={c}
          >
            <div className="sp-auto-75">
              {['الكل', ...Array.from(new Set(products.map((p) => p.category).filter(Boolean)))].map((cat) => {
                const active = productCategory === cat;
                return (
                  <Button
                    bare
                    key={cat}
                    type="button"
                    role="button"
                    ariaPressed={active}
                    onClick={() => setProductCategory(cat)}
                    className="secp-auto-9"
                    style={{ ['--secp-dyn-12' as string]: active ? c : 'var(--sp-slate-100)', ['--secp-dyn-13' as string]: active ? 'var(--sp-white)' : 'var(--sp-slate-600)', ['--secp-dyn-14' as string]: `var(--px-1-5) solid ${active ? c : 'var(--sp-slate-200)'}` }}
                  >{cat}</Button>
                );
              })}
            </div>
            {filteredProducts.length === 0 ? (
              <p className="text-center font-bold text-[color:var(--c-slate-500)] py-8">لا توجد منتجات مطابقة للبحث أو التصنيف</p>
            ) : (
            <Table className="table">
              <THead><TR><TH className="sp-auto-101">المنتج</TH><TH className="sp-auto-101">التصنيف</TH><TH className="sp-auto-101">السعر</TH><TH className="sp-auto-101">المخزون</TH><TH className="sp-auto-101">القيمة</TH><TH className="sp-auto-101">الحالة</TH><TH className="sp-auto-101">إجراءات</TH></TR></THead>
              <TBody>{filteredProducts.map((p, i) => (<TableRowWithHover key={p.id || i} color={c} onOpen={() => router.push(p.id ? `${base}/products/${encodeURIComponent(p.id)}` : `${base}/products`)}><TD><div className="sp-auto-143"><span className="sp-auto-144">📦</span><div><p className="sp-auto-71">{p.name}</p><p className="sp-auto-145">{section.name}</p></div></div></TD><TD><StatusBadge label={p.category || 'غير مصنف'} tone="indigo" /></TD><TD className="sp-auto-106">{p.price == null ? '—' : <MoneyAmount plain value={p.price} />}</TD><TD className="secp-auto-10" style={{ ['--secp-dyn-15' as string]: p.isLow == null ? 'var(--sp-slate-600)' : p.isLow ? 'var(--sp-amber-600)' : 'var(--sp-green-700)' }}>{p.stock == null ? '—' : <NumberText value={p.stock} />}</TD><TD className="sp-auto-53">{p.price == null || p.stock == null ? '—' : <MoneyAmount plain value={p.price*p.stock} />}</TD><TD><StatusBadge status={p.isLow == null ? 'غير محدد' : p.isLow ? 'منخفض' : 'متوفر'} /></TD><TD><div className="sp-auto-146">{p.id && <ButtonLink variant="row" href={`${base}/products/${encodeURIComponent(p.id)}/edit`} title="تعديل منتج" aria-label="تعديل منتج"><Pencil size={17} /><span>تعديل</span></ButtonLink>}</div></TD></TableRowWithHover>))}</TBody>
            </Table>
            )}
          </SectionTableCard>
        </div>
      )}
      {activeTab === 'production' && (
        <div className="space-y-6">
          <StatRow>
            {[
              { label: 'الطلبيات المعروضة', value: recentProduction.length, icon: <Factory size={20} /> },
              { label: 'قيد التصنيع', value: recentProduction.filter(b => b.status === 'جاري').length, icon: <Clock size={20} /> },
              { label: 'مكتملة', value: recentProduction.filter(b => b.status === 'مكتمل').length, icon: <CheckCircle size={20} /> },
              { label: 'فحص جودة', value: recentProduction.filter(b => b.status === 'فحص جودة').length, icon: <AlertTriangle size={20} /> },
            ].map((s, i) => (
              <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} index={i} />
            ))}
          </StatRow>
          <SectionTableCard
            title={`التصنيع - ${section.name} (${filteredProduction.length !== recentProduction.length ? `${filteredProduction.length} من ${recentProduction.length}` : recentProduction.length})`}
            subtitle="طلبات الإنتاج ومراحل التنفيذ"
            icon={Factory}
            actions={
              <>
                <div className="sp-auto-58"><Search size={16} className="sp-auto-59" /><TextField plain ariaLabel="بحث في التصنيع" value={productionQuery} placeholder="ابحث برقم الطلبية أو المنتج..." className="sp-auto-142" onChange={setProductionQuery} /></div>
                <AddButton label="بدء تصنيع" color={c} colorLight={cl} href={`${base}/production/new`} />
              </>
            }
            sectionId={section.id}
            color={c}
          >
            <div className="sp-auto-75">
              {['الكل', ...Array.from(new Set(recentProduction.map((b) => b.status).filter(Boolean)))].map((st) => {
                const active = productionStatus === st;
                return (
                  <Button
                    bare
                    key={st}
                    type="button"
                    role="button"
                    ariaPressed={active}
                    onClick={() => setProductionStatus(st)}
                    className="secp-auto-11"
                    style={{ ['--secp-dyn-12' as string]: active ? c : 'var(--sp-slate-100)', ['--secp-dyn-13' as string]: active ? 'var(--sp-white)' : 'var(--sp-slate-600)', ['--secp-dyn-14' as string]: `var(--px-1-5) solid ${active ? c : 'var(--sp-slate-200)'}` }}
                  >{st}</Button>
                );
              })}
            </div>
            {filteredProduction.length === 0 ? (
              <p className="text-center font-bold text-[color:var(--c-slate-500)] py-8">لا توجد طلبات تصنيع مطابقة للبحث أو الحالة</p>
            ) : (
            <Table className="table">
              <THead><TR><TH className="sp-auto-101">رقم الطلبية</TH><TH className="sp-auto-101">المنتج</TH><TH className="sp-auto-101">الكمية</TH><TH className="sp-auto-101">الكمية المنتجة</TH><TH className="sp-auto-101">الحالة</TH><TH className="sp-auto-101">المسؤول</TH><TH className="sp-auto-101">إجراءات</TH></TR></THead>
              <TBody>{filteredProduction.map((b, i) => (<TableRowWithHover key={b.id || i} color={c} onOpen={() => router.push(b.id ? `${base}/production/${encodeURIComponent(b.id)}` : `${base}/production`)}><TD className="sp-auto-148">{b.batch}</TD><TD><div><p className="sp-auto-71">{b.product}</p><p className="sp-auto-145">{section.name}</p></div></TD><TD className="sp-auto-53">{b.qty == null ? '—' : <NumberText value={b.qty} />}</TD><TD>{b.progress !== null ? <><ProgressBar progress={Math.min(100, b.progress)} color={c} colorLight={cl} /><span>الكمية المنتجة: <PercentText value={b.progress} /></span></> : '—'}</TD><TD><StatusBadge status={b.status} /></TD><TD className="sp-auto-149">—</TD><TD><div className="sp-auto-146">{b.id && <ButtonLink variant="row" href={`${base}/production/${encodeURIComponent(b.id)}/edit`} title="تعديل الطلبية" aria-label="تعديل الطلبية"><Pencil size={17} /><span>تعديل</span></ButtonLink>}</div></TD></TableRowWithHover>))}</TBody>
            </Table>
            )}
          </SectionTableCard>
        </div>
      )}
      {(activeTab === 'sales' || activeTab === 'invoices' || activeTab === 'customers') && (
        <SectionTradeTab key={`${section.id}-${activeTab}`} sectionId={section.id as SectionId}
          sectionName={section.name} color={c} colorLight={cl} tab={activeTab} />
      )}
      {activeTab === 'reports' && (insightsLoading ? <p role="status">جاري تحميل التقارير…</p> : insightsError || !insights ?
        <div role="alert"><p>تعذّر تحميل بيانات التقارير كاملة. قد تكون البيانات تغيّرت أثناء التحميل أو تجاوزت حد ٥٠٠٠ سجل لكل قائمة؛ افتح التقارير التفصيلية أو أعد المحاولة.</p><Button type="button" onClick={retryInsights}>إعادة المحاولة</Button></div> :
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormCard className="sp-auto-160" title="صافي المبيعات الشهرية" subtitle={`آخر 6 أشهر - ${section.name}`} icon={TrendingUp} accent="var(--sp-emerald-600)">
              {insights.sales.monthly.length ? <Table className="table"><THead><TR><TH>الشهر</TH><TH>صافي المبيعات</TH><TH>المصروفات</TH></TR></THead>
                <TBody>{insights.sales.monthly.map((m) => <TR key={m.month}><TD>{m.month}</TD><TD><MoneyAmount plain value={m.sales} /></TD><TD><MoneyAmount plain value={m.cost} /></TD></TR>)}</TBody></Table>
                : <p>لا توجد بيانات شهرية متاحة.</p>}
            </FormCard>
            <FormCard className="sp-auto-163" title="المبيعات بعد التكلفة والمصروفات" subtitle={`هذا الشهر - ${section.name}`} icon={DollarSign} accent="var(--sp-green-600)">
              <p className="sp-auto-164"><MoneyAmount plain value={insights.sales.profit} /></p>
            </FormCard>
            <FormCard className="sp-auto-165" title="نسبة الدفعات المكتملة" subtitle={`${insights.production.completed} مكتمل / ${insights.production.total} إجمالي الدفعات المسجلة`} icon={PackageCheck} accent="var(--sp-amber-600)">
              {productionCompletion(insights.production) !== null ? <><ProgressBar progress={Math.round(productionCompletion(insights.production)!)} color="var(--sp-amber-600)" colorLight="var(--sp-amber-400)" /><p><PercentText value={productionCompletion(insights.production)!} /></p></> : <p>لا توجد دفعات مسجلة لحساب النسبة.</p>}
            </FormCard>
          </div>
          <div className="two-col-layout">
            <FormCard className="sp-auto-39" title={`تقرير المبيعات - ${section.name}`} icon={BarChart3} accent="var(--sp-emerald-600)">
              <div className="sp-auto-84">
                <div className="sp-auto-168"><p className="sp-auto-169">صافي المبيعات هذا الشهر</p><p className="sp-auto-170"><MoneyAmount plain value={insights?.sales.net ?? 0} /></p></div>
                <div className="sp-auto-171"><p className="sp-auto-169">المبيعات بعد التكلفة والمصروفات</p><p className="sp-auto-172"><MoneyAmount plain value={insights?.sales.profit ?? 0} /></p></div>
              </div>
            </FormCard>
            <FormCard className="sp-auto-39" title={`تقرير المخزون - ${section.name}`} icon={Warehouse} accent="var(--sp-cyan-600)">
              <div className="sp-auto-92"><span>القيمة التقديرية بالأسعار المسجلة</span><span className="sp-auto-94">{insights.inventory.value == null ? 'غير متاحة: بيانات تكلفة أو كمية ناقصة' : <MoneyAmount plain value={insights.inventory.value} />}</span></div>
            </FormCard>
          </div>
        </div>
      )}
      {(activeTab === 'academy' || activeTab === 'books') && (
        <SectionLearningTab key={`${section.id}-${activeTab}`} sectionId={section.id as SectionId}
          color={c} colorLight={cl} tab={activeTab} />
      )}
      {activeTab === 'settings' && (
        <FormCard title={`إعدادات قسم ${section.name}`} icon={Settings} accent={c}>
          <p>تخصيص اسم القسم وتنبيهات المخزون والأمان لكل قسم غير مفعّل بعد. لم نغيّر أي إعدادات محفوظة سابقًا.</p>
          <p>للإعدادات العامة المتاحة حاليًا افتح صفحة الإعدادات.</p>
          <AddButton label="الإعدادات العامة" href="/settings" color={c} colorLight={cl} />
        </FormCard>
      )}
      {/* نافذة تفاصيل المادة الخام — تعرض كل بيانات العنصر بدل صفحة جديدة */}
      <EntityDetailsModal
        open={!!detailsRaw}
        onClose={() => setDetailsRaw(null)}
        kind="raw-material"
        id={detailsRaw?.code || detailsRaw?.name || null}
        initialData={toDetailsData(detailsRaw && {
          id: detailsRaw.code || detailsRaw.name,
          code: detailsRaw.code || '',
          name: detailsRaw.name,
          scientificName: detailsRaw.scientificName,
          unitSymbol: detailsRaw.unit,
          currentQuantity: detailsRaw.stock == null ? null : String(detailsRaw.stock),
          minStock: detailsRaw.min == null ? null : String(detailsRaw.min),
          status: detailsRaw.status,
        })}
      />
    </div>
  );
}
