'use client';
import { ButtonLink } from '@/design/primitives/Button';
import { UNIT_G, UNIT_KG } from '@/lib/unit-defaults';
import { Img } from '@/design/primitives/Image';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';
import { DetailPageTemplate } from '@/components/templates/PageArchetypes';

import React, { useState, useSyncExternalStore } from 'react';
import { formatPercent, unitSymbol, formatQty } from '@/lib/display-format';
import { RangeInput, TextField } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import Link from 'next/link';
import NextImage from 'next/image';
import { notifyFormulasChanged, useFormulaStore } from './FormulasView';
import {
  ArrowRight, AlertTriangle, Lightbulb, ListOrdered, Package,
  Pencil, Trash2, FlaskConical, ClipboardList, DollarSign, Percent, Sigma,
} from 'lucide-react';
import Select from '@/design/primitives/field/Select';
import { FormCard as FormCard } from '@/design/primitives/Card';
import { IngTableHeader, IngViewRow, IngSummaryCard } from '@/components/formula/IngredientTemplate';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import { QualityBadge } from '@/components/formula/quality';
import Modal from '@/design/primitives/overlay/Modal';
import { useToast } from '@/design/primitives/feedback/Toast';
import { formatNumber, formatWeight, normalizePercentages, parseLocalizedNumber, resolveUnit, toBaseFactor } from '@/lib/utils';
import { resolveMaterialLine } from '@/domain/costing/material-line';
import {
  DEFAULT_UNITS as SETTINGS_DEFAULT_UNITS,
  initUnits,
  getUnits,
  effectiveFactor,
  baseUnitOf,
  type MeasurementUnit,
} from '@/lib/measurement-units';
import { MethodChips } from '@/components/formula/MethodStepsCard';

/* معامل الوحدة: الوحدات المعروفة فقط — لا معامل افتراضي 1 لوحدة مجهولة أو فارغة */
const unitFactorOf = (unit?: string): number | null => {
  const res = resolveUnit(unit ?? '');
  return res.known ? res.factor : null;
};
/** سطر الخامة محسوبًا من الكمية والسعر والوحدة الحالية — غير صالح ⇒ قيم null لا أصفار */
const ingLine = (ing: { quantity?: number; materialUnit?: string; price?: number }) =>
  resolveMaterialLine({ quantity: ing.quantity, price: ing.price, factor: unitFactorOf(ing.materialUnit) });
// قائمة الوحدات (وزن/حجم) من إعدادات البرنامج نفسها — نفس الترتيب والمعاملات
const DEFAULT_CALC_UNITS: MeasurementUnit[] = SETTINGS_DEFAULT_UNITS.filter(
  (u) => u.category === 'weight' || u.category === 'volume',
);
const getServerUnitsSnapshot = () => DEFAULT_CALC_UNITS;
const getUnitsSnapshot = () => getUnits().length ? getUnits() : DEFAULT_CALC_UNITS;

function subscribeUnits(onChange: () => void) {
  const refresh = () => {
    initUnits();
    onChange();
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === 'bravo_measurement_units_v1') refresh();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener('focus', refresh);
  refresh();
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('focus', refresh);
  };
}

const GRAMS_PER_KNOWN: Record<string, number> = { 'طن': 1e6, 'كجم': 1000, 'جم': 1, 'ملجم': 0.001, 'لتر': 1000, 'مل': 1 };
function gramsPerUnitOf(symbol: string, list: MeasurementUnit[]): number {
  /* إعدادات الوحدات هي المصدر الأول — لو الوحدة اضيفت/تعدّل معاملها في الإعدادات
     بنستخدم معاملها الفعلي بدل الخريطة القديمة. الخريطة فضلت كحل احتياطي فقط. */
  const u = list.find((x) => x.symbol === symbol || x.id === symbol || x.name === symbol);
  if (u) {
    const base = list.find((x) => x.category === u.category && x.isBase) || baseUnitOf(u.category) || u;
    const baseG = GRAMS_PER_KNOWN[base.symbol] ?? 1000;
    return (effectiveFactor(u) || 1) * baseG;
  }
  if (GRAMS_PER_KNOWN[symbol] != null) return GRAMS_PER_KNOWN[symbol];
  return 1000;
}
// عرض القيمة بنفس تنسيق البرنامج (فواصل الآلاف/الأرقام العربية…) مع تجنب الأصفار الزائدة
function calcDisplay(n: number): string {
  const v = Math.round(n * 10000) / 10000;
  const decimals = Number.isInteger(v) ? 0 : (String(v).split('.')[1] || '').length;
  return formatNumber(v, Math.min(decimals, 4));
}
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import { SECTIONS, isSectionId, getSectionFromPathname, type SectionId } from '@/config/sections';
import { getFormula, updateFormula, removeFormula, type Formula } from '@/lib/formula-store';
import { getProducts } from './ProductDetailView';
import { useRouter, usePathname } from 'next/navigation';
import Stable from '@/design/primitives/StableSpan';
import { CountText, MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { CardShell } from '@/design/primitives/Card';
import EmptyState from '@/design/primitives/feedback/EmptyState';
import { round2 } from '@/lib/round';

const CAT_COLORS: Record<string, { c: string; cl: string }> = {
  'العطور': { c: 'var(--fd-amber-600)', cl: 'var(--fd-amber-400)' },
  'عطور رجالي': { c: 'var(--fd-slate-600)', cl: 'var(--fd-slate-400)' },
  'عطور حريمي': { c: 'var(--fd-pink-500)', cl: 'var(--fd-pink-300)' },
  'عطور نيش': { c: 'var(--fd-violet-600)', cl: 'var(--fd-violet-400)' },
  'دهن العود': { c: 'var(--fd-yellow-700)', cl: 'var(--fd-yellow-500)' },
  'المسك': { c: 'var(--fd-orange-600)', cl: 'var(--fd-orange-400)' },
  'المنظفات': { c: 'var(--fd-blue-600)', cl: 'var(--fd-blue-400)' },
  'الصابون': { c: 'var(--fd-green-600)', cl: 'var(--fd-green-400)' },
  'معطرات الجو': { c: 'var(--fd-teal-600)', cl: 'var(--fd-teal-400)' },
  'التنظيف العام': { c: 'var(--fd-sky-600)', cl: 'var(--fd-sky-400)' },
  'العناية بالبشرة': { c: 'var(--fd-cyan-600)', cl: 'var(--fd-cyan-400)' },
  'العناية بالشعر': { c: 'var(--fd-rose-600)', cl: 'var(--fd-rose-400)' },
  'العناية الشخصية': { c: 'var(--fd-indigo-600)', cl: 'var(--fd-indigo-400)' },
  'مستحضرات التجميل': { c: 'var(--fd-pink-600)', cl: 'var(--fd-pink-400)' },
};
const DEFAULT = { c: 'var(--fd-violet-600)', cl: 'var(--fd-violet-400)' };

// لون التركيبة (نفس ألوان بطاقات التركيبات): categoryColor => اللون الأساسي.
const CATCLASS_HEX: Record<string, string> = {
  'category-detergents': 'var(--fd-blue-600)',
  'category-cosmetics': 'var(--fd-pink-600)',
  'category-perfumes': 'var(--fd-amber-600)',
  'category-soap': 'var(--fd-emerald-600)',
  'category-air-freshener': 'var(--fd-teal-600)',
  'category-skin-care': 'var(--fd-cyan-600)',
  'category-hair-care': 'var(--fd-amber-600)',
  'category-personal-care': 'var(--fd-indigo-600)',
  'category-makeup': 'var(--fd-pink-600)',
};





/* زرّا تعديل/حذف أعلى صفحة تفاصيل التركيبة — بنفس شكل وتأثير الوقوف
   الفاخر لأزرار الهيدر: شريط ملون + أيقونة في مربع أبيض تدور + توهج بلون الزر + شعاع ضوئي */
function TopActionButton({
  label,
  icon,
  tone,
  onClick,
  href,
}: {
  label: string;
  icon: React.ReactNode;
  tone: 'edit' | 'delete';
  onClick?: () => void;
  href?: string;
}) {
  const content = (
    <>
      <div data-bravo-shine="" aria-hidden="true" className="fd-top-shine" />
      <div className="w-9 h-9 dsr-chip flex items-center justify-center shadow-lg transition-all duration-[var(--ds-t-0p3)] bravo-top-action-icon fd-top-icon">{icon}</div>
      <div className="fd-top-label"><span>{label}</span></div>
    </>
  );
  const commonProps = {
    className: 'group relative flex items-center gap-2.5 dsr-control overflow-hidden bravo-top-action fd-top-action',
  };
  if (href) return <Link href={href} {...commonProps} data-fd-tone={tone}>{content}</Link>;
  return <Button bare onClick={onClick} {...commonProps} dataAttrs={{ 'data-fd-tone': tone }}>{content}</Button>;
}
export default function FormulaDetailView(props: { sectionId?: SectionId; id: string }) {
  return <FormulaDetailContent key={`${props.sectionId || ''}:${props.id}`} {...props} />;
}

function FormulaDetailContent({ sectionId, id }: { sectionId?: SectionId; id: string }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const router = useRouter();
  const formulas = useFormulaStore();
  const formula = formulas?.find((item) => item.id === id);
  const ready = formulas !== null;
  const targetInputRef = React.useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [deleteModal, setDeleteModal] = useState(false);
  const unitsList = useSyncExternalStore(subscribeUnits, getUnitsSnapshot, getServerUnitsSnapshot);
  /* أول وحدة في ترتيب الإعدادات = الافتراضي المعروض عند غياب وحدة محفوظة */
  const firstUnit = unitsList[0]?.symbol || SETTINGS_DEFAULT_UNITS[0]?.symbol || UNIT_KG;
  // خيارات الوحدات (وزن/حجم) بنفس ترتيبها في إعدادات البرنامج
  const unitOptionsBase = React.useMemo(
    () =>
      unitsList
        .filter((u) => u.category === 'weight' || u.category === 'volume')
        .map((u) => ({ value: u.symbol, label: u.name })),
    [unitsList],
  );
  const pathname = usePathname();

  // عرض ذكي للكمية الكلية: يكتشف وحدة المواد الأكثر استخدامًا ويعرض الإجمالي بها
  // (نفس المنطق المستخدم في شاشة التعديل لضمان التناسق بين العرض والتعديل).
  // يُستدعى بلا شرط (قبل أي return مبكر) التزامًا بقواعد الهوكس.
  const smartTotal = React.useMemo(() => {
    /* تحويل عرضي فقط (النص المرئي) — الوحدات هنا تأتي من إعدادات الوحدات،
       والقيم المالية لا تُشتق منه؛ تكلفة الخامات تُحسب من ingLine بوحداتها. */
    const gramsPer = (u?: string) => (toBaseFactor(u || UNIT_G) || 1) * 1000;
    const ings = formula?.ingredients ?? [];
    if (ings.length === 0) return { value: '0', num: 0, unit: formula?.batchUnit || firstUnit, grams: 0 };
    const unitCounts: Record<string, number> = {};
    for (const ing of ings) {
      const u = ing.materialUnit || formula?.batchUnit || firstUnit;
      unitCounts[u] = (unitCounts[u] || 0) + 1;
    }
    let dominantUnit = formula?.batchUnit || firstUnit;
    let maxCount = 0;
    for (const [u, c] of Object.entries(unitCounts)) {
      if (c > maxCount) { maxCount = c; dominantUnit = u; }
    }
    const grams = ings.reduce((s, i) => s + (ingLine(i).grams ?? 0), 0);
    const num = round2(grams / gramsPer(dominantUnit));
    return { value: formatNumber(num), num, unit: dominantUnit, grams };
  }, [formula, firstUnit]);

  // الكمية الافتراضية للطلبية تُشتق مباشرة من التركيبة (الكمية الكلية أو كمية
  // الطلبية المحفوظة) — بلا تأثيرات ولا تهيئة مؤجلة.
  const derivedSeed = React.useMemo(() => {
    if (!formula) return { grams: 0, text: '0' };
    const tw = formula.ingredients.reduce((s, i) => s + (ingLine(i).grams ?? 0), 0);
    let seed = tw;
    const oq = parseLocalizedNumber(formula.orderQuantity || '');
    /* كمية الطلبية المحفوظة تُستخدم فقط لو وحدتها معروفة — وحدة مجهولة لا تُقدَّر بمعامل 1 */
    const oqUnit = resolveUnit(formula.orderUnit || firstUnit || '');
    if (Number.isFinite(oq) && oq > 0 && oqUnit.known) {
      seed = oq * (oqUnit.factor as number) * 1000;
    }
    const dom = smartTotal.unit;
    const gramsPer = (u?: string) => (toBaseFactor(u || UNIT_G) || 1) * 1000;
    const display = tw > 0 ? seed / gramsPer(dom) : seed;
    return { grams: seed, text: calcDisplay(round2(display)) };
  }, [formula, smartTotal.unit, firstUnit]);

const [targetOverride, setTargetOverride] = useState<{ grams: number; text: string } | null>(null);
  const [calcUnitOverride, setCalcUnitOverride] = useState<string>('');
  const computedTargetWeight = targetOverride ? targetOverride.grams : derivedSeed.grams;
  const targetText = targetOverride ? targetOverride.text : derivedSeed.text;
  const setComputedTargetWeight = (grams: number) =>
    setTargetOverride((prev) => ({ grams, text: prev ? prev.text : derivedSeed.text }));
  const setComputedTargetText = (text: string) =>
    setTargetOverride((prev) => ({ grams: prev ? prev.grams : derivedSeed.grams, text }));

  if (!ready) {
    const pending = formula;
    return (
      <div
      data-section="formulas"
      style={moduleCssVars('formulas')}
    >
        <div className="flex flex-col items-center justify-center gap-6 py-24">
          {/* رمز كبير منسق ومنظم */}
          <div className="relative flex items-center justify-center">
            <div
              className="absolute inset-0 dsr-card animate-pulse fd-auto-36"
              
             />
            <div
              className="relative w-48 h-48 dsr-card bg-gradient-to-br from-[color:var(--sys-brand)] to-[color:var(--sys-brand)] flex items-center justify-center overflow-hidden shadow-2xl fd-auto-37"
              
            >
              {pending?.image ? (
                <Img src={pending.image} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center fd-auto-1" >
                  <div className="w-12 h-12 dsr-pill border-[var(--p-px-4)] border-[color:color-mix(in_srgb,var(--sys-surface)_25%,transparent)] border-t-white animate-spin" />
                </div>
              )}
              <div className="absolute bottom-3 left-3 w-11 h-11 dsr-pill bg-[color:var(--sys-surface)] flex items-center justify-center shadow-lg">
                <div className="w-6 h-6 dsr-pill border-[var(--p-px-3)] border-[color:var(--c-violet-200)] border-t-violet-600 animate-spin" />
              </div>
            </div>
          </div>
          {/* اسم وصورة التركيبة */}
          <div className="text-center">
            {pending ? (
              <>
                <h2  className="fd-auto-2">{pending.name}</h2>
                <span className="inline-block mt-3 px-4 py-1.5 dsr-pill text-sm font-bold fd-auto-3" >
                  {pending.code}
                </span>
              </>
            ) : (
              <h2  className="fd-auto-2">التركيبة</h2>
            )}
          </div>
          {/* نص التحميل */}
          <div className="flex items-center gap-3 text-lg font-bold text-[color:var(--c-violet-500)]">
            <div className="w-6 h-6 dsr-pill border-[var(--p-px-3)] border-[color:var(--c-violet-200)] border-t-violet-600 animate-spin" />
            جاري تحميل التركيبة...
          </div>
        </div>
      </div>
    );
  }

  if (!formula) {
    return (
      <EmptyState
        className="py-20"
        icon={<FlaskConical />}
        title="التركيبة غير موجودة"
        action={<ButtonLink variant="outline" href={`${base}/formulas`} className="mt-4"><ArrowRight size={18} /> رجوع للقائمة</ButtonLink>}
      />
    );
  }

  const col = CAT_COLORS[formula.category] || DEFAULT;
  const sc = col.c;
  const activeSection = getSectionFromPathname(pathname) || (isSectionId(sectionId) ? SECTIONS[sectionId] : null);
  const secColor = activeSection ? activeSection.color : sc;
  const secLight = activeSection ? activeSection.colorLight : col.cl;
  // لون التركيبة: يُشتق أولاً من categoryColor (نفس بطاقات التركيبات)، ثم من القسم، ثم من الفئة.
  const formulaColor = CATCLASS_HEX[formula.categoryColor] || secColor;
  /* سطر واحد لكل مكوّن — الكمية/الوزن/التكلفة كلها مشتقة من الوحدة الحالية */
  const ingredientLines = formula.ingredients.map(ingLine);
  const invalidIngredients = formula.ingredients
    .map((ing, i) => ({ ing, line: ingredientLines[i] }))
    .filter((x) => !x.line.valid)
    .map((x) => `${x.ing.materialName} (${x.ing.materialUnit || 'بدون وحدة'})`);
  const materialsValid = invalidIngredients.length === 0;
  const quantityList = ingredientLines.map((l) => l.grams ?? 0);
  const pctList = formula.ingredients.map((i) => i.percentage || 0);
  const totalPercentage = pctList.reduce((s, p) => s + p, 0);
  const rawCost = ingredientLines.reduce((s, l) => s + (l.cost ?? 0), 0);
  const totalWeight = quantityList.reduce((s, q) => s + q, 0);
  // وحدة العرض الحالية: يختارها المستخدم من القائمة المنسدلة، وإلا الوحدة الذكية (الأكثر استخداماً)
  const effUnit = calcUnitOverride || smartTotal.unit;  // جرام لكل وحدة من وحدة العرض الحالية — يُستخدم لتحويل الحاسبة بين الوحدة والجرام
  const gpuSel = gramsPerUnitOf(effUnit, unitsList);
  // خيارات الوحدات بنفس ترتيبها في إعدادات البرنامج (وزن/حجم) مع ضمان ظهور وحدة العرض
  const unitOptions =
    effUnit && !unitOptionsBase.some((o) => o.value === effUnit)
      ? [...unitOptionsBase, { value: effUnit, label: unitSymbol(effUnit) }]
      : unitOptionsBase;
  // كمية الطلبية المستهدفة: تُهيّأ من الكمية الكلية الفعلية للتركيبة،
  // ثم يمكن للمستخدم زيادتها أو تقليلها بحرية مع بقاء النسب ثابتة.
  const effTarget = (computedTargetWeight !== null && computedTargetWeight >= 0) ? computedTargetWeight : totalWeight;
  const effTargetUnit = round2(effTarget / gpuSel);
  const scale = totalWeight > 0 ? effTarget / totalWeight : 1;
  const scaledRawCost = rawCost * scale;
  const productRefs = getProducts(sectionId);
  // المنتجات المرتبطة: كل المنتجات من نفس التصنيف (القسم) عبر كل التركيبات،
  // باستثناء منتجات هذه التركيبة نفسها («مش نفس المنتج»).
  const relatedProducts = [...new Map(
    productRefs
      .filter((r) => r.formula.id !== formula.id && (r.formula.category || '') === (formula.category || ''))
      .map((r) => [r.name, r])
  ).values()];
  const listHref = `${base}/formulas`;
  const editHref = `${base}/formulas/${formula.id}/edit`;

  const doDelete = () => { removeFormula(formula.id); setDeleteModal(false); toast.success('تم الحذف', `تم حذف التركيبة «${formula.name}» نهائياً`); router.push(listHref); };

  return (
    <div
      data-section="formulas"
      style={moduleCssVars('formulas', { '--fd-sc': sc, '--fd-sc-light': col.cl })}
    >
      {/* مودال تأكيد حذف التركيبة */}
            <DeleteConfirm
        isOpen={deleteModal}
        onCancel={() => setDeleteModal(false)}
        onConfirm={doDelete}
        title={"تأكيد حذف التركيبة"}
        headline={`«{formula.name}»`}
        effect={"هيختفي نهائيًا من قائمة التركيبات."}
        warning={"الإجراء ده ما بيتترجعش."}
      />
      <DetailPageTemplate
        icon={<FlaskConical />}
        title={formula.name}
        subtitle={formula.description || formula.category || ''}
        color={sc}
        colorLight={col.cl}
        actions={
          <>
            <ButtonLink variant="back" href={listHref} >
              <ArrowRight size={16} /> رجوع للتركيبات
            </ButtonLink>
            <div className="flex flex-wrap gap-2">
              {/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(formula.id) && <ButtonLink variant="primary" href={`${base}/production/new?formulaId=${encodeURIComponent(formula.id)}`}>تجهيز طلبية تصنيع</ButtonLink>}
              <TopActionButton label="تعديل" icon={<Pencil size={18} />} tone="edit" href={editHref} />
              <TopActionButton label="حذف" icon={<Trash2 size={18} />} tone="delete" onClick={() => setDeleteModal(true)} />
            </div>
          </>
        }
      />

      {/* الهيدر */}
      <div
        className="bravo-hero-card group relative dsr-control overflow-hidden mb-6 flex items-center fd-auto-4"
        
      >
        <div   className="fd-auto-5" />
        <div   className="fd-auto-6" />
        <div className="relative z-10 w-full flex flex-wrap items-center gap-5 text-[color:var(--sys-surface)]">
          <div className="relative flex-shrink-0 transition-transform duration-[var(--ds-t-0p5)] group-hover:scale-110">
            {formula.image ? (
              <Img src={formula.image} alt={formula.name}
                className="w-44 h-44 sm:w-52 sm:h-52 object-contain animate-float" />
            ) : (
              <div className="w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center text-7xl animate-float">
                {formula.emoji}
              </div>
            )}
          </div>
          <div className="flex-1 min-w-[var(--p-px-200)]">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="bravo-badge inline-block cursor-default text-[color:var(--sys-surface)] py-1.5 hover:scale-110 hover:brightness-110 fd-auto-7" >{formula.code}</span>
              <span className="bravo-badge inline-block cursor-default text-[color:var(--sys-surface)] py-1.5 hover:scale-110 hover:brightness-110 fd-auto-38" >القسم: {formula.category}</span>
              <StatusBadge status={formula.status} />
              <QualityBadge id={formula.quality} />
            </div>
            <h2 className="inline-block text-2xl md:text-4xl font-extrabold drop-shadow transition-all duration-[var(--ds-t-0p3)] origin-right hover:-translate-y-1 hover:scale-[1.04] fd-av-2">{formula.name}</h2>
            {formula.description && <p className="block text-[color:color-mix(in_srgb,var(--sys-surface)_95%,transparent)] text-base md:text-lg font-semibold mt-2 leading-relaxed drop-shadow transition-all duration-[var(--ds-t-0p3)] hover:-translate-y-0.5 hover:text-[color:var(--sys-surface)]">{formula.description}</p>}
          </div>
        </div>
      </div>

      {/* حاسبة الطلبية: زيّد أو قّلل كمية الطلبية بحرية مع بقاء النسب ثابتة */}
      <div         className="group card calc-card mb-6 overflow-hidden transition-all duration-[var(--ds-t-0p3)] group-hover:bg-[color-mix(in_srgb,var(--sc-soft)_8%,white)] fd-auto-39" >
        <div className="card-body p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-4">
              {/* دائرة كاملة تحتضن رمز الدولار في المنتصف */}
              <div className="w-14 h-14 shrink-0 dsr-pill flex items-center justify-center text-[color:var(--sys-surface)] shadow-lg transition-all duration-[var(--ds-t-0p3)] hover:scale-110 hover:rotate-12 fd-av-3 fd-auto-8" >
                <DollarSign size={28} strokeWidth={2.6} className="fd-av-4 transition-transform duration-[var(--ds-t-0p3)] group-hover:scale-125" />
              </div>
              <div>
                <h3 className="font-black text-xl text-[color:var(--c-slate-900)] flex items-center gap-2 transition-all duration-[var(--ds-t-0p3)] hover:-translate-y-0.5 hover:scale-[1.02] hover:text-[color:var(--c-slate-800)]">حاسبة كمية الطلبية <span className="calc-badge fd-auto-40" >بنفس النسب</span></h3>
                <p className="text-sm font-bold transition-all duration-[var(--ds-t-0p3)] hover:-translate-y-0.5 hover:drop-shadow-sm fd-auto-9" >أدخل كمية الطلبية المطلوبة وسيُعاد حساب كل المكوّنات تلقائياً بنفس النسب المئوية</p>
              </div>
            </div>
            <span className="calc-badge fd-auto-40" >المكوّنات تبقى
              {totalWeight > 0 ? ` ${formatNumber(totalPercentage, 1)}%` : ' 0%'} كما هي</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-3 flex-1">
              <span className="calc-badge shrink-0 fd-auto-40" >الطلبية</span>
              <RangeInput
                min={round2((totalWeight * 0.05) / gpuSel)}
                max={round2((totalWeight * 20) / gpuSel)}
                step={round2((totalWeight * 0.05) / gpuSel)}
                value={effTargetUnit}
                onChange={(v) => { const u = Number(v); const g = u * gpuSel; setComputedTargetWeight(g); setComputedTargetText(calcDisplay(round2(u))); }}
                className="flex-1 transition-all duration-[var(--ds-t-0p3)] hover:scale-y-[1.06] hover:brightness-105 fd-auto-41"
                
               />
              <span className="calc-badge shrink-0 fd-auto-40" >
                {totalWeight && effTarget && effTarget > 0 ? formatPercent((effTarget / totalWeight) * 100, 0) : '—'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                <span className="calc-badge shrink-0 fd-auto-40" >
                  الكمية المطلوبة للطلبية:
                </span>
              <TextField
                plain
                inputRef={targetInputRef}
                type="text"
                inputMode="decimal"
                dir="ltr"
                value={targetText}
                onFocus={() => targetInputRef.current?.select()}
                onChange={(next) => {
                  const raw = next.replace(/[^0-9.,٫٬٠-٩-]/g, '');
                  const num = parseLocalizedNumber(raw);
                  if (raw === '') {
                    setComputedTargetText('');
                    setComputedTargetWeight(0);
                    return;
                  }
                  if (!Number.isFinite(num)) {
                    setComputedTargetText(raw);
                    return;
                  }
                  const clamped = Math.max(0, num);
                  setComputedTargetWeight(clamped * gpuSel);
                  if (!/[.,٫]/.test(raw)) {
                    const formatted = calcDisplay(clamped);
                    const caret = targetInputRef.current?.selectionStart ?? raw.length;
                    const digitsBefore = (raw.slice(0, caret).match(/[0-9٠-٩]/g) || []).length;
                    setComputedTargetText(formatted);
                    requestAnimationFrame(() => {
                      const inp = targetInputRef.current;
                      if (!inp) return;
                      let pos = 0, seen = 0;
                      while (pos < formatted.length && seen < digitsBefore) {
                        if (/[0-9٠-٩]/.test(formatted[pos])) seen++;
                        pos++;
                      }
                      inp.setSelectionRange(pos, pos);
                    });
                  } else {
                    setComputedTargetText(raw);
                  }
                }}
                onBlur={() => {
                  const num = parseLocalizedNumber(targetText);
                  if (Number.isFinite(num)) setComputedTargetText(calcDisplay(Math.max(0, num)));
                }}
                placeholder="0.000"
                className="w-32 dsr-control bg-[color:var(--sys-surface)] px-3 py-2 text-center font-black focus:outline-none transition-all duration-[var(--ds-t-0p3)] hover:-translate-y-1 hover:shadow-lg fd-auto-42"
                
               />
              <Select
                className="calc-unit-select shrink-0"
                options={unitOptions}
                value={effUnit}
                onChange={(u) => {
                  const gper = gramsPerUnitOf(u, unitsList);
                  const w = (computedTargetWeight !== null && computedTargetWeight >= 0) ? computedTargetWeight : totalWeight;
                  setCalcUnitOverride(u);
                  setComputedTargetText(calcDisplay(round2(w / gper)));
                }}
                minPopupWidth={130}
                styleVars={{ '--sc': sc, '--sc-light': `${sc}30`, '--sc-soft': `${col.cl}26`, '--chip-bg': sc, '--chip-light': col.cl }}
                popupClassName="tinted-popup"
              />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t-2 border-dashed transition-colors duration-[var(--ds-t-0p3)] hover:border-solid hover:border-t-2 group-hover:border-[var(--sc-soft)] fd-auto-43"  >
            <div className="flex flex-wrap items-center justify-between gap-2 w-full fd-auto-44" >
              <span className="calc-badge fd-auto-40" >الحجم الأصلي: {materialsValid ? calcDisplay(round2(totalWeight / gpuSel)) : '—'} {effUnit} — التكلفة الأصلية: <Stable>{materialsValid ? <MoneyAmount plain value={rawCost} /> : '—'}</Stable></span>
              <span className="calc-badge fd-auto-40" >للطلبية الحالية: {materialsValid ? calcDisplay(round2(effTarget / gpuSel)) : '—'} {effUnit} ≈ <Stable>{materialsValid ? <MoneyAmount plain value={scaledRawCost} /> : '—'}</Stable></span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div className="space-y-6">
          {/* المكونات */}
          <FormCard
            title="المكونات والكميات"
            subtitle="تفصيل الخامات والنسب والكميات وتكلفتها"
            icon={FlaskConical}
            accent="var(--fd-violet-600)"
            actions={
              <span className="form-card-count"><CountText value={formula.ingredients.length} /> مكون</span>
            }
          >
              {!materialsValid && (
                <div className="mb-3 flex" role="status">
                  <span className="calc-badge" title="صحّح وحدة السطر — الكمية والسعر محفوظين">
                    <AlertTriangle size={14} strokeWidth={2.6} />
                    تكلفة الخامات غير متاحة — سطور بوحدة غير معروفة: {invalidIngredients.join(' · ')}. الأرقام المعتمدة عليها «—» لحد ما تتصحّح وحدة السطر.
                  </span>
                </div>
              )}
              <IngTableHeader variant="view" />
              {formula.ingredients.map((ing, i) => (
                <IngViewRow
                  key={ing.id}
                  idx={i}
                  name={ing.materialName}
                  unitText={unitSymbol(ing.materialUnit) || formula.batchUnit}
                  qtyText={ingredientLines[i].valid ? formatWeight((ingredientLines[i].grams ?? 0) * scale) : '—'}
                  pctText={`${formatNumber(pctList[i], 2)}%`}
                  priceNode={<MoneyAmount plain value={ing.price ?? 0} />}
                  costNode={
                    ingredientLines[i].valid
                      ? <MoneyAmount plain value={(ingredientLines[i].cost ?? 0) * scale} />
                      : <span title={`الوحدة «${ing.materialUnit || 'بدون وحدة'}» غير معروفة — التكلفة غير متاحة`}>—</span>
                  }
                />
              ))}
              <div className="mt-4">
                <div className="mb-3">
                  <IngSummaryCard label="الإجمالي" value="ملخص الكميات والتكاليف" icon={<ClipboardList size={32} strokeWidth={2.5} className="mx-auto mb-1.5 text-[color:var(--sys-surface)] drop-shadow" />} c="var(--fd-amber-600)" cl="var(--fd-amber-400)" />
                </div>
                <div className="grid grid-cols-4 gap-2">
                <IngSummaryCard label="عدد المواد في التركيبة" value={`${formatNumber(formula.ingredients.length, 0)} مادة`} icon={<ListOrdered size={28} strokeWidth={2.5} className="mx-auto mb-1.5 text-[color:var(--sys-surface)] drop-shadow" />} c="var(--fd-violet-600)" cl="var(--fd-violet-400)" />
                <IngSummaryCard label="الكمية الكلية" value={materialsValid ? formatQty(effTargetUnit, effUnit) : '—'} icon={<FlaskConical size={28} strokeWidth={2.5} className="mx-auto mb-1.5 text-[color:var(--sys-surface)] drop-shadow" />} c="var(--fd-blue-600)" cl="var(--fd-blue-400)" />
                <IngSummaryCard label="إجمالي النسب" value={`${formatNumber(totalPercentage, 2)}%`} icon={<Percent size={28} strokeWidth={2.5} className="mx-auto mb-1.5 text-[color:var(--sys-surface)] drop-shadow" />} c="var(--fd-emerald-600)" cl="var(--fd-emerald-400)" />
                <IngSummaryCard label="التكلفة الإجمالية للطلبية" value={materialsValid ? <MoneyAmount plain value={scaledRawCost} /> : '—'} icon={<DollarSign size={28} strokeWidth={2.5} className="mx-auto mb-1.5 text-[color:var(--sys-surface)] drop-shadow" />} c="var(--fd-amber-600)" cl="var(--fd-amber-400)" />
                </div>
              </div>
          </FormCard>

          {/* طريقة العمل */}
          <CardShell className="steps-card overflow-hidden fd-auto-10">
            <div className="group/wm relative overflow-hidden flex flex-col items-center gap-2 text-center transition-all duration-[var(--ds-t-0p5)] fd-auto-11" >

              <span className="pointer-events-none absolute inset-0 opacity-60 fd-auto-45"   />
              <span className="pointer-events-none absolute top-0 left-0 right-0 h-[var(--p-px-3)] fd-auto-46"   />
<span className="wm-product-icon grid place-items-center w-20 h-20 dsr-pill text-[color:var(--sys-surface)] shadow-2xl overflow-hidden fd-auto-12" >
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M4 4.5C4 3.12 5.12 2 6.5 2H20V16.5C20 17.88 18.88 19 17.5 19H6.5C5.12 19 4 17.88 4 16.5V4.5Z" fill="url(#bkCover)" className="fd-svg-cover" strokeWidth="0.8" strokeLinejoin="round" />
                  <path d="M4 4.5C4 3.12 5.12 2 6.5 2H20V16.5C20 17.88 18.88 19 17.5 19H6.5C5.12 19 4 17.88 4 16.5V4.5Z" fill="url(#bkCover2)" stroke="none" transform="translate(0 0.4)" opacity="0.9" />
                  <path d="M4 4.5V19H7V4.5M7 4.5C7 3.12 5.88 2 4.5 2H4V4.5Z" className="fd-svg-page" strokeWidth="0.6" />
                  <path d="M7 4.5V19H7" stroke="none" />
                  <rect x="7.5" y="3.5" width="11" height="14.5" rx="0.5" className="fd-svg-page-white" strokeWidth="0.4" />
                  <line x1="9" y1="6" x2="17" y2="6" className="fd-svg-line" strokeWidth="0.7" strokeLinecap="round" />
                  <line x1="9" y1="8" x2="17" y2="8" className="fd-svg-line" strokeWidth="0.7" strokeLinecap="round" />
                  <line x1="9" y1="10" x2="15" y2="10" className="fd-svg-line" strokeWidth="0.7" strokeLinecap="round" />
                  <path d="M12 2V5" stroke="none" />
                  <path d="M19.2 2.6L20.6 1.2L21.4 2L20 3.4L19.2 2.6Z" className="fd-svg-dot" />
                  <path d="M18.6 4L19.6 3L20.4 3.8L19.4 4.8L18.6 4Z" className="fd-svg-dot" />
                  <defs>
                    <linearGradient id="bkCover" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" className="fd-stop-violet-a" />
                      <stop offset="1" className="fd-stop-violet-b" />
                    </linearGradient>
                    <linearGradient id="bkCover2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" className="fd-stop-white" stopOpacity="0.18" />
                      <stop offset="1" className="fd-stop-black" stopOpacity="0.25" />
                    </linearGradient>
                  </defs>
                </svg>
              </span>
              <h3 className="font-black text-4xl text-[color:var(--sys-surface)] leading-tight fd-auto-13" >طريقة العمل</h3>
              <MethodChips />
              {formula.steps.length > 0 && (
                <span  className="bravo-badge py-1.5 text-[color:var(--sys-surface)] hover:scale-105 hover:brightness-110 fd-auto-14"><CountText value={formula.steps.length} /> خطوة</span>
              )}
            </div>
            <div className="sm:grid sm:grid-cols-[1fr_auto] sm:gap-0">
              <div className="px-5 py-5 sm:px-7 fd-auto-15" >
                {formula.steps.length === 0 ? (
                  <p className="text-base text-[color:var(--c-slate-400)] text-center py-6">لا توجد خطوات مضافة</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {formula.steps.map((step, i) => {
                      const needle = `${step.title} ${step.description || ''}`;
                      const linked = formula.ingredients.filter((ing) => ing.materialName && needle.includes(ing.materialName));
                      const pctOf = (id: string) => pctList[formula.ingredients.findIndex((g) => g.id === id)];
                      const stripLabel = (s: string) => s.replace(/^\s*الخطوة\s*\d+\s*[.:،]?\s*/g, '').trim();
                      const stepTitle = stripLabel(step.title) || undefined;
                      const stepText = stripLabel(step.description || '') || undefined;
                      const shownHead = stepTitle || stepText;
                      const shownBody = stepText && stepTitle ? stepText : undefined;
                      return (
                        <div
                          key={step.id}
                          className="group relative overflow-hidden dsr-control border-2 bg-[color:var(--sys-surface)] cursor-default transition-all duration-[var(--ds-t-0p3)] fd-av-5 fd-auto-16"
                          
                        >
                          <div className="absolute top-0 right-0 bottom-0 w-1.5 fd-auto-17"   />
                          <div className="flex items-start gap-3 p-4">
                            <span
                              className="wm-step-badge mt-0.5 shrink-0 grid place-items-center text-[color:var(--sys-surface)] fd-auto-47"
                              >{i + 1}</span>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-extrabold tracking-wide transition-colors duration-[var(--ds-t-0p3)] group-hover:text-[color:var(--c-purple-700)] fd-auto-18" >الخطوة رقم {i + 1}</p>
                              {shownHead && (
                                <p className="mt-1 font-black text-xl leading-snug transition-colors duration-[var(--ds-t-0p3)] group-hover:text-[color:var(--c-purple-800)] fd-auto-19" >{shownHead}</p>
                              )}
                              {shownBody && stepTitle && (
                                <p className="mt-1 text-lg font-bold leading-relaxed text-[color:var(--c-slate-700)] transition-colors duration-[var(--ds-t-0p3)] group-hover:text-[color:var(--c-purple-900)]">{shownBody}</p>
                              )}
                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                {step.duration != null && (
                                  <span className="bravo-badge inline-flex items-center gap-1 fd-auto-20" >⏱ {step.duration} دقيقة</span>
                                )}
                                {step.temperature != null && (
                                  <span className="bravo-badge inline-flex items-center gap-1 fd-auto-20" >🌡 <Stable>{formatNumber(step.temperature)}</Stable>°</span>
                                )}
                                {linked.map((ing) => {
                                  const liveLine = ingLine(ing);
                                  const liveQty = liveLine.valid ? (liveLine.grams ?? 0) * scale / 1000 : null;
                                  return (
                                    <span
                                      key={ing.id}
                                      className="bravo-badge inline-flex items-center gap-1.5 border fd-auto-21"
                                      
                                      title={`${ing.materialName} — ${formatNumber(Number.isFinite(pctOf(ing.id)) ? pctOf(ing.id) : ing.percentage, 2)}%`}
                                    >
                                      <FlaskConical size={13} />
                                      {ing.materialName}
                                      <span className="dsr-pill px-2 py-0.5 text-xs font-black text-[color:var(--sys-surface)] fd-auto-22" >
                                        {liveQty === null ? '—' : formatNumber(liveQty, 2)} {ing.materialUnit || formula.batchUnit} آ· {formatNumber(Number.isFinite(pctOf(ing.id)) ? pctOf(ing.id) : ing.percentage, 1)}%
                                      </span>
                                    </span>
                                  );
                                })}

            </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              {formula.image && (
                <div className="group hidden sm:flex items-center justify-center p-6 m-0">
                  <Img src={formula.image} alt={`${formula.name}`} className="w-44 h-44 lg:w-56 lg:h-56 object-contain transition-all duration-[var(--ds-t-0p5)] group-hover:-translate-y-1 fd-av-6 fd-auto-48"   />
                </div>
              )}
            </div>
          </CardShell>

          {/* التحذيرات والنصائح */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="group relative overflow-hidden dsr-control p-5 sm:p-6 text-[color:var(--sys-surface)] cursor-default transition-all duration-[var(--ds-t-0p3)] fd-av-7 fd-auto-23"
              >
              <div   className="fd-auto-24" />
              <div className="relative z-10 flex flex-col items-center gap-2.5 text-center">
                <span className="grid place-items-center w-16 h-16 dsr-control transition-all duration-[var(--ds-t-0p3)] group-hover:rotate-[-10deg] group-hover:scale-125 group-hover:bg-[color:color-mix(in_srgb,var(--sys-surface)_25%,transparent)] fd-auto-25"
                  >
                  <AlertTriangle size={40} className="animate-warn fd-av-8 fd-icon-warn-lg" strokeWidth={2} strokeLinejoin="round" />
                </span>
                <h3 className="text-[color:var(--sys-surface)] font-black text-2xl transition-all duration-[var(--ds-t-0p3)] group-hover:scale-110 group-hover:tracking-widest group-hover:text-[color:var(--c-yellow-100)] fd-auto-26" >التحذيرات</h3>
                <div className="w-full space-y-2.5">
                  {formula.warnings.length === 0 ? (
                    <p className="text-center text-sm font-bold text-[color:color-mix(in_srgb,var(--sys-surface)_90%,transparent)]">لا توجد تحذيرات</p>
                  ) : formula.warnings.map((w, i) => (
                    <p key={i} className="flex items-start gap-3 dsr-control p-3 text-right text-lg font-bold leading-relaxed text-[color:var(--sys-surface)] transition-all duration-[var(--ds-t-0p3)] hover:-translate-x-1 hover:scale-[1.02] hover:bg-[color:color-mix(in_srgb,var(--sys-surface)_20%,transparent)] fd-av-9 fd-auto-27"
                      >
                      <AlertTriangle size={22} className="flex-shrink-0 mt-1 transition-transform duration-[var(--ds-t-0p3)] group-hover:rotate-12 group-hover:scale-125 fd-icon-warn-sm" strokeWidth={2.2} />
                      <span>{w}</span>
                    </p>
                  ))}
                </div>
              </div>
            </div>
            <div className="group relative overflow-hidden dsr-control p-5 sm:p-6 text-[color:var(--sys-surface)] cursor-default transition-all duration-[var(--ds-t-0p3)] fd-av-10 fd-auto-28"
              >
              <div   className="fd-auto-24" />
              <div className="relative z-10 flex flex-col items-center gap-2.5 text-center">
                <span className="grid place-items-center w-16 h-16 dsr-control transition-all duration-[var(--ds-t-0p3)] group-hover:rotate-[-10deg] group-hover:scale-125 group-hover:bg-[color:color-mix(in_srgb,var(--sys-surface)_25%,transparent)] fd-auto-29"
                  >
                  <Lightbulb size={40} className="animate-tip fd-av-11 fd-icon-tip" strokeWidth={1.8} strokeLinejoin="round" />
                </span>
                <h3 className="text-[color:var(--sys-surface)] font-black text-2xl transition-all duration-[var(--ds-t-0p3)] group-hover:scale-110 group-hover:tracking-widest group-hover:text-[color:var(--c-yellow-100)] fd-auto-26" >النصائح</h3>
                <div className="w-full space-y-2.5">
                  {formula.tips.length === 0 ? (
                    <p className="text-center text-sm font-bold text-[color:color-mix(in_srgb,var(--sys-surface)_90%,transparent)]">لا توجد نصائح</p>
                  ) : formula.tips.map((t, i) => (
                    <p key={i} className="flex items-start gap-3 dsr-control p-3 text-right text-lg font-bold leading-relaxed text-[color:var(--sys-surface)] transition-all duration-[var(--ds-t-0p3)] hover:-translate-x-1 hover:scale-[1.02] hover:bg-[color:color-mix(in_srgb,var(--sys-surface)_20%,transparent)] fd-av-9 fd-auto-27"
                      >
                      <Lightbulb size={22} className="flex-shrink-0 mt-1 transition-transform duration-[var(--ds-t-0p3)] group-hover:rotate-12 group-hover:scale-125 fd-icon-tip" strokeWidth={2.2} />
                      <span>{t}</span>
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ملاحظات إضافية */}
          {(formula.notes || formula.safetyInstructions || formula.storageInstructions) && (
            <CardShell>
              <div className="card-header">
                <h3 className="font-semibold flex items-center gap-2"><ClipboardList size={18} /> ملاحظات وتعليمات</h3>
              </div>
              <div className="card-body space-y-3 text-sm text-[color:var(--c-slate-600)]">
                {formula.notes && <p><strong>ملاحظات:</strong> {formula.notes}</p>}
                {formula.safetyInstructions && <p><strong>تعليمات الأمان:</strong> {formula.safetyInstructions}</p>}
                {formula.storageInstructions && <p><strong>التخزين:</strong> {formula.storageInstructions}</p>}
              </div>
            </CardShell>
          )}

          {/* المنتجات المرتبطة */}
          {relatedProducts.length > 0 && (
            <CardShell className="prod-section">
              <div className="card-header">
                <h3 className="font-semibold flex items-center gap-2 text-lg fd-auto-49" >
                  <Package size={20} className="prod-icon fd-auto-49"   /> المنتجات المرتبطة
                  <span className="bravo-badge ms-auto inline-flex items-center justify-center text-[color:var(--sys-surface)] hover:scale-110 fd-auto-30" ><CountText value={relatedProducts.length} /></span>
                </h3>
              </div>
              <div className="card-body">
                <div className="flex flex-wrap justify-center gap-5">
                  {relatedProducts.map((r) => {
                    const p = r.name;
                    const img = r.formula.image;
                    const emoji = r.formula.emoji || formula.emoji || '📦';
                    const catName = r.formula.category || formula.category;
                    const secColor = sc;
                    const secLight = col.cl;
                    return (
                      <Link
                        key={p}
                        href={`${base}/formulas/${r.formula.id}`}
                        title={p}
                        className="block prod-card group relative w-72 sm:w-80 dsr-control overflow-hidden text-[color:var(--sys-surface)] transition-all duration-[var(--ds-t-0p3)] hover:-translate-y-2 hover:scale-[1.03] fd-av-13 fd-auto-31"
                        
                      >
                        <div   className="fd-auto-32" />
                        <div   className="fd-auto-33" />
                        <div className="relative z-10 flex items-center gap-4 p-4 sm:p-5">
                          <div className="relative flex-shrink-0 transition-transform duration-[var(--ds-t-0p5)] group-hover:scale-110">
                            {img ? (
                              <Img src={img} alt={p} className="w-24 h-24 sm:w-28 sm:h-28 object-contain fd-auto-48"   />
                            ) : (
                              <div className="w-24 h-24 sm:w-28 sm:h-28 grid place-items-center text-6xl">{emoji}</div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
<div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-black text-lg sm:text-xl leading-snug drop-shadow fd-auto-34" >{p}</h4>
                              <span className="bravo-badge inline-flex items-center gap-1 text-[color:var(--sys-surface)] fd-auto-35"
                                >
                                {catName}
                              </span>
                            </div>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </CardShell>
          )}
        </div>
      </div>
    </div>
  );
}
