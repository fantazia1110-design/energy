'use client';
import StatRow from '@/design/primitives/StatRow';

import { ButtonLink } from '@/design/primitives/Button';
import { UNIT_KG } from '@/lib/unit-defaults';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import { CountText, MoneyAmount, NumberText, PercentText } from '@/design/primitives/Text';
import { useToast } from '@/design/primitives/feedback/Toast';
import { formatCurrency } from '@/lib/utils';
import { currencySymbol, formatMoneyLean, formatPercent, formatQty, formatNumber as formatDisplayNumber } from '@/lib/display-format';
import { putSetting } from '@/lib/client-csrf';
import { downloadJson } from '@/lib/download-file';
import { baseUnitOf } from '@/lib/measurement-units';
import { useAllUnits } from '@/lib/units';

/** وحدة الوزن الأساسية من الإعدادات — تُستخدم في بطاقات المعاينة الثابتة */
const baseWeightUnit = baseUnitOf('weight')?.symbol || '';
import {
  AlertTriangle,
  ArrowDownRight,
  Award,
  BarChart3, Beaker, Bell, BookOpen, Calculator, Calendar, CheckCircle,
  Clock, CreditCard, DollarSign,
  Factory, FileText, FlaskConical, GraduationCap,
  Layers,
  Mail, Package, PackageCheck, Palette, Phone,
  PlayCircle, Plus, Receipt, Save, Search, Settings, Shield, ShoppingCart, Sparkles, Star,
  TrendingUp,
  Truck,
  Users, Warehouse,
  Eye, Pencil, Trash2,
  XCircle
} from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import React, { useEffect, useMemo, useState } from 'react';
import { Img } from '@/design/primitives/Image';
import { FormCard } from '@/design/primitives/Card';
import Select from '@/design/primitives/field/Select';
import { TextField, Checkbox } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { Table, THead, TBody, TR, TH, TD } from '@/design/primitives/Table';
import EntityDetailsModal, { toDetailsData } from '@/design/primitives/overlay/EntityDetailsModal';

import { QuickActionLink, SectionLink, AddButton, SectionTableCard, ListItem, TableRowWithHover, ProgressBar, type SectionPageProps, type LabItem, type AcademyCourse, type BookItem } from './SectionPage.parts';
import SectionHeaderBar from './SectionHeaderBar';
import HomeWelcomeBanner from './HomeWelcomeBanner';
import SectionAreasGrid from './SectionAreasGrid';
import SectionDashboardInsights from './SectionDashboardInsights';
import { useSectionInsights } from '@/lib/use-section-insights';
import { buildSectionNav } from '@/config/navigation';
import type { SectionId } from '@/config/sections';

type RawMaterialRow = SectionPageProps['rawMaterials'][number] & { id?: string | number };
type SectionPreferences = {
  name: string;
  description: string;
  lowStockAlerts: boolean;
  confirmBeforeDelete: boolean;
};

export default function SectionPage({ section, rawMaterials, formulas, products, suppliers, recentProduction, sales = [], invoices = [], customers = [], labExperiments = [], academyCourses = [], books = [], formulaEmojis = {} }: SectionPageProps) {
  const router = useRouter();
  const toast = useToast();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const activeTab = searchParams.get('tab') || 'overview';
  const { insights, loading: insightsLoading, error: insightsError, retry: retryInsights } = useSectionInsights(section.id);
  const { symbols: unitSymbols } = useAllUnits();
  const [category, setCategory] = useState<string>();
  const [orderUnit, setOrderUnit] = useState(unitSymbols[0] || UNIT_KG);
  const [rawQuery, setRawQuery] = useState('');
  const [rawLowOnly, setRawLowOnly] = useState(false);
  const [detailsRaw, setDetailsRaw] = useState<SectionPageProps['rawMaterials'][number] | null>(null);
  const [supplierQuery, setSupplierQuery] = useState('');
  const [formulaQuery, setFormulaQuery] = useState('');
  const [productQuery, setProductQuery] = useState('');
  const [productCategory, setProductCategory] = useState('الكل');
  const [productionQuery, setProductionQuery] = useState('');
  const [productionStatus, setProductionStatus] = useState('الكل');
  const preferencesKey = `section.preferences.${section.id}`;
  const [preferences, setPreferences] = useState<SectionPreferences>({
    name: section.name,
    description: section.description,
    lowStockAlerts: true,
    confirmBeforeDelete: true,
  });

  // معمل المنتجات: حالة محلية محسوبة من بيانات القسم المعروضة (بلا تخزين أو واجهة جديدة)
  const labInitialIngredients = rawMaterials.slice(0, 3);
  const [labName, setLabName] = useState(formulas[0]?.name || '');
  const [labDate, setLabDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [batchSize, setBatchSize] = useState(100);
  const [labIngredients, setLabIngredients] = useState(labInitialIngredients);
  const [ingredientPercents, setIngredientPercents] = useState<Record<string, number>>(() =>
    Object.fromEntries(labInitialIngredients.map((r, i) => [r.code || r.name, 10 + i * 5])));
  const [labCosts, setLabCosts] = useState({ packaging: 0, labor: 0, electricity: 0, overhead: 0, lossPct: 3, marginPct: 25 });

  const ingredientKey = (r: SectionPageProps['rawMaterials'][number]) => r.code || r.name;
  const ingredientIndex = (r: SectionPageProps['rawMaterials'][number]) =>
    rawMaterials.findIndex((x) => (x.code || x.name) === ingredientKey(r));
  const labRawCost = labIngredients.reduce((sum, r, i) => {
    const pct = Number(ingredientPercents[ingredientKey(r)]) || 0;
    /* السعر الحقيقي من /api/raw-materials (currentPrice)، لا رقم تقديري من ترتيب القائمة */
    const unitCost = Number(r.price) || 0;
    return sum + pct * unitCost;
  }, 0);
  const labLossCost = labRawCost * ((Number(labCosts.lossPct) || 0) / 100);
  const labTotalCost = labRawCost + labLossCost
    + (Number(labCosts.packaging) || 0) + (Number(labCosts.labor) || 0)
    + (Number(labCosts.electricity) || 0) + (Number(labCosts.overhead) || 0);
  const labUnitCost = batchSize > 0 ? labTotalCost / batchSize : 0;
  const labPrice = labUnitCost * (1 + (Number(labCosts.marginPct) || 0) / 100);
  const labProfit = labPrice * batchSize - labTotalCost;

  const addLabIngredient = () => {
    const next = rawMaterials.find((r) => !labIngredients.some((x) => ingredientKey(x) === ingredientKey(r)));
    if (!next) {
      toast.info('المكونات', 'كل المواد الخام المتاحة مضافة بالفعل');
      return;
    }
    setLabIngredients((prev) => [...prev, next]);
    setIngredientPercents((prev) => ({ ...prev, [ingredientKey(next)]: 5 }));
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
        .map((r, i) => ({
          ...r,
          code: r.code || `RM-${String(i + 1).padStart(3, '0')}`,
          scientificName: r.scientificName ?? '',
          unitPrice: 50 + i * 10,
          reserved: Math.floor(r.stock * 0.2),
          available: Math.floor(r.stock * 0.8),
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

  /** تفضيلات محلية لهذا القسم فقط — لا تغيّر إعدادات القسم العامة. */
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/settings?key=${encodeURIComponent(preferencesKey)}`, { method: 'GET', cache: 'no-store' });
        if (!res.ok) return;
        const json = await res.json() as { values?: Record<string, unknown> };
        const stored = json.values?.[preferencesKey] as Partial<SectionPreferences> | undefined;
        if (!active || !stored) return;
        setPreferences((prev) => ({
          name: typeof stored.name === 'string' ? stored.name : prev.name,
          description: typeof stored.description === 'string' ? stored.description : prev.description,
          lowStockAlerts: typeof stored.lowStockAlerts === 'boolean' ? stored.lowStockAlerts : prev.lowStockAlerts,
          confirmBeforeDelete: typeof stored.confirmBeforeDelete === 'boolean' ? stored.confirmBeforeDelete : prev.confirmBeforeDelete,
        }));
      } catch {
        /* تعذّر القراءة — نحتفظ بالقيم الافتراضية */
      }
    })();
    return () => { active = false; };
  }, [preferencesKey]);

  const savePreferences = async () => {
    try {
      const res = await putSetting(preferencesKey, preferences);
      if (!res?.ok) {
        toast.error('تعذّر حفظ الإعدادات', 'تحقق من الصلاحيات وحاول مرة أخرى');
        return;
      }
      toast.success('تم حفظ الإعدادات', 'تم حفظ تفضيلات هذا القسم فقط');
    } catch {
      toast.error('تعذّر حفظ الإعدادات', 'تعذّر الاتصال بالخادم');
    }
  };

  /** نسخ ملخص التركيبات والمنتجات المعروضة في اللوحة إلى الحافظة. */
  const copyFormulaSummary = async () => {
    const summary = [
      `ملخص ${section.name}`,
      'التركيبات:',
      ...formulas.map((f, i) => `${i + 1}. ${f.name} — ${f.category} (${f.ingredients} مكون) — ${f.status}`),
      'المنتجات:',
      ...products.map((p, i) => `${i + 1}. ${p.name} — ${p.category} — ${formatCurrency(p.price)} — مخزون ${p.stock}`),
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
    { label: 'إضافة مادة خام', href: `?tab=raw`, icon: <FlaskConical size={24} />, color: c, colorLight: cl },
    { label: 'تركيبة جديدة', href: `?tab=formula-lab`, icon: <Beaker size={24} />, color: 'var(--sp-violet-600)', colorLight: 'var(--sp-violet-400)' },
    { label: 'بدء تصنيع', href: `?tab=production`, icon: <Factory size={24} />, color: 'var(--sp-cyan-600)', colorLight: 'var(--sp-cyan-400)' },
    { label: 'فاتورة جديدة', href: `?tab=invoices`, icon: <FileText size={24} />, color: 'var(--sp-orange-600)', colorLight: 'var(--sp-orange-500)' },
    { label: 'التقارير', href: `${base}/reports`, icon: <BarChart3 size={24} />, color: 'var(--sp-emerald-600)', colorLight: 'var(--sp-emerald-400)' },
    { label: 'المخزون', href: inventoryHref, icon: <Warehouse size={24} />, color: 'var(--sp-orange-600)', colorLight: 'var(--sp-orange-500)' },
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
  const invoicesData = invoices.length ? invoices : (sales.length ? sales.map(s => ({ id: s.id, number: s.invoiceNumber, customer: s.customer, total: s.total, paid: s.paid, remaining: s.total - s.paid, status: s.status, date: s.date, dueDate: s.date })) : []);
  const customersData = customers.length ? customers : [];
  const labData: LabItem[] = labExperiments.length ? labExperiments : formulas.slice(0,4).map((f,i)=>({ id: String(i+1), name: f.name, category: f.category, status: i===0?'مكتمل':i===1?'قيد التجربة':'مخطط', progress: i===0?100:i===1?65:20, ingredients: f.ingredients, result: i===0?'ناجح':i===1?'قيد الاختبار':'-', date: '2026-01-15' }));
  const academyData: AcademyCourse[] = academyCourses.length ? academyCourses : [
    { id: '1', title: `أساسيات ${section.name}`, instructor: 'د. أحمد الكيميائي', duration: '2:30:00', level: 'مبتدئ', progress: 75, enrolled: 156, status: 'قيد التقدم' },
    { id: '2', title: `تركيبات ${section.name} المتقدمة`, instructor: 'م. سارة', duration: '4:15:00', level: 'متقدم', progress: 40, enrolled: 89, status: 'قيد التقدم' },
    { id: '3', title: `السلامة في ${section.name}`, instructor: 'د. محمد', duration: '1:45:00', level: 'مبتدئ', progress: 100, enrolled: 203, status: 'مكتمل' },
  ];
  const booksData: BookItem[] = books.length ? books : [
    { id: '1', title: `دليل ${section.name} الشامل`, author: 'د. أحمد', category: section.name, pages: 250, rating: 4.8, status: 'متاح' },
    { id: '2', title: `تركيبات ${section.name} العملية`, author: 'م. سارة', category: section.name, pages: 180, rating: 4.6, status: 'متاح' },
    { id: '3', title: `كيمياء ${section.name}`, author: 'د. محمد', category: 'كيمياء', pages: 320, rating: 4.9, status: 'متاح' },
  ];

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
            counts={{ products: products.length, formulas: formulas.length, rawMaterials: rawMaterials.length, suppliers: suppliers.length }}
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
              <div className="space-y-1">{formulas.slice(0, 4).map((f, i) => (<ListItem key={i} name={f.name} subtitle={<><span>{f.category}</span> • <CountText value={f.ingredients} /> مكون</>} badge={f.status} emoji={formulaEmojis[f.name] || '🧪'} color="var(--sp-violet-600)" />))}{formulas.length === 0 && <p className="px-4 py-3 text-sm text-[var(--text-secondary)] m-0">لا توجد تركيبات بعد.</p>}</div>
            </FormCard>
            <FormCard className="animate-slide-up" title={`آخر المنتجات - ${section.name}`} icon={Package} accent="var(--sp-orange-500)" bodyClassName="p-0"
              actions={<SectionLink label="عرض الكل" color="var(--sp-orange-500)" href={`${pathname}?tab=products`} />}>
              <div className="space-y-1">{products.slice(0, 4).map((p, i) => (<ListItem key={i} name={p.name} subtitle={<><span>{p.category}</span> • مخزون: <CountText value={p.stock} /></>} value={<MoneyAmount plain value={p.price} />} emoji="📦" color="var(--sp-orange-500)" />))}{products.length === 0 && <p className="px-4 py-3 text-sm text-[var(--text-secondary)] m-0">لا توجد منتجات بعد.</p>}</div>
            </FormCard>
            <FormCard className="animate-slide-up" title={`التصنيع الجاري - ${section.name}`} icon={Factory} accent="var(--sp-cyan-600)" bodyClassName="p-0"
              actions={<SectionLink label="عرض الكل" color="var(--sp-cyan-600)" href={`${pathname}?tab=production`} />}>
              <div className="space-y-1">
                {recentProduction.slice(0,4).map((b,i)=>(
                  <ListItem key={i} name={b.product} subtitle={<><NumberText value={b.qty} /> • <PercentText value={b.progress} /></>} badge={b.status} emoji={<CountText value={i + 1} />} color="var(--sp-cyan-600)" />
                ))}
              {recentProduction.length === 0 && <p className="px-4 py-3 text-sm text-[var(--text-secondary)] m-0">لا توجد دفعات تصنيع جارية.</p>}</div>
            </FormCard>
          </div>
          {rawMaterials.filter(r => r.status === 'منخفض').length > 0 && (
            <FormCard className="animate-slide-up section-color-red" title="⚠️ تنبيه: مخزون منخفض" icon={AlertTriangle} accent="var(--sp-red-600)"
              actions={<SectionLink label="إدارة المخازن" color="var(--sp-red-600)" href={inventoryHref} />}>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {rawMaterials.filter(r => r.status === 'منخفض').map((item, index) => (
                    <div
                      key={index}
                      className="relative p-5 dsr-control border-2 border-[color:var(--c-red-500)] hover:border-[color:var(--c-red-700)] hover:shadow-xl hover:shadow-red-500/25 transition-all duration-300 overflow-hidden group animate-slide-up secp-auto-1"
                      
                     style={{ ['--secp-dyn-1' as string]: `${1.2 + index * 0.1}s`, ['--secp-dyn-2' as string]: 'var(--sp-red-100)' }}>
                      <div className="absolute -top-10 -right-10 w-20 h-20 dsr-pill opacity-25 group-hover:scale-150 transition-transform duration-500 sp-auto-32" />
                      <div className="relative">
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="sp-auto-33">{item.name}</h3>
                          <StatusBadge status="منخفض" />
                        </div>
                        <div className="flex items-center gap-2 mb-3">
                          <ArrowDownRight className="sp-auto-34" size={22} />
                          <span className="sp-auto-35"><CountText value={item.stock} /></span>
                          <span className="sp-auto-36">{item.unit}</span>
                        </div>
                        <div className="sp-auto-37">
                          الحد الأدنى: <CountText value={item.min} /> {item.unit}
                        </div>
                        <div className="sp-auto-38">
                          <div   className="secp-auto-2" style={{ ['--secp-dyn-3' as string]: `${Math.min((item.stock / item.min) * 100, 100)}%`, ['--secp-dyn-4' as string]: 'var(--sp-red-600)' }} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
            </FormCard>
          )}
        </>
      )}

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
                  {filteredRawMaterials.map((r) => (
                    <TableRowWithHover key={r.code} color={c}>
                      <TD className="sp-auto-49">{r.code}</TD>
                      <TD>
                        <div>
                          <p className="sp-auto-50">{r.name}</p>
                          <p className="sp-auto-51">{r.unit} • علمي</p>
                        </div>
                      </TD>
                      <TD><span className="sp-auto-52">{section.name}</span></TD>
                      <TD className="sp-auto-53"><MoneyAmount plain value={r.unitPrice} />/{r.unit}</TD>
                      <TD>
                        <div>
                          <p className="sp-auto-54"><CountText value={r.stock} /> {r.unit}</p>
                          <p className="sp-auto-55">محجوز: <CountText value={r.reserved} /> | متاح: <CountText value={r.available} /></p>
                        </div>
                      </TD>
                      <TD><StatusBadge status={r.status} /></TD>
                      <TD>
                        <div className="sp-auto-56">
                          <Button variant="row" bare type="button" onClick={()=> setDetailsRaw(r)} title="عرض" className="secp-auto-5"  style={{ ['--secp-dyn-9' as string]: 'var(--sp-blue-600)', ['--btn-c' as string]: 'var(--sp-blue-600)' }}><Eye size={17} /><span>عرض</span></Button>
                          <Button variant="row" bare type="button" onClick={()=> router.push(`/raw-materials/${(r as RawMaterialRow).id ?? r.name}/edit`)} title="تعديل" className="secp-auto-6"  style={{ ['--secp-dyn-10' as string]: 'var(--sp-amber-600)', ['--btn-c' as string]: 'var(--sp-amber-600)' }}><Pencil size={17} /><span>تعديل</span></Button>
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
              { label: 'إجمالي الموردين', value: suppliers.length, icon: <Truck size={20} />, color: c, colorLight: cl },
              { label: 'إجمالي المشتريات', value: <MoneyAmount plain value={suppliers.length * 120000} />, icon: <Package size={20} />, color: 'var(--sp-blue-600)', colorLight: 'var(--sp-blue-400)' },
              { label: 'المستحقات', value: <MoneyAmount plain value={48000} />, icon: <CreditCard size={20} />, color: 'var(--sp-red-600)', colorLight: 'var(--sp-red-400)' },
              { label: 'المواد', value: suppliers.length * 8, icon: <FlaskConical size={20} />, color: 'var(--sp-purple-600)', colorLight: 'var(--sp-purple-500)' },
            ].map((s, i) => (
              <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} color={s.color} colorLight={s.colorLight} index={i} />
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
                    <FormCard key={i} title={s.name} subtitle={s.material} icon={Truck} accent={accent}
                      className="sp-auto-61 hover:shadow-xl transition-all">
                      <div className="sp-auto-64">
                        <p className="sp-auto-68"><Phone size={12} /> {s.phone} • {section.name}</p>
                        <div className="sp-auto-69">
                          <div><p className="sp-auto-70">المواد</p><p className="sp-auto-71">{8 + i * 2}</p></div>
                          <div><p className="sp-auto-70">المشتريات</p><p className="sp-auto-71"><MoneyAmount plain value={50000 + i * 15000} /></p></div>
                          <div><p className="sp-auto-70">المستحق</p><p className="secp-auto-8" style={{ ['--secp-dyn-11' as string]: i % 2 ? 'var(--sp-red-600)' : 'var(--sp-green-600)' }}><MoneyAmount plain value={i % 2 ? 8000 : 0} /></p></div>
                        </div>
                        <div className="sp-auto-72">
                          <span className="sp-auto-73">👁️ عرض التفاصيل</span>
                          <span className="sp-auto-74">📦 المواد الخام</span>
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
            footer={<div className="sp-auto-76 flex items-center justify-between w-full"><span className="sp-auto-77">إجمالي {formulas.length} تركيبة في {section.name}</span><div className="sp-auto-43"><StatusBadge label={`✓ ${formulas.filter(f=>f.status==='معتمدة').length} معتمدة`} tone="green" /><StatusBadge label={`🧪 ${formulas.filter(f=>f.status==='تحت الاختبار').length} اختبار`} tone="blue" /></div></div>}>
            <div className="space-y-5">
              <div className="sp-auto-75"><StatusBadge label="الكل" tone="blue" /><StatusBadge status="approved" /><StatusBadge status="testing" /><StatusBadge status="draft" /></div>
              {formulaSearch.length > 0 && filteredFormulas.length === 0 ? (<p className="text-center font-bold text-[color:var(--c-slate-500)] py-8">لا توجد تركيبات مطابقة لبحثك</p>) : filteredFormulas.map((f, i) => (<ListItem key={i} name={f.name} subtitle={`${f.category} • ${f.ingredients} مكون • ${section.name}`} badge={f.status} emoji={formulaEmojis[f.name] || '🧪'} color="var(--sp-violet-600)" />))}
            </div>
          </FormCard>
        </div>
      )}
      {activeTab === 'formula-lab' && (
        <div className="space-y-6">
          <FormCard title={`معمل المنتجات - ${section.name}`} subtitle={`إنشاء وحساب تكاليف المنتجات - ${section.name}`} icon={Sparkles} accent="var(--sp-amber-600)"
            actions={<div className="sp-auto-43">
                <Button bare type="button" onClick={copyFormulaSummary} className="sp-auto-80" ariaLabel="نسخ التركيبة">📋 نسخ التركيبة</Button>
                <Link href={`${base}/formula-lab`} className="sp-auto-80" aria-label="تصدير PDF">📄 تصدير PDF</Link>
                <AddButton label="حفظ التركيبة" color="var(--sp-amber-600)" colorLight="var(--sp-amber-400)" href={`${base}/formula-lab`} />
              </div>}>
            <span className="sr-only">لوحة حساب التركيبات</span>
          </FormCard>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FormCard className="sp-auto-81" title="معلومات التركيبة" icon={Beaker} accent="var(--sp-amber-600)" bodyClassName="sp-auto-84">
                <div><label className="sp-auto-85">اسم التركيبة</label><TextField plain placeholder={`مثال: ${formulas[0]?.name || 'تركيبة جديدة'}`} value={labName} onChange={setLabName} className="sp-auto-86" /></div>
                <div><label className="sp-auto-85">التصنيف - {section.name}</label><Select value={selectedCategory} onChange={setCategory} options={[{ value: selectedCategory, label: selectedCategory }, { value: `${section.name} - مبتكر`, label: `${section.name} - مبتكر` }]} placeholder="اختر التصنيف" /></div>
                <div><label className="sp-auto-85">حجم الطلبية</label><div className="sp-auto-43"><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={String(batchSize)} onChange={(v) => setBatchSize(Number(v) || 0)} className="sp-auto-87" /><Select value={orderUnit} onChange={setOrderUnit} options={unitSymbols.map((unit) => ({ value: unit, label: unit }))} placeholder="الوحدة" /></div></div>
                <div><label className="sp-auto-85">تاريخ الإنشاء</label><TextField plain type="date" value={labDate} onChange={setLabDate} className="sp-auto-88" /></div>
            </FormCard>
            <FormCard className="sp-auto-89" title="ملخص سريع" icon={BarChart3} accent="var(--sp-amber-600)" bodyClassName="sp-auto-91">
                <div className="sp-auto-92"><span className="sp-auto-93">التجارب النشطة</span><span className="sp-auto-94"><CountText value={labData.filter(x=>x.status==='قيد التجربة').length} /></span></div>
                <div className="sp-auto-95"><span className="sp-auto-96">مكتملة</span><span className="sp-auto-97"><CountText value={labData.filter(x=>x.status==='مكتمل').length} /></span></div>
                <div className="sp-auto-98"><span className="sp-auto-99">مخطط</span><span className="sp-auto-100"><CountText value={labData.filter(x=>x.status==='مخطط').length} /></span></div>
            </FormCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FormCard className="sp-auto-81" title={`المكونات - ${section.name}`} icon={Layers} accent="var(--sp-amber-600)" bodyClassName="p-0"
              actions={<AddButton label="إضافة مكون" color="var(--sp-amber-600)" colorLight="var(--sp-amber-400)" href={`${base}/raw-materials/new`} />}>
                <Table className="table">
                  <THead><TR><TH className="sp-auto-101">المادة</TH><TH className="sp-auto-101">النسبة %</TH><TH className="sp-auto-101">الكمية</TH><TH className="sp-auto-101">التكلفة</TH><TH className="sp-auto-101">إجراء</TH></TR></THead>
                  <TBody>
                    {labIngredients.map((r)=>{
                      const key = ingredientKey(r);
                      const idx = ingredientIndex(r);
                      const pct = Number(ingredientPercents[key]) || 0;
                      return (
                      <TR key={key} className="sp-auto-102">
                        <TD><div className="sp-auto-103"><div className="sp-auto-104">🧪</div><span className="sp-auto-53">{r.name}</span></div></TD>
                        <TD><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={String(pct)} onChange={(v) => setIngredientPercents((prev) => ({ ...prev, [key]: Number(v) || 0 }))} className="sp-auto-105" ariaLabel={`نسبة ${r.name}`} /> %</TD>
                        <TD className="sp-auto-53">{pct} {r.unit}</TD>
                        <TD className="sp-auto-106"><MoneyAmount plain value={pct * (5 + (idx >= 0 ? idx : 0))} /></TD>
                        <TD><Button bare type="button" onClick={() => removeLabIngredient(key)} className="sp-auto-107" ariaLabel={`إزالة ${r.name}`}>✕</Button></TD>
                      </TR>
                    );})}
                    {labIngredients.length === 0 && <TR><TD colSpan={5} className="sp-auto-108">لا توجد مكونات إضافية - ابدأ بإضافة المواد الخام للتركيبة</TD></TR>}
                  </TBody>
                </Table>
                <div className="sp-auto-109"><Button bare type="button" onClick={addLabIngredient} className="sp-auto-110"><Plus size={16} /> إضافة مكون</Button></div>
            </FormCard>

            <div className="space-y-4">
              <FormCard className="sp-auto-89" title="حساب التكلفة" icon={Calculator} accent="var(--sp-amber-600)" bodyClassName="sp-auto-111">
                  <div><label className="sp-auto-112">تكلفة المواد الخام</label><div className="sp-auto-113"><TextField plain readOnly value={formatDisplayNumber(labRawCost, 2)} className="sp-auto-114" ariaLabel="تكلفة المواد الخام" /><span className="sp-auto-115">{currencySymbol()}</span></div></div>
                  <div><label className="sp-auto-112">تكلفة التعبئة والتغليف</label><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={String(labCosts.packaging)} onChange={(v) => setLabCosts((prev) => ({ ...prev, packaging: Number(v) || 0 }))} className="sp-auto-116" /></div>
                  <div><label className="sp-auto-112">تكلفة العمالة</label><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={String(labCosts.labor)} onChange={(v) => setLabCosts((prev) => ({ ...prev, labor: Number(v) || 0 }))} className="sp-auto-116" /></div>
                  <div><label className="sp-auto-112">تكلفة الكهرباء</label><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={String(labCosts.electricity)} onChange={(v) => setLabCosts((prev) => ({ ...prev, electricity: Number(v) || 0 }))} className="sp-auto-116" /></div>
                  <div><label className="sp-auto-112">المصروفات العامة</label><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={String(labCosts.overhead)} onChange={(v) => setLabCosts((prev) => ({ ...prev, overhead: Number(v) || 0 }))} className="sp-auto-116" /></div>
                  <div><label className="sp-auto-112">نسبة الفاقد المتوقع %</label><div className="sp-auto-117"><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={String(labCosts.lossPct)} onChange={(v) => setLabCosts((prev) => ({ ...prev, lossPct: Number(v) || 0 }))} className="sp-auto-118" /><span className="sp-auto-119">{labCosts.lossPct}%</span></div></div>
                  <div className="sp-auto-120"><div className="sp-auto-121"><span className="sp-auto-99">تكلفة الفاقد</span><span className="sp-auto-100"><MoneyAmount plain value={labLossCost} /></span></div></div>
            </FormCard>

              <FormCard className="sp-auto-122" title="ملخص التكلفة" icon={Receipt} accent="var(--sp-amber-600)" bodyClassName="sp-auto-125">
                  <div className="sp-auto-126"><span className="sp-auto-127">المواد الخام</span><span className="sp-auto-54"><MoneyAmount plain value={labRawCost} /></span></div>
                  <div className="sp-auto-126"><span className="sp-auto-127">الفاقد ({labCosts.lossPct}%)</span><span className="sp-auto-54"><MoneyAmount plain value={labLossCost} /></span></div>
                  <div className="sp-auto-126"><span className="sp-auto-127">التعبئة والتغليف</span><span className="sp-auto-54"><MoneyAmount plain value={labCosts.packaging} /></span></div>
                  <div className="sp-auto-126"><span className="sp-auto-127">العمالة</span><span className="sp-auto-54"><MoneyAmount plain value={labCosts.labor} /></span></div>
                  <div className="sp-auto-126"><span className="sp-auto-127">الكهرباء</span><span className="sp-auto-54"><MoneyAmount plain value={labCosts.electricity} /></span></div>
                  <div className="sp-auto-126"><span className="sp-auto-127">المصروفات العامة</span><span className="sp-auto-54"><MoneyAmount plain value={labCosts.overhead} /></span></div>
                  <div className="sp-auto-128" />
                  <div className="sp-auto-121"><span className="sp-auto-129">إجمالي التكلفة</span><span className="sp-auto-130"><MoneyAmount plain value={labTotalCost} /></span></div>
                  <div className="sp-auto-121"><span className="sp-auto-93">تكلفة الوحدة</span><span className="sp-auto-131">{formatMoneyLean(labUnitCost, { bare: true })}/{baseWeightUnit}</span></div>
            </FormCard>

              <FormCard className="sp-auto-132" title="سعر البيع" icon={DollarSign} accent="var(--sp-amber-600)" bodyClassName="sp-auto-91">
                  <div><label className="sp-auto-112">هامش الربح %</label><TextField plain type="text" inputMode="decimal" lang="en" dir="ltr" value={String(labCosts.marginPct)} onChange={(v) => setLabCosts((prev) => ({ ...prev, marginPct: Number(v) || 0 }))} className="sp-auto-135" /></div>
                  <div className="sp-auto-136"><p className="sp-auto-137">سعر البيع المقترح</p><p className="sp-auto-138">{formatQty(labPrice, baseWeightUnit)}</p></div>
                  <div className="sp-auto-139"><p className="sp-auto-140">الربح المتوقع للطلبية</p><p className="sp-auto-141"><MoneyAmount plain value={labProfit} /></p></div>
            </FormCard>
            </div>
          </div>
        </div>
      )}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <StatRow>
            {[
              { label: 'إجمالي المنتجات', value: products.length, icon: <Package size={20} />, color: c, colorLight: cl },
              { label: 'قيمة المخزون', value: <MoneyAmount plain value={products.reduce((s, p) => s + p.price * p.stock, 0)} />, icon: <DollarSign size={20} />, color: 'var(--sp-green-600)', colorLight: 'var(--sp-green-400)' },
              { label: 'مخزون منخفض', value: products.filter(p => p.stock < 150).length, icon: <AlertTriangle size={20} />, color: 'var(--sp-amber-600)', colorLight: 'var(--sp-amber-400)' },
              { label: 'متاح', value: products.filter(p => p.stock >= 150).length, icon: <CheckCircle size={20} />, color: 'var(--sp-green-600)', colorLight: 'var(--sp-green-400)' },
            ].map((s, i) => (
              <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} color={s.color} colorLight={s.colorLight} index={i} />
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
              {['الكل','أطباق','أرضيات','عناية البشرة','مكياج','نسائي فاخر'].map((cat) => {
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
              <TBody>{filteredProducts.map((p, i) => (<TableRowWithHover key={i} color={c}><TD><div className="sp-auto-143"><span className="sp-auto-144">📦</span><div><p className="sp-auto-71">{p.name}</p><p className="sp-auto-145">{section.name}</p></div></div></TD><TD><StatusBadge label={p.category} tone="indigo" /></TD><TD className="sp-auto-106"><MoneyAmount plain value={p.price} /></TD><TD  className="secp-auto-10" style={{ ['--secp-dyn-15' as string]: p.stock < 150 ? 'var(--sp-amber-600)' : 'var(--sp-green-700)' }}><CountText value={p.stock} /></TD><TD className="sp-auto-53"><MoneyAmount plain value={p.price*p.stock} /></TD><TD><StatusBadge status={p.stock < 100 ? 'منخفض' : 'متوفر'} /></TD><TD><div className="sp-auto-146"><ButtonLink variant="row" href={`${base}/products`}  title="عرض المنتجات" aria-label="عرض المنتجات"><Eye size={17} /><span>عرض</span></ButtonLink><ButtonLink variant="row" href={`${base}/products`}  title="تعديل منتج" aria-label="تعديل منتج"><Pencil size={17} /><span>تعديل</span></ButtonLink></div></TD></TableRowWithHover>))}</TBody>
            </Table>
            )}
          </SectionTableCard>
        </div>
      )}
      {activeTab === 'production' && (
        <div className="space-y-6">
          <StatRow>
            {[
              { label: 'إجمالي الطلبيات', value: recentProduction.length, icon: <Factory size={20} />, color: c, colorLight: cl },
              { label: 'قيد التصنيع', value: recentProduction.filter(b => b.status === 'جاري').length, icon: <Clock size={20} />, color: 'var(--sp-amber-600)', colorLight: 'var(--sp-amber-400)' },
              { label: 'مكتملة', value: recentProduction.filter(b => b.status === 'مكتمل').length, icon: <CheckCircle size={20} />, color: 'var(--sp-green-600)', colorLight: 'var(--sp-green-400)' },
              { label: 'فحص جودة', value: recentProduction.filter(b => b.status === 'فحص جودة').length, icon: <AlertTriangle size={20} />, color: 'var(--sp-purple-600)', colorLight: 'var(--sp-violet-400)' },
            ].map((s, i) => (
              <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} color={s.color} colorLight={s.colorLight} index={i} />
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
              {['الكل','مخطط','جاري','فحص جودة','مكتمل'].map((st) => {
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
              <THead><TR><TH className="sp-auto-101">رقم الطلبية</TH><TH className="sp-auto-101">المنتج</TH><TH className="sp-auto-101">الكمية</TH><TH className="sp-auto-101">التقدم</TH><TH className="sp-auto-101">الحالة</TH><TH className="sp-auto-101">المسؤول</TH><TH className="sp-auto-101">إجراءات</TH></TR></THead>
              <TBody>{filteredProduction.map((b, i) => (<TableRowWithHover key={i} color={c}><TD className="sp-auto-148">{b.batch}</TD><TD><div><p className="sp-auto-71">{b.product}</p><p className="sp-auto-145">{section.name}</p></div></TD><TD className="sp-auto-53"><NumberText value={b.qty} /></TD><TD><ProgressBar progress={b.progress} color={c} colorLight={cl} /></TD><TD><StatusBadge status={b.status} /></TD><TD className="sp-auto-149">أحمد</TD><TD><div className="sp-auto-146"><ButtonLink variant="row" href={`${base}/production`}  title="عرض الطلبية" aria-label="عرض الطلبية"><Eye size={17} /><span>عرض</span></ButtonLink><ButtonLink variant="row" href={`${base}/production/new`}  title="تعديل الطلبية" aria-label="تعديل الطلبية"><Pencil size={17} /><span>تعديل</span></ButtonLink></div></TD></TableRowWithHover>))}</TBody>
            </Table>
            )}
          </SectionTableCard>
        </div>
      )}
      {activeTab === 'sales' && (<div className="space-y-6"><StatRow>
            {[
              { label: 'صافي المبيعات هذا الشهر', value: <MoneyAmount plain value={insights?.sales.net ?? 0} />, icon: <TrendingUp size={20} />, color: c, colorLight: cl },
              { label: 'الربح الإجمالي', value: <MoneyAmount plain value={insights?.sales.profit ?? 0} />, icon: <Calendar size={20} />, color: 'var(--sp-blue-600)', colorLight: 'var(--sp-blue-400)' },
              { label: 'فواتير', value: <CountText value={insights?.sales.invoices ?? 0} />, icon: <ShoppingCart size={20} />, color: c, colorLight: cl },
              { label: 'هامش الربح', value: formatPercent(insights?.sales.margin ?? 0), icon: <DollarSign size={20} />, color: 'var(--sp-amber-600)', colorLight: 'var(--sp-amber-400)' },
            ].map((s, i) => (
              <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} color={s.color} colorLight={s.colorLight} index={i} />
            ))}
          </StatRow>
          <SectionTableCard
            title={`المبيعات - ${section.name}`}
            subtitle="آخر الطلبات المسجّلة"
            icon={ShoppingCart}
            actions={<AddButton label="بيع جديد" color={c} colorLight={cl} href={`${base}/sales/new`} />}
            sectionId={section.id}
            color={c}
          >
            <Table className="table"><THead><TR><TH className="sp-auto-101">الفاتورة</TH><TH className="sp-auto-101">العميل</TH><TH className="sp-auto-101">المنتجات</TH><TH className="sp-auto-101">الإجمالي</TH><TH className="sp-auto-101">المدفوع</TH><TH className="sp-auto-101">الحالة</TH><TH className="sp-auto-101">التاريخ</TH></TR></THead><TBody>{(sales.length?sales:[]).map(s=>(<TableRowWithHover key={s.id} color={c}><TD className="sp-auto-151">{s.invoiceNumber}</TD><TD className="sp-auto-53">{s.customer}</TD><TD><div className="sp-auto-152">{s.products.slice(0,2).map((p,i)=>(<span key={i} className="sp-auto-153">{p.name.split(' ')[0]} ({p.quantity})</span>))}</div></TD><TD className="sp-auto-54"><MoneyAmount plain value={s.total} /></TD><TD className="sp-auto-154"><MoneyAmount plain value={s.paid} /></TD><TD><StatusBadge status={s.status==='paid'?'تم الدفع':s.status==='partially_paid'?'مدفوع جزئياً':'مؤكد'} /></TD><TD>{s.date}</TD></TableRowWithHover>))}</TBody></Table>
          </SectionTableCard></div>)}
      {activeTab === 'invoices' && (<div className="space-y-6">
        <StatRow>
            {[
              { label: 'إجمالي الفواتير', value: invoicesData.length, icon: <FileText size={20} />, color: c, colorLight: cl },
              { label: 'مدفوعة', value: invoicesData.filter(i => i.status === "paid").length, icon: <CheckCircle size={20} />, color: 'var(--sp-green-600)', colorLight: 'var(--sp-green-400)' },
              { label: 'جزئياً', value: invoicesData.filter(i => i.status === "partially_paid").length, icon: <Clock size={20} />, color: 'var(--sp-amber-600)', colorLight: 'var(--sp-amber-400)' },
              { label: 'غير مدفوعة', value: invoicesData.filter(i => i.status === "confirmed").length, icon: <XCircle size={20} />, color: 'var(--sp-red-600)', colorLight: 'var(--sp-red-400)' },
            ].map((s, i) => (
              <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} color={s.color} colorLight={s.colorLight} index={i} />
            ))}
          </StatRow>
<SectionTableCard
          title={`الفواتير - ${section.name}`}
          subtitle="سجل الفواتير وتفاصيل التحصيل"
          icon={FileText}
          actions={<AddButton label="فاتورة جديدة" color={c} colorLight={cl} href={`${base}/invoices/new`} />}
          sectionId={section.id}
          color={c}
        >
          <Table className="table"><THead><TR><TH className="sp-auto-101">رقم الفاتورة</TH><TH className="sp-auto-101">العميل</TH><TH className="sp-auto-101">الإجمالي</TH><TH className="sp-auto-101">المدفوع</TH><TH className="sp-auto-101">المتبقي</TH><TH className="sp-auto-101">الحالة</TH><TH className="sp-auto-101">التاريخ</TH></TR></THead><TBody>{invoicesData.map(inv=>(<TableRowWithHover key={inv.id} color={c}><TD className="sp-auto-150">{inv.number}</TD><TD className="sp-auto-53">{inv.customer}</TD><TD className="sp-auto-54"><MoneyAmount plain value={inv.total} /></TD><TD className="sp-auto-155"><MoneyAmount plain value={inv.paid} /></TD><TD  className="secp-auto-12" style={{ ['--secp-dyn-16' as string]: inv.remaining>0?'var(--sp-red-600)':'var(--sp-slate-500)' }}><MoneyAmount plain value={inv.remaining} /></TD><TD><StatusBadge status={inv.status==='paid'?'تم الدفع':inv.status==='partially_paid'?'مدفوع جزئياً':'مؤكد'} /></TD><TD>{inv.date}</TD></TableRowWithHover>))}</TBody></Table>
        </SectionTableCard></div>)}
      {activeTab === 'customers' && (<div className="space-y-6">
        <StatRow>
            {[
              { label: 'إجمالي العملاء', value: <CountText value={customersData.length} />, icon: <Users size={20} />, color: c, colorLight: cl },
              { label: 'نشطين', value: <CountText value={customersData.filter(x => x.status === 'نشط').length} />, icon: <Users size={20} />, color: 'var(--sp-green-600)', colorLight: 'var(--sp-green-400)' },
              { label: 'إجمالي الطلبات', value: <CountText value={customersData.reduce((s, x) => s + x.totalOrders, 0)} />, icon: <Users size={20} />, color: 'var(--sp-blue-600)', colorLight: 'var(--sp-blue-400)' },
              { label: 'إجمالي المبيعات', value: <MoneyAmount plain value={customersData.reduce((s, x) => s + x.totalSpent, 0)} />, icon: <Users size={20} />, color: 'var(--sp-amber-600)', colorLight: 'var(--sp-amber-400)' },
            ].map((s, i) => (
              <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} color={s.color} colorLight={s.colorLight} index={i} />
            ))}
          </StatRow>
<FormCard title={`العملاء - ${section.name}`} icon={Users} accent={c} bodyClassName="p-0"
  actions={<AddButton label="عميل جديد" color={c} colorLight={cl} href={`${base}/customers?new=1`} />}><Table className="table"><THead><TR><TH className="sp-auto-101">العميل</TH><TH className="sp-auto-101">التواصل</TH><TH className="sp-auto-101">الطلبات</TH><TH className="sp-auto-101">الشراء</TH><TH className="sp-auto-101">آخر طلب</TH><TH className="sp-auto-101">الحالة</TH></TR></THead><TBody>{customersData.map(cust=>(<TableRowWithHover key={cust.id} color={c}><TD><div className="sp-auto-143"><div className="sp-auto-156">{cust.name[0]}</div><span className="sp-auto-54">{cust.name}</span></div></TD><TD><div className="sp-auto-157"><span className="sp-auto-158"><Phone size={12} /> {cust.phone}</span><span className="sp-auto-159"><Mail size={12} /> {cust.email}</span></div></TD><TD className="sp-auto-106"><CountText value={cust.totalOrders} /></TD><TD className="sp-auto-54"><MoneyAmount plain value={cust.totalSpent} /></TD><TD>{cust.lastOrderDate}</TD><TD><StatusBadge status={cust.status} /></TD></TableRowWithHover>))}</TBody></Table></FormCard></div>)}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormCard className="sp-auto-160" title="نمو المبيعات" subtitle={`آخر 6 أشهر - ${section.name}`} icon={TrendingUp} accent="var(--sp-emerald-600)" bodyClassName="sp-auto-162">
              {(() => {
                const monthly = insights?.sales.monthly ?? [];
                const peak = Math.max(1, ...monthly.map((m) => Math.abs(m.sales)));
                return monthly.length
                  ? monthly.map((m) => (
                      <div key={m.month} title={`${m.month}: ${formatMoneyLean(m.sales)}`} className="secp-auto-13"
                        style={{ ['--secp-dyn-17' as string]: `linear-gradient(to top, ${c}, ${cl})`, ['--secp-dyn-18' as string]: `${Math.max(4, Math.round((Math.abs(m.sales) / peak) * 100))}%` }} />
                    ))
                  : <p className="text-sm text-[var(--text-secondary)] m-0">جاري تحميل المبيعات…</p>;
              })()}
            </FormCard>
            <FormCard className="sp-auto-163" title="الأرباح" subtitle={`هذا الشهر - ${section.name}`} icon={DollarSign} accent="var(--sp-green-600)">
              <p className="sp-auto-164"><MoneyAmount plain value={insights?.sales.profit ?? 0} /></p>
            </FormCard>
            <FormCard className="sp-auto-165" title="كفاءة التصنيع" subtitle={`${recentProduction.filter((p) => p.status === 'مكتمل').length} مكتمل / ${recentProduction.length} إجمالي`} icon={PackageCheck} accent="var(--sp-amber-600)">
              <ProgressBar progress={recentProduction.length ? Math.round((recentProduction.filter((p) => p.status === 'مكتمل').length / recentProduction.length) * 100) : 0} color="var(--sp-amber-600)" colorLight="var(--sp-amber-400)" />
            </FormCard>
          </div>
          <div className="two-col-layout">
            <FormCard className="sp-auto-39" title={`تقرير المبيعات - ${section.name}`} icon={BarChart3} accent="var(--sp-emerald-600)">
              <div className="sp-auto-84">
                <div className="sp-auto-168"><p className="sp-auto-169">صافي المبيعات هذا الشهر</p><p className="sp-auto-170"><MoneyAmount plain value={insights?.sales.net ?? 0} /></p></div>
                <div className="sp-auto-171"><p className="sp-auto-169">الربح الإجمالي</p><p className="sp-auto-172"><MoneyAmount plain value={insights?.sales.profit ?? 0} /></p></div>
              </div>
            </FormCard>
            <FormCard className="sp-auto-39" title={`تقرير المخزون - ${section.name}`} icon={Warehouse} accent="var(--sp-cyan-600)">
              <div className="sp-auto-92"><span>إجمالي القيمة</span><span className="sp-auto-94"><MoneyAmount plain value={insights?.inventory.value ?? 0} /></span></div>
            </FormCard>
          </div>
        </div>
      )}
      {activeTab === 'academy' && (
        <div className="space-y-6">
          <StatRow>
            {[
              { label: 'الدورات المتاحة', value: academyData.length, icon: <GraduationCap size={20} />, color: c, colorLight: cl },
              { label: 'مكتملة', value: academyData.filter(c => c.status === 'مكتمل').length, icon: <Award size={20} />, color: 'var(--sp-green-600)', colorLight: 'var(--sp-green-400)' },
              { label: 'قيد التقدم', value: academyData.filter(c => c.status === 'قيد التقدم').length, icon: <GraduationCap size={20} />, color: 'var(--sp-amber-600)', colorLight: 'var(--sp-amber-400)' },
              { label: 'إجمالي المتدربين', value: academyData.reduce((s, c) => s + c.enrolled, 0), icon: <Users size={20} />, color: 'var(--sp-blue-600)', colorLight: 'var(--sp-blue-400)' },
            ].map((s, i) => (
              <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} color={s.color} colorLight={s.colorLight} index={i} />
            ))}
          </StatRow>
          <FormCard title={`كورسات - ${section.name}`} icon={GraduationCap} accent={c} bodyClassName="p-0">{academyData.map(course=>(<div key={course.id} className="sp-auto-173"><div className="sp-auto-174"><PlayCircle size={24} /></div><div className="sp-auto-64"><h4 className="sp-auto-50">{course.title}</h4><p className="sp-auto-175">{course.instructor} • {course.duration} • {course.level}</p><div className="sp-auto-176"><div className="sp-auto-177"><div   className="secp-auto-14" style={{ ['--secp-dyn-19' as string]: `${course.progress}%`, ['--secp-dyn-20' as string]: `linear-gradient(90deg, ${c}, ${cl})` }} /></div><span className="sp-auto-178">{course.progress}%</span></div></div><div className="sp-auto-179"><p className="sp-auto-180">{course.enrolled}</p><p className="sp-auto-181">متدرب</p></div><StatusBadge status={course.status} /></div>))}</FormCard>
        </div>
      )}
      {activeTab === 'books' && (
        <div className="space-y-6">
          <StatRow>
            {[
              { label: 'الكتب المتاحة', value: booksData.length, icon: <BookOpen size={20} />, color: c, colorLight: cl },
              { label: 'إجمالي الصفحات', value: booksData.reduce((s, b) => s + b.pages, 0), icon: <FileText size={20} />, color: 'var(--sp-blue-600)', colorLight: 'var(--sp-blue-400)' },
              { label: 'أعلى تقييم', value: booksData.reduce((m, b) => Math.max(m, b.rating), 0), icon: <Award size={20} />, color: 'var(--sp-green-600)', colorLight: 'var(--sp-green-400)' },
              { label: 'متوسط التقييم', value: '4.8 ⭐', icon: <Star size={20} />, color: 'var(--sp-amber-600)', colorLight: 'var(--sp-amber-400)' },
            ].map((s, i) => (
              <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} color={s.color} colorLight={s.colorLight} index={i} />
            ))}
          </StatRow>
          <FormCard title={`الكتب الرقمية - ${section.name}`} icon={BookOpen} accent={c} bodyClassName="p-0"
            actions={<AddButton label="كتاب جديد" color={c} colorLight={cl} href={`${base}/books`} />}>{booksData.map(book=>(<div key={book.id} className="sp-auto-182"><div className="sp-auto-183">{book.title[0]}</div><div className="sp-auto-64"><h4 className="sp-auto-50">{book.title}</h4><p className="sp-auto-184">{book.author} • {book.category} • {book.pages} صفحة</p></div><div className="sp-auto-185"><Star size={16} /> {book.rating}</div><StatusBadge status={book.status} /></div>))}</FormCard>
        </div>
      )}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          <FormCard title={`إعدادات قسم ${section.name}`} icon={Settings} accent={c} bodyClassName="sp-auto-186">
              <div className="sp-auto-187">
                <h3 className="sp-auto-188"><Palette size={18} /> المظهر والهوية</h3>
                <div className="sp-auto-189">
                  <div><label className="sp-auto-85">اسم القسم</label><TextField plain value={preferences.name} className="sp-auto-88" onChange={(v) => setPreferences((prev) => ({ ...prev, name: v }))} /></div>
                  <div><label className="sp-auto-85">الوصف</label><TextField plain value={preferences.description} className="sp-auto-190" onChange={(v) => setPreferences((prev) => ({ ...prev, description: v }))} /></div>
                </div>
              </div>
              <div>
                <h3 className="sp-auto-188"><Bell size={18} /> تنبيهات المخزون</h3>
                <div className="sp-auto-191"><label className="sp-auto-121"><span className="sp-auto-192">تنبيه انخفاض المخزون</span><Checkbox bare checked={preferences.lowStockAlerts} onChange={(v) => setPreferences((prev) => ({ ...prev, lowStockAlerts: v }))} /></label></div>
              </div>
              <div>
                <h3 className="sp-auto-188"><Shield size={18} /> الأمان</h3>
                <div className="sp-auto-193"><label className="sp-auto-121"><span className="sp-auto-194">تأكيد قبل الحذف</span><Checkbox bare checked={preferences.confirmBeforeDelete} onChange={(v) => setPreferences((prev) => ({ ...prev, confirmBeforeDelete: v }))} /></label></div>
              </div>
              <div className="sp-auto-195">
                <Button bare type="button" onClick={savePreferences} className="sp-auto-196"><Save size={18} /> حفظ الإعدادات</Button>
              </div>
          </FormCard>
        </div>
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
          currentQuantity: String(detailsRaw.stock),
          minStock: String(detailsRaw.min),
          status: detailsRaw.status,
        })}
      />
    </div>
  );
}