'use client';
import { UNIT_G, UNIT_KG } from '@/lib/unit-defaults';
import { Img } from '@/design/primitives/Image';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { unitSymbol, formatQty } from '@/lib/display-format';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import { FORMULA_LAB_COLORS } from '@/design/palette/screens/formulas';
import {
  Plus,
  Trash2,
  Save,
  Calculator,
  Sliders,
  AlertTriangle,
  Check,
  Copy,
  Download,
  FlaskConical,
  Package,
  Wallet,
  Percent,
  TrendingUp,
  BadgeCheck,
  Info,
  Sparkles,
  X,
  ArrowUpRight,
  ListOrdered,
  ClipboardList,
  DollarSign,
  Scale,
  Boxes,
  Clock,
  Barcode,
  Image as ImageIcon,
  History,
  RotateCcw,
} from 'lucide-react';
import Select from '@/design/primitives/field/Select';
import { FileInput, TextField } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { IngTableHeader, IngEditRow, IngSummaryCard } from '@/components/formula/IngredientTemplate';
import { FormCard as FormCard } from '@/design/primitives/Card';
import UnitSelect from '@/design/primitives/field/UnitSelect';
import { t } from '@/lib/localization';
import {
  formatCurrency,
  formatNumber,
  getNumberLocale,
  parseLocalizedNumber,
  toBaseFactor,
  isKnownUnit,
  resolveUnit,
  calculateQuantityFromPercentage,
  validatePercentageSum,
} from '@/lib/utils';
import Modal from '@/design/primitives/overlay/Modal';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';
import { QualityBadge } from '@/components/formula/quality';
import { lineAmount } from '@/domain/costing/amounts';
import { resolveMaterialLine } from '@/domain/costing/material-line';
import { BlockRenderer } from '@/design/blocks';
import { MaterialPickerModal, type MaterialSelection } from '@/components/formula/MaterialPickerModal';
import { CountText, MoneyAmount } from '@/design/primitives/Text';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import CostIntelligenceSection from '@/components/formula/CostIntelligenceSection';
import ProductPricingSection, { PricingMaterial, type PcsIssue } from '@/components/formula/ProductPricingSection';
import { LabStepper, LabStepShell, LAB_STEPS, type LabStepId, type LabRequirement } from '@/components/formula/LabWizard';
import type { OperatingTotals, OperatingDetail, OperatingCostRow } from '@/components/formula/CostEntryTables';
import { useToast } from '@/design/primitives/feedback/Toast';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import Stable from '@/design/primitives/StableSpan';

import { sectionHref } from '@/lib/section-api';
import { type SectionId } from '@/config/sections';
import { loadFormulas, createFormula, updateFormula, type Formula } from '@/lib/formula-store';
import { processImageUpload } from '@/lib/image-upload';
import {
  saveLive, saveDraft, loadLiveAll, loadDrafts, groupByFormula, clearLive, groupKey,
  type PricingSnapshot, type DraftIngredient, type DraftOperatingRow,
} from '@/lib/pricing-drafts';
import { useSectionList } from '@/lib/use-section-list';
import { mapApiMaterial } from '@/lib/raw-materials-sample';
import { categoriesForSection, loadCategories, useCategoriesVersion } from '@/lib/category-store';
import { loadQualities, upsertQuality, deleteQuality, type QualityDef } from '@/lib/quality-store';
import { useAllUnits } from '@/lib/units';

import { round2, round4 } from '@/lib/round';
import { marginPct } from '@/domain/costing/margins';
import { roundMoney } from '@/domain/costing/rounding';
import { hexToRgb, previewLiveCost as liveCostOf, WarnStat, statusLabel, shade, resolveSnapshotStep, type RawMaterial, type Ingredient, type ProductionCosts, initialCosts, EMPTY_LAB_FORMULA, LabIngBox, LabPickBox, LabOrangePickBox } from './FormulaLabView.parts';
import EmptyState from '@/design/primitives/feedback/EmptyState';

/* صف التعديل يستقبل التكلفة كنص، لكن العرض الموحّد للمبالغ يمرّ عبر MoneyAmount.
   توسيع محلي للـ prop عند حدود العرض بدون لمس المكوّن المشترك. */
type MoneyEditRowProps = Omit<React.ComponentProps<typeof IngEditRow>, 'costText'> & { costText: React.ReactNode };
const MoneyIngEditRow = IngEditRow as unknown as React.ComponentType<MoneyEditRowProps>;

// عدّاد ثابت لتوليد معرّفات فريدة للمكونات (بديل نقي عن Date.now)
let ingredientSeq = 0;

export default function FormulaLabView({ sectionId }: { sectionId?: SectionId }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  /* هوية المعمل البرتقالية موحّدة لكل خطوات القسم. */
  const secColor = MODULE_COLORS['formula-lab'].main;
  const ingredientsColor = secColor;
  const ingredientsLight = FORMULA_LAB_COLORS.amber400;
  const unitsState = useAllUnits();
  const fetchedRaw = useSectionList<Record<string, unknown>>(
    '/api/raw-materials',
    sectionId,
  );
  const rawMaterials = React.useMemo<RawMaterial[]>(() => {
    if (fetchedRaw.loading || fetchedRaw.usingFallback) return [];
    return fetchedRaw.data
      .map((row) => {
        const material = mapApiMaterial(row);
        const current = parseFloat(material.currentQuantity) || 0;
        const reserved = parseFloat(material.reservedQuantity) || 0;
        return {
          id: material.id,
          name: material.name?.ar || material.name?.en || '',
          scientificName: material.scientificName || material.inciName,
          price: parseFloat(material.currentPrice) || 0,
          unit: material.unitSymbol || unitsState.symbols[0] || UNIT_KG,
          available: Math.max(0, current - reserved),
          category: material.categoryName?.ar || 'بدون تصنيف',
        };
      })
      .filter((material) => material.name);
  }, [fetchedRaw.data, fetchedRaw.loading, fetchedRaw.usingFallback, unitsState.symbols]);
  const [formulaName, setFormulaName] = useState('');
  const [formulaDescription, setFormulaDescription] = useState('');
  const [batchSize, setBatchSize] = useState(0);
  const [batchUnit, setBatchUnit] = useState('');
  const [formulaCategory, setFormulaCategory] = useState('');
  const [formulaStatus, setFormulaStatus] = useState<Formula['status'] | ''>('');
  const [formulaCode, setFormulaCode] = useState('');
  /** درجة الجودة — مطلوبة قبل الحفظ/الانتقال لخطوة المكونات */
  const [formulaQuality, setFormulaQuality] = useState('');
  const [qualities, setQualities] = useState<QualityDef[]>(() => loadQualities());
  /* عائلة الجودات: المخزن مصدر البيانات، والصفحة تعكس النتيجة بعد كل حفظ. */
  const createQuality = React.useCallback((draft: { name: string; color: string; image?: string }) => {
    const next = upsertQuality({ id: '', name: draft.name, c: draft.color, cl: draft.color, image: draft.image });
    setQualities(next);
    const created = next.find((q) => q.name === draft.name && q.c === draft.color);
    return created?.id ?? '';
  }, []);
  const updateQuality = React.useCallback((id: string, draft: { name: string; color: string; image?: string }) => {
    setQualities(upsertQuality({ id, name: draft.name, c: draft.color, cl: draft.color, image: draft.image }));
  }, []);
  const removeQuality = React.useCallback((id: string) => {
    setQualities(deleteQuality(id));
  }, []);
  const catVersion = useCategoriesVersion();
  const categoryDefs = React.useMemo(
    () => (sectionId ? categoriesForSection(sectionId) : loadCategories()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sectionId, catVersion],
  );
  const categoryOptions = React.useMemo(() => {
    const names = categoryDefs.map((c) => c.name);
    if (formulaCategory && !names.includes(formulaCategory)) names.unshift(formulaCategory);
    return names;
  }, [categoryDefs, formulaCategory]);
  /** صورة المنتج — data URL. بتظهر فوق «معلومات التركيبة» وفي التسعير والبريزنتيشن */
  const [formulaImage, setFormulaImage] = useState<string>('');
  /** رمز التركيبة (emoji) — من التركيبة المستوردة، وبيتعرض في المعاينة لما مفيش صورة */
  const [formulaEmoji, setFormulaEmoji] = useState('🧴');
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  /** الوحدة الأساسية لحجم الطلبية = أول وحدة في قسم «وحدات القياس» (مش «جم» ثابتة) */
  const primaryUnitSymbol = unitsState.symbols[0] || ''; const effectiveBatchUnit = (batchUnit || primaryUnitSymbol) as string;
  /** لو مفيش وحدة مختارة: نختار أول وحدة في القائمة تلقائيًا كوحدة أساسية */
  // مصدر الاشتقاق: تُستعمل القيمة المحسوبة مباشرة في الأجزاء الكامنة بدلاً من التحديث الإضافي

  const onImageFile = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const url = await processImageUpload(file);
    if (url) setFormulaImage(url);
  }, []);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [costs, setCosts] = useState<ProductionCosts>(initialCosts);
  /** الهامش مالوش state — بيتحسب من سعر البيع (marginPct) وبيتحوّل لسعر من applyMargin.
   *  كان في state بالقيمة 25 الثابتة وبيعمل حساب ظلي مش بيوصل للواجهة. */
  /** الربح المستهدف بالمبلغ من الطلبية كلها — زي «عايز أكسب 10,000 ̻ */
  const [targetProfitAmount, setTargetProfitAmount] = useState(0);
  const [packages, setPackages] = useState(0);
  const [productWeight, setProductWeight] = useState('');
  const [productWeightUnit, setProductWeightUnit] = useState(UNIT_G);
  /** وحدة وزن القطعة مشتقة من state حتى تُستخدم في كل التحويلات (جم) بدل 'g' الثابتة */
  const effectiveProductWeightUnit = (productWeightUnit || UNIT_G) as string;
  /* B — الوحدة المجهولة تُكتشف هنا ولا تُستبدل في البيانات المحفوظة أو المسودة.
     الحساب والعرض يستخدمان الجرام (وحدة الأساس) مؤقتًا، مع تحذير صريح للمستخدم. */
  const productWeightUnitKnown =
    unitsState.symbols.includes(String(productWeightUnit || '').trim()) || isKnownUnit(productWeightUnit || '');
  const pricingWeightUnit = productWeightUnitKnown ? effectiveProductWeightUnit : UNIT_G;
  const [productPcs, setProductPcs] = useState('');
  const [autoPieces, setAutoPieces] = useState(true);
  const [operatingTotals, setOperatingTotals] = useState<OperatingTotals | null>(null);
  /** تفاصيل كل بند في تكاليف التشغيل — لبناء جدول التشغيل الكامل */
  const [operatingRows, setOperatingRows] = useState<OperatingDetail[]>([]);
  const [sellPrice, setSellPrice] = useState('');
  const [exportToken, setExportToken] = useState(0);
  const [currentStep, setCurrentStep] = useState<LabStepId>(1);
  const [costsSkipped, setCostsSkipped] = useState(false);
  const [showMaterialSelector, setShowMaterialSelector] = useState(false);
  const [showFormulaPicker, setShowFormulaPicker] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [searchFormula, setSearchFormula] = useState('');
  const [importedFormula, setImportedFormula] = useState<Formula | null>(null); const isImported = !!importedFormula; const toast = useToast();
  const warnedUnknownUnit = useRef<string | null>(null);
  useEffect(() => {
    if (productWeightUnitKnown) return;
    const raw = String(productWeightUnit || '').trim();
    if (!raw || warnedUnknownUnit.current === raw) return;
    warnedUnknownUnit.current = raw;
    toast.warning(
      'وحدة وزن غير معروفة',
      `الوحدة «${raw}» غير مسجّلة في إعدادات الوحدات — عُرض الوزن بالجرام مؤقتًا. البيانات المحفوظة لم تتغير.`,
    );
  }, [productWeightUnitKnown, productWeightUnit, toast]);

  /* ══ الحفظ التلقائي + سجل المسودات ══════════════════════════════════
   *  كل خانة في صفحة التسعير كانت `useState` عادية، فلما المستخدم يطلع
   *  من الصفحة أو يعمل تحديث كل شغله بيضيع. دلوقتي:
   *  ① الصفحة بتفتح فاضية دايماً — الاسترجاع بس لما يجي صريح من صفحة المسودات
   *  ② كل تغيير بيتحفظ بعد 1.2 ثانية من آخر ضغطة (مش مع كل حرف).
   *  ③ كل 45 ثانية أو عند أي تغيّر كبير بناخد «لقطة» في السجل.
   */
  const hydrated = useRef(false);
  /** أرقام التسعير المحسوبة جوه كارت التسعير — بتتخزّن مع كل لقطة عشان السجل يوريها */
  /* `available=false` يعني: عدد القطع غير متاح (وحدة مجهولة) — الأرقام أدناه
     ليست قيمًا مالية بل حاملات شكل، واللقطة تحفظ العلم نفسه لا الصفر. */
  const [metrics, setMetrics] = useState({ costPiece: 0, totalCost: 0, netProfit: 0, netPct: 0, roe: 0, available: true });
  const onMetrics = useCallback((m: { costPiece: number; totalCost: number; netProfit: number; netPct: number; roe: number; available: boolean }) => {
    setMetrics((prev) =>
      prev.costPiece === m.costPiece && prev.totalCost === m.totalCost && prev.netProfit === m.netProfit &&
      prev.netPct === m.netPct && prev.roe === m.roe && prev.available === m.available
        ? prev
        : m
    );
  }, []);
  /** بنود التشغيل الذي جوّه المسودة — CostIntelligenceSection بيقراها لما يتركّب */
  const [pendingOpRows, setPendingOpRows] = useState<DraftOperatingRow[] | null>(null);

  const snapshotOf = useCallback(
    (): PricingSnapshot => ({
      formulaName,
      formulaDescription,
      formulaCategory,
      formulaStatus,
      formulaCode,
      formulaQuality,
      formulaImage,
      formulaEmoji,
      batchSize: Number(batchSize) || 0,
      batchUnit,
      productWeight,
      productWeightUnit,
      productPcs,
      autoPieces,
      sellPrice,
      targetProfitAmount,
      wastagePercent: costs.wastagePercent,
      costs: { ...costs },
      ingredients: ingredients as unknown as DraftIngredient[],
      operatingRows: operatingRows.map((r) => ({ id: r.id, name: r.name, category: r.category, mode: r.mode, value: r.value })),
      costsSkipped,
      costPiece: metrics.costPiece,
      totalCost: metrics.totalCost,
      netProfit: metrics.netProfit,
      netPct: metrics.netPct,
      roe: metrics.roe,
      metricsAvailable: metrics.available,
    }),
    [
      formulaName, formulaDescription, formulaCategory, formulaStatus, formulaCode, formulaQuality, formulaImage, formulaEmoji,
      batchSize, batchUnit, productWeight, productWeightUnit, productPcs, autoPieces,
      sellPrice, targetProfitAmount, costs, ingredients, operatingRows, costsSkipped, metrics,
    ]
  );

  const applySnapshot = useCallback((s: PricingSnapshot) => {
    setFormulaName(s.formulaName || '');
    setFormulaDescription(s.formulaDescription || '');
    setFormulaCategory(s.formulaCategory || '');
    setFormulaStatus((s.formulaStatus as Formula['status']) || '');
    setFormulaCode(s.formulaCode || '');
    setFormulaQuality(s.formulaQuality || '');
    setQualities(loadQualities());
    setFormulaImage(s.formulaImage || '');
    setFormulaEmoji(s.formulaEmoji || '🧴');
    setBatchSize(Number(s.batchSize) || 0);
    setBatchUnit(s.batchUnit || primaryUnitSymbol || UNIT_KG);
    setProductWeight(s.productWeight ?? '');
    setProductWeightUnit(s.productWeightUnit || UNIT_G);
    setProductPcs(s.productPcs ?? '');
    setAutoPieces(s.autoPieces ?? true);
    setSellPrice(s.sellPrice ?? '');
    setTargetProfitAmount(Number(s.targetProfitAmount) || 0);
    setCosts((prev) =>
      s.costs
        ? { ...s.costs }
        : { ...prev, wastagePercent: Number(s.wastagePercent) || 0 },
    );
    setIngredients((s.ingredients || []) as unknown as Ingredient[]);
    const rows = (s.operatingRows || []).map((r) => ({ ...r }));
    setOperatingRows(rows as unknown as OperatingDetail[]);
    setPendingOpRows(rows);
    setCostsSkipped(!!s.costsSkipped);
    setCurrentStep(resolveSnapshotStep(s));
    /* أرقام مخزنة قديمة: تُعرض فقط لو كانت كل سطور المسودة بوحدات معروفة —
       أي سطر غير صالح يجعل التكلفة المخزنة غير معتمدة (available=false) */
    const restoredInvalid = ((s.ingredients || []) as unknown as Ingredient[]).some((ing) => {
      const res = resolveUnit(ing.materialUnit ?? '');
      return !resolveMaterialLine({
        quantity: ing.quantity,
        price: ing.materialPrice,
        factor: res.known ? res.factor : null,
      }).valid;
    });
    setMetrics({
      costPiece: Number(s.costPiece) || 0,
      totalCost: Number(s.totalCost) || 0,
      netProfit: Number(s.netProfit) || 0,
      netPct: Number(s.netPct) || 0,
      roe: Number(s.roe) || 0,
      available: s.metricsAvailable !== false && !restoredInvalid,
    });
  }, [primaryUnitSymbol]);

  /* (1) استرجاع تلقائي للبيانات المحفوظة عند فتح الصفحة — بدل ما تفتح فاضي دايماً
   *  لو في بيانات محفوظة في localStorage، نرجع لآخر تركيبة اشتغل المستخدم عليها.
   *  لو المستخدم جاي من صفحة المسودات، sessionStorage بيOverride وبالتالي лояльность له.
   */
  useEffect(() => {
    if (hydrated.current) return;
    hydrated.current = true;
    Promise.resolve().then(() => {
      let restoreKey = '';
      try {
        restoreKey = sessionStorage.getItem('bravo:pricing-restore-key') || '';
        sessionStorage.removeItem('bravo:pricing-restore-key');
        sessionStorage.removeItem('bravo:pricing-restore-v1');
      } catch {}

      if (restoreKey) {
        // مجيئ من صفحة المسودات — استرجاع صريح
        const g = groupByFormula().find((x) => x.key === restoreKey);
        if (g?.live) {
          applySnapshot(g.live);
          toast.warning('رجّعنا النسخة', `«${g.name}» — كمّلت من حيث ما وقفت`);
        }
        return;
      }

      // فتح عادي — استرجاع تلقائي من localStorage لو الصفحة فاضية
      const sellPriceNum = parseFloat(sellPrice) || 0;
      const productWeightNum = parseFloat(productWeight) || 0;
      const productPcsNum = parseFloat(productPcs) || 0;
      const hasAnyContent =
        !!formulaName.trim() ||
        !!formulaDescription.trim() ||
        !!formulaCode.trim() ||
        !!formulaCategory ||
        !!formulaStatus ||
        !!formulaQuality ||
        !!formulaImage ||
        batchSize > 0 ||
        ingredients.length > 0 ||
        sellPriceNum > 0 ||
        productWeightNum > 0 ||
        productPcsNum > 0 ||
        targetProfitAmount > 0 ||
        operatingRows.length > 0;

      if (hasAnyContent) return; // المستخدم كتب شيئًا — ما نسترجعش فوقه

      const all = loadLiveAll();
      const keys = Object.keys(all);
      if (keys.length === 0) return; // مفيش أي شيء محفوظ

      // نأخذ آخر تركيبة تم العمل عليها (الأحدث في groupByFormula)
      const groups = groupByFormula();
      const lastGroup = groups[0];
      if (lastGroup?.live) {
        applySnapshot(lastGroup.live);
        toast.info('استرجعنا بياناتك', `«${lastGroup.name}» — استعدنا آخر ما حفظناه تلقائياً`);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* (2) حفظ تلقائي بعد توقف الكتابة — آخر حالة لكل تركيبة */
  useEffect(() => {
    if (!formulaName.trim()) return;
    const t = setTimeout(() => saveLive(snapshotOf()), 1200);
    return () => clearTimeout(t);
  }, [formulaName, snapshotOf]);

  /* (3) snapshot into that formula's log every 45 seconds */
  useEffect(() => {
    const t = setInterval(() => saveDraft(snapshotOf()), 45000);
    return () => clearInterval(t);
  }, [snapshotOf]);

  /* (3b) ??? ?? ???? ??? ???? ??????? ? ??? ???? ?? ????? ?????
   *  ?? ??? ?? ????? ??? 45 ?????. */
  const prevName = useRef('');
  useEffect(() => {
    const name = (formulaName || '').trim();
    if (!name || name === prevName.current) return;
    prevName.current = name;
    saveDraft(snapshotOf());
  }, [formulaName, snapshotOf]);

  // بنود تكلفة التصنيع انتقلت إلى جدول التكاليف التشغيلية الموحد
  // حتى لا تُعاد كتابة حالتها ولا يُعاد عرض القسم كله مع كل حرف.

  // حساب مجموع النسب
  const totalPercentage = ingredients.reduce((sum, ing) => sum + ing.percentage, 0);
  const percentageValidation = validatePercentageSum(ingredients.map((i) => i.percentage));

  /* ── سطور الخامات: الكمية + الوحدة + السعر الحالي هي المصدر ──
     التكلفة تُشتق من الوحدة الحالية (`resolveUnit`) لا من `ing.cost` المخزّنة،
     وسطر بوحدة مجهولة/تالفة يصبح **غير صالح** ولا يحمل أرقامًا. */
  const ingredientLines = ingredients.map((ing) => {
    const unitRes = resolveUnit(ing.materialUnit);
    const line = resolveMaterialLine({
      quantity: ing.quantity,
      price: ing.materialPrice,
      factor: unitRes.known ? unitRes.factor : null,
    });
    return { id: ing.id, name: ing.materialName || 'مادة', unit: ing.materialUnit, unitRes, line };
  });
  const invalidIngredientLines = ingredientLines.filter((l) => !l.line.valid);
  const materialsValid = invalidIngredientLines.length === 0;
  /** سبب تعطّل تكلفة الخامات — يُعرض في شاشة التسعير باسم الخامة ووحدتها */
  const materialsIssue = materialsValid
    ? null
    : invalidIngredientLines.map((l) => `${l.name} (${l.unit || 'بدون وحدة'})`);

  // تكلفة المواد الخام (تُحسب فقط عندما تكون كل السطور صالحة)
  const rawMaterialsCost = materialsValid
    ? ingredients.reduce((sum, ing, i) => sum + (ingredientLines[i].line.cost ?? 0), 0)
    : 0;

  // عدد القطع/العبوات المنتجة من الطلبية
  const N = Math.max(0, packages) || 0;

  // تكلفة المنتج الواحد = إجمالي الطلبية ÷ عدد القطع
  // حسابات الطلبية والنتائج النهائية (منقولة من التركيبة)
  const batchKg = materialsValid
    ? ingredients.reduce((s, ing, i) => s + (ingredientLines[i].line.kg ?? 0), 0)
    : 0;
  const costPerKg = batchKg > 0 ? rawMaterialsCost / batchKg : 0;
  const productKg = (parseFloat(productWeight) || 0) / 1000;
  const materialCostUnit = round2(costPerKg * productKg);
  const productUnitCost = round2(materialCostUnit);
  const pcsOrder = Math.max(1, parseFloat(productPcs) || 1);
  const sellPriceNum = parseFloat(sellPrice) || 0;
  const infoDone =
    !!formulaName.trim() &&
    !!formulaDescription.trim() &&
    batchSize > 0 &&
    !!batchUnit &&
    !!formulaCategory.trim() &&
    !!formulaCode.trim() &&
    !!formulaStatus &&
    !!formulaQuality.trim();
  const ingredientsDone = ingredients.length > 0 && percentageValidation.valid;
  const hasOperatingCosts = operatingRows.some((row) => Number(row.amount) > 0 || Number(row.value) > 0);
  const costsDone = ingredientsDone || hasOperatingCosts || costsSkipped;
  const pricingDone = (parseFloat(productWeight) || 0) > 0 && (parseFloat(productPcs) || 0) > 0 && sellPriceNum > 0;
  /* هل في أي محتوى حقيقي في الصفحة؟ — بيتحكم في ظهور زر الحذف */
  const hasCostsInput = (['packaging', 'labor', 'electricity', 'water', 'transport', 'overhead', 'other'] as const).some(
    (key) => Number(costs[key]) > 0,
  );
  const hasFormulaContent =
    !!formulaName.trim() ||
    !!formulaDescription.trim() ||
    !!formulaCode.trim() ||
    !!formulaCategory ||
    !!formulaStatus ||
    !!formulaQuality ||
    !!formulaImage ||
    batchSize > 0 ||
    ingredients.length > 0 ||
    hasCostsInput ||
    targetProfitAmount > 0 ||
    !!productWeight ||
    sellPriceNum > 0 ||
    operatingRows.length > 0 ||
    !!importedFormula;
  const stepDone: Record<LabStepId, boolean> = {
    1: infoDone,
    2: ingredientsDone,
    3: costsDone,
    4: pricingDone,
    5: pricingDone,
  };
  const firstIncompleteStep = (LAB_STEPS.find((step) => !stepDone[step.id])?.id ?? 5) as LabStepId;
  const isStepUnlocked = (id: LabStepId) => LAB_STEPS.every((step) => step.id >= id || stepDone[step.id]);
  const activeStep = isStepUnlocked(currentStep) ? currentStep : firstIncompleteStep;
  const scrollToLabStep = useCallback((id: LabStepId) => {
    const target = document.getElementById(`lab-step-${id}`);
    if (!target) return;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }, []);
  const orderProductKg = round2(productKg * pcsOrder);
  const orderCost = round2(productUnitCost * pcsOrder);
  const salesValue = round2(sellPriceNum * pcsOrder);
  const profitOrder = round2(salesValue - orderCost);
  const profitUnit = round2(profitOrder / pcsOrder);
  /* هامش على المبيعات من المصدر المركزي (نفس معادلة round2 التاريخية) */
  const marginPctValue = roundMoney(marginPct(profitOrder, salesValue));
  /* سعر البيع وهدف الربح مرتبطين: الهامش بيتحسب من السعر داخل
   *  ProductPricingSection من المحرك الواحد (T.netPct)، وأي رقم يُكتب
   *  في خانة الهامش بيتحوّل هناك لسعر بيع. فمفيش state مكرر هنا. */
  // ===== قسم تسعير المنتج: مواد مرتبطة بالطلبية + حفظ/مسح =====
  // عدد القطع بيشتغل في وضعين: تلقائي من حجم الطلبية ÷ وزن القطعة،
  // أو يدوي — والزر جنب الخانة بيبدّل بينهم. سعر البيع مابيتحسبش لوحده.

  /* ── مسار عدد القطع (وحدة autoPiecesCount): **بلا أي معامل مخمَّن** ──
     resolveUnit ترجع known=false لأي وحدة مجهولة أو معاملها غير منتهٍ/≤0.
     عندها لا يُحسب العدد تلقائيًا (null)، ويُطلب إدخال يدوي صريح.
     الحالات الصحيحة تُنتج نفس الأرقام السابقة حرفيًا. */
  const productWeightUnitRes = resolveUnit(effectiveProductWeightUnit);
  const batchUnitRes = resolveUnit(effectiveBatchUnit);
  const pcsUnitsValid = productWeightUnitRes.known && batchUnitRes.known;

  const productWeightGrams = pcsUnitsValid
    ? Math.max(0, (parseFloat(productWeight) || 0) * (productWeightUnitRes.factor as number) * 1000)
    : 0;
  const orderWeightGrams = pcsUnitsValid
    ? Math.max(0, (Number(batchSize) || 0) * (batchUnitRes.factor as number) * 1000)
    : 0;

  // عدد القطع تلقائياً = وزن الطلبية ÷ وزن القطعة — null يعني «غير متاح»
  const autoPiecesCount =
    pcsUnitsValid && productWeightGrams > 0 && orderWeightGrams > 0
      ? Math.max(1, Math.round(orderWeightGrams / productWeightGrams))
      : null;

  /* الإدخال اليدوي لا يُعتمد إلا بعد التحقق: رقم منتهٍ وأكبر من صفر.
     الفارغ/الصفر/السالب/غير الرقمي ⇒ **لا 1 صامتة** ولا نتائج مبنية عليه. */
  const manualPcsNumber = parseFloat(productPcs);
  const manualPcsValid = Number.isFinite(manualPcsNumber) && manualPcsNumber > 0;
  const autoPcsReady = pcsUnitsValid && autoPiecesCount !== null;
  const pcsAvailable = autoPieces ? autoPcsReady : manualPcsValid;

  /** سبب عدم توفّر عدد القطع — يحدد الرسالة وحدها، والتقنيع يتبع `pcsAvailable` */
  const pcsIssue: PcsIssue = pcsAvailable ? null : !pcsUnitsValid ? 'units' : autoPieces ? 'auto' : 'value';

  const warnedPcsUnits = useRef<string | null>(null);
  useEffect(() => {
    if (pcsIssue !== 'units') return;
    const offenders = [
      !productWeightUnitRes.known ? `وزن المنتج «${effectiveProductWeightUnit}»` : '',
      !batchUnitRes.known ? `الطلبية «${effectiveBatchUnit}»` : '',
    ]
      .filter(Boolean)
      .join(' · ');
    const key = offenders;
    if (!key || warnedPcsUnits.current === key) return;
    warnedPcsUnits.current = key;
    toast.warning(
      'عدد القطع غير متاح — إدخال يدوي مطلوب',
      `وحدة ${offenders} غير معروفة أو معاملها غير صالح. اكتب عدد القطع يدويًا، ولن تُحسب النتائج المالية قبل ذلك.`,
    );
  }, [pcsIssue, productWeightUnitRes, batchUnitRes, effectiveProductWeightUnit, effectiveBatchUnit, toast]);

  /* وزن الطلبية لأغراض نسبة الخامات — بوحدة طلبية معروفة فقط:
     وحدة مجهولة/تالفة ⇒ 0، فتبقى النسبة المخزنة بدل رقم مخترع بمعامل 1. */
  const orderWeightGramsForMaterialPct = (() => {
    const res = resolveUnit(effectiveBatchUnit ?? '');
    if (!res.known) return 0;
    return Math.max(0, (Number(batchSize) || 0) * (res.factor as number) * 1000);
  })();

  // تغيير وزن القطعة: لو العدد تلقائي بيتحسب تاني على طول
  const handleProductWeightChange = useCallback(
    (v: string) => {
      setProductWeight(v);
      if (!autoPieces || !pcsUnitsValid) return;
      const g = Math.max(0, (parseFloat(v) || 0) * (productWeightUnitRes.factor as number) * 1000);
      if (!(g > 0) || !(orderWeightGrams > 0)) return;
      setProductPcs(String(Math.max(1, Math.round(orderWeightGrams / g))));
    },
    [autoPieces, pcsUnitsValid, orderWeightGrams, productWeightUnitRes],
  );

  /* معامل الوحدة الحالي، أو `null` لو كانت مجهولة/تالفة — بلا أي افتراضي */
  const unitFactorOf = useCallback((unit: string): number | null => {
    const res = resolveUnit(unit);
    return res.known ? res.factor : null;
  }, []);

  // تغيير حجم الطلبية وإعادة حساب الكميات
  const applyBatchSize = useCallback((newSize: number) => {
    if (!(newSize > 0)) { setBatchSize(0); return; }
    setIngredients((prev) => {
      const invalid = prev.some((ing) => (ing.percentage || 0) < 0 || (ing.materialPrice || 0) < 0);
      if (invalid) {
        toast.error('قيم غير صالحة', 'النسبة أو سعر المادة لا يقبل قيمة سالبة — صحّحها أولًا.');
        return prev;
      }
      return prev.map((ing) => {
        /* الكمية ووحدتها يتزامنان: نكتب الكمية بوحدة المادة لا بالكيلوجرام */
        const factor = unitFactorOf(ing.materialUnit);
        if (factor === null) return ing; // سطر بوحدة غير صالحة: لا كتابة ولا تصفير
        const kg = calculateQuantityFromPercentage(newSize, ing.percentage);
        const line = resolveMaterialLine({ quantity: kg / factor, price: ing.materialPrice, factor });
        if (!line.valid) return ing;
        return { ...ing, quantity: kg / factor, cost: round2(line.cost ?? 0) };
      });
    });
    setBatchSize(newSize);
  }, [toast, unitFactorOf]);

  // كتابة عدد القطع يدوياً: تتحول للوضع اليدوي وتحدّث حجم الطلبية
  const handlePcsChange = useCallback(
    (v: string) => {
      /* ① النص يُحفظ كما كتبه المستخدم — لا يُفقد ولا يُستبدل */
      setProductPcs(v);
      if (autoPieces) setAutoPieces(false);
      /* ② لا اعتماد على قيمة غير صالحة: لا 1 صامتة ولا حجم طلبية مُعاد حسابه */
      const pcs = parseFloat(v);
      if (!(Number.isFinite(pcs) && pcs > 0)) return;
      if (!pcsUnitsValid) return;
      const g = Math.max(0, (parseFloat(productWeight) || 0) * (productWeightUnitRes.factor as number) * 1000);
      if (!(g > 0)) return;
      const totalGrams = g * pcs;
      const f = batchUnitRes.factor as number;
      applyBatchSize(Math.round((totalGrams / 1000 / f) * 1000) / 1000);
    },
    [autoPieces, pcsUnitsValid, applyBatchSize, batchUnitRes, productWeight, productWeightUnitRes],
  );

  // تغيير حجم الطلبية أو وحدة القياس: لو العدد تلقائي بيتحسب من جديد على طول
  // (تعديل الحالة أثناء الرندر بدل effect — نفس النتيجة بلا رندر زايد)
  const [syncedAutoCount, setSyncedAutoCount] = useState<number | null>(null);
  // لو العدد فاضي أو صفر والوضع تلقائي — نعيده على طول، حتى لو syncedAutoCount
  // ما اتغيرش (ده اللي كان بيخلي الحقل يبقى 0)
  const pcsValueNow = parseFloat(productPcs) || 0;
  if (autoPieces && autoPiecesCount !== null && (syncedAutoCount !== autoPiecesCount || (pcsValueNow <= 0 && productPcs !== String(autoPiecesCount)))) {
    setSyncedAutoCount(autoPiecesCount);
    setProductPcs(String(autoPiecesCount));
  }

  const pricingMaterials: PricingMaterial[] = ingredientLines.map(({ id, name, line }, i) => {
    const grams = line.grams ?? 0;
    const pct = materialsValid && orderWeightGramsForMaterialPct > 0
      ? (grams / orderWeightGramsForMaterialPct) * 100
      : ingredients[i].percentage || 0;
    return {
      id,
      name,
      grams: round2(grams),
      pct,
      pricePerKg: round2(line.pricePerKg ?? 0),
      cost: round2(line.cost ?? 0),
      valid: line.valid,
    };
  });
  // تأكيد إضافة الخامات المحددة من القالب المشترك بكمياتها ووحداتها دفعة واحدة
  const confirmMultiAdd = (sels: MaterialSelection[]) => {
    const seen = new Set(ingredients.map((i) => i.materialId));
    const fresh: Ingredient[] = [];
    for (const s of sels) {
      if (seen.has(s.matId)) continue;
      const material = rawMaterials.find((m) => m.id === s.matId);
      if (!material) continue;
      const unit = s.unit || material.unit;
      const qty = parseFloat(s.qty) || 0;
      const factor = unitFactorOf(unit);
      const line = resolveMaterialLine({ quantity: qty, price: material.price, factor });
      const percentage = line.valid && batchSize > 0 ? ((line.kg ?? 0) / batchSize) * 100 : 0;
      if (!line.valid) {
        toast.warning('وحدة غير معروفة', `الوحدة «${unit || 'بدون وحدة'}» غير مسجّلة — السطر «${material.name}» لن يُحسب في التكلفة حتى تصحّحها.`);
      }
      fresh.push({
        id: `ing-${++ingredientSeq}`,
        materialId: material.id,
        materialName: material.name,
        materialUnit: unit,
        materialPrice: material.price,
        percentage: round4(percentage),
        quantity: round4(qty),
        cost: line.valid ? round2(line.cost ?? 0) : 0,
        available: material.available,
        notes: '',
      });
      seen.add(s.matId);
    }
    if (fresh.length === 0) return;
    setIngredients((prev) => [...prev, ...fresh]);
    toast.success('تمت إضافة المكونات', `تمت إضافة ${fresh.length} ${fresh.length === 1 ? 'مكون' : 'مكونات'} إلى التركيبة بالكميات المحددة`);
    setShowMaterialSelector(false);
  };

  const resetPricingState = useCallback(() => {
    setCosts(initialCosts);
    setSellPrice('');
    setTargetProfitAmount(0);
    setProductWeight('');
    setProductWeightUnit(UNIT_G);
    setProductPcs('');
    setAutoPieces(true);
    setOperatingRows([]);
    setPendingOpRows([]);
    setCostsSkipped(false);
    setMetrics({ costPiece: 0, totalCost: 0, netProfit: 0, netPct: 0, roe: 0, available: true });
  }, []);

  // تطبيق تركيبة جاهزة (من قسم التركيبات) — تعبئة كل النسب والبيانات تلقائياً
  const applyFormula = useCallback(
    (f: Formula) => {
      const size = parseFloat(f.baseBatchSize) || 100;
      setFormulaName(f.name || '');
      setFormulaDescription(f.description || '');
      setBatchSize(size);
      setBatchUnit(f.batchUnit || primaryUnitSymbol || UNIT_KG);
      setFormulaCategory(f.category || '');
      setFormulaStatus(f.status || 'draft');
      setFormulaCode(f.code || '');
      setFormulaQuality(f.quality || '');
      setQualities(loadQualities());
      /* صورة المنتج: لو التركيبة المستوردة معندهاش صورة، منمسحش الصورة الحالية.
       *  الصورة محفوظة data URL جوه التركيبة نفسها، فبنقرأها من `image` (أو من أول
       *  عنصر في `images` لو جت من الـ API). */
      const fImg = f.image || ((f as unknown as { images?: string[] }).images || [])[0] || '';
      setFormulaImage((prev) => fImg || prev);
      setFormulaEmoji(f.emoji || '🧴');
      setImportedFormula({ ...f, image: fImg || undefined });
      setIngredients(
        (f.ingredients || [])
          .filter((ing) => ing.materialName)
          .map((ing, idx) => {
            const material = rawMaterials.find((m) => m.name === ing.materialName);
            const price = ing.price && ing.price > 0 ? ing.price : material?.price || 0;
            return {
              id: `ing-${++ingredientSeq}`,
              materialId: ing.materialId || `src-${idx}`,
              materialName: ing.materialName,
              /* لا وحدة افتراضية لسطر بلا وحدة: السطر يُعلَّم غير صالح بدل حساب رقم مخترع */
              materialUnit: ing.materialUnit || '',
              materialPrice: price,
              percentage: ing.percentage || 0,
              quantity: ing.quantity || 0,
              cost: ing.cost || 0,
              available: material ? material.available : Math.max(ing.quantity || 0, 10000),
              notes: ing.notes || '',
            };
          })
      );
      resetPricingState();
      const saved = f.pricing;
      if (saved) {
        setCosts({
          packaging: Number(saved.packaging) || 0,
          labor: Number(saved.labor) || 0,
          electricity: Number(saved.electricity) || 0,
          water: Number(saved.water) || 0,
          transport: Number(saved.transport) || 0,
          overhead: Number(saved.overhead) || 0,
          other: Number(saved.other) || 0,
          wastagePercent: Number(saved.wastagePercent ?? f.wastagePercent ?? initialCosts.wastagePercent) || 0,
        });
        setProductWeight(saved.productWeight ?? f.productWeight?.replace(/\D/g, '') ?? '');
        setProductWeightUnit(saved.productWeightUnit || UNIT_G);
        setProductPcs(saved.productPcs ?? '');
        setAutoPieces(saved.autoPieces ?? true);
        setSellPrice(saved.sellPrice ?? '');
        setTargetProfitAmount(Number(saved.targetProfitAmount) || 0);
        const rows = (saved.operatingRows || []).map((r) => ({ ...r }));
        setOperatingRows(rows as unknown as OperatingDetail[]);
        setPendingOpRows(rows);
      } else {
        setCosts({
          ...initialCosts,
          packaging: Number(f.packaging) || 0,
          labor: Number(f.labor) || 0,
          electricity: Number(f.electricity) || 0,
          overhead: Number(f.overhead) || 0,
          wastagePercent: Number(f.wastagePercent ?? initialCosts.wastagePercent) || 0,
        });
        let weight = f.productWeight ? f.productWeight.replace(/\D/g, '') : '';
        if (!weight && f.products?.[0]) {
          const weightMatch = f.products[0].match(/(\d+)\s*مل/);
          if (weightMatch) weight = weightMatch[1];
        }
        setProductWeight(weight);
        setSellPrice(f.expectedPrice ? String(f.expectedPrice) : '');
      }
      const savedRows = saved?.operatingRows || [];
      const savedHasCosts = savedRows.some((row) => Number(row.value) > 0);
      setCostsSkipped(saved ? (saved.costsSkipped ?? !savedHasCosts) : false);
      const importedHasIngredients = (f.ingredients || []).some((ing) => ing.materialName);
      const importedHasPricing = !!saved && (Number(saved.productWeight) > 0 || !!saved.sellPrice);
      const nextStep: LabStepId = importedHasPricing ? 4 : importedHasIngredients ? 2 : 1;
      setCurrentStep(nextStep);
      setShowFormulaPicker(false);
      setSearchFormula('');
      toast.info('تم استيراد التركيبة', `اسم التركيبة: ${f.name || '—'} — القسم: ${f.category || '—'}`);
      window.setTimeout(() => scrollToLabStep(nextStep), 80);
    },
    [toast, rawMaterials, resetPricingState, scrollToLabStep, primaryUnitSymbol]
  );

  // قائمة التركيبات الجاهزة المتاحة للقسم الحالي
  const readyFormulas = React.useMemo(() => {
    const all = loadFormulas();
    if (!sectionId) return all;
    const inSection = all.filter((f) => !f.section || f.section === sectionId);
    return inSection.length > 0 ? inSection : all;
  }, [sectionId]);

  const filteredFormulas = readyFormulas.filter(
    (f) =>
      f.name.toLowerCase().includes(searchFormula.trim().toLowerCase()) ||
      (f.category || '').toLowerCase().includes(searchFormula.trim().toLowerCase()) ||
      `${f.code}`.toLowerCase().includes(searchFormula.trim().toLowerCase())
  );

  // حذف مكون
  const removeIngredient = (id: string) => {
    setIngredients((prev) => prev.filter((ing) => ing.id !== id));
  };

  // اختيار مادة من القائمة مع إعادة حساب التكلفة
  const pickLabMaterial = useCallback((ingId: string, matIdValue: string) => {
    const m = rawMaterials.find((x) => x.id === matIdValue);
    setIngredients((prev) => prev.map((ing) => {
      if (ing.id !== ingId) return ing;
      const unit = m ? m.unit : ing.materialUnit;
      const price = m ? m.price : ing.materialPrice;
      const line = resolveMaterialLine({ quantity: ing.quantity, price, factor: unitFactorOf(unit) });
      return {
        ...ing,
        materialId: m ? m.id : ing.materialId,
        materialName: m ? m.name : ing.materialName,
        materialUnit: unit,
        materialPrice: price,
        available: m ? m.available : ing.available,
        cost: line.valid ? round2(line.cost ?? 0) : ing.cost,
      };
    }));
  }, [rawMaterials, unitFactorOf]);

  // تعديل الوزن (بوحدة المادة) → إعادة حساب النسبة والتكلفة
  const setLabWeight = useCallback((id: string, value: string) => {
    const qty = value === '' ? 0 : parseFloat(value) || 0;
    setIngredients((prev) => prev.map((ing) => {
      if (ing.id !== id) return ing;
      const factor = unitFactorOf(ing.materialUnit);
      const line = resolveMaterialLine({ quantity: qty, price: ing.materialPrice, factor });
      /* وحدة غير صالحة: نحفظ الكمية كما كتبها المستخدم فقط ولا نخترع نسبة أو تكلفة */
      if (!line.valid) return { ...ing, quantity: round4(qty) };
      const percentage = batchSize > 0 ? ((line.kg ?? 0) / batchSize) * 100 : 0;
      return { ...ing, quantity: round4(qty), percentage: round4(percentage), cost: round2(line.cost ?? 0) };
    }));
  }, [batchSize, unitFactorOf]);

  // تعديل النسبة % → إعادة حساب الوزن والتكلفة
  const setLabPct = useCallback((id: string, value: string) => {
    const p = value === '' ? 0 : parseFloat(value) || 0;
    setIngredients((prev) => prev.map((ing) => {
      if (ing.id !== id) return ing;
      const factor = unitFactorOf(ing.materialUnit);
      /* وحدة غير صالحة: تُحفظ النسبة وحدها، ولا تُشتق كمية ولا تكلفة */
      if (factor === null) return { ...ing, percentage: round4(p) };
      const kg = (batchSize * p) / 100;
      const line = resolveMaterialLine({ quantity: kg / factor, price: ing.materialPrice, factor });
      if (!line.valid) return { ...ing, percentage: round4(p) };
      return { ...ing, percentage: round4(p), quantity: round4(kg / factor), cost: round2(line.cost ?? 0) };
    }));
  }, [batchSize, unitFactorOf]);

  // تعديل السعر → إعادة حساب التكلفة
  const setLabPrice = useCallback((id: string, value: string) => {
    const price = value === '' ? 0 : parseFloat(value) || 0;
    setIngredients((prev) => prev.map((ing) => {
      if (ing.id !== id) return ing;
      const line = resolveMaterialLine({ quantity: ing.quantity, price, factor: unitFactorOf(ing.materialUnit) });
      if (!line.valid) return { ...ing, materialPrice: price };
      return { ...ing, materialPrice: price, cost: round2(line.cost ?? 0) };
    }));
  }, [unitFactorOf]);

  // تغيير وحدة المادة مع الحفاظ على نفس الوزن الفعلي
  const setLabUnit = useCallback((id: string, unit: string) => {
    if (!unit) return;
    setIngredients((prev) => prev.map((ing) => {
      if (ing.id !== id) return ing;
      const oldFactor = unitFactorOf(ing.materialUnit);
      const newFactor = unitFactorOf(unit);
      /* أي طرف غير صالح: تُغيَّر الوحدة فقط، ولا تُخترع كمية ولا تكلفة */
      if (oldFactor === null || newFactor === null) return { ...ing, materialUnit: unit };
      const quantity = ((ing.quantity || 0) * oldFactor) / newFactor;
      const line = resolveMaterialLine({ quantity, price: ing.materialPrice, factor: newFactor });
      if (!line.valid) return { ...ing, materialUnit: unit };
      return { ...ing, materialUnit: unit, quantity: round4(quantity), cost: round2(line.cost ?? 0) };
    }));
  }, [unitFactorOf]);

  // تكرار الصف
  const copyLabIngredient = useCallback((id: string) => {
    const src = ingredients.find((i) => i.id === id);
    if (!src) return;
    setIngredients((prev) => [...prev, { ...src, id: `ing-${++ingredientSeq}` }]);
  }, [ingredients]);

  // حقل «حجم الطلبية» في تسعير المنتج — نص بيتحول لرقم، والوحدة بتتمشي مع الوزن
  const handleBatchSizeInput = useCallback((v: string) => {
    applyBatchSize(parseFloat(v) || 0);
  }, [applyBatchSize]);

  // حفظ/تحديث التركيبة مع بيانات التسعير كاملة
  const handleSaveNewFormula = () => {
    const missing: string[] = [];
    if (!formulaName.trim()) missing.push('اسم التركيبة');
    if (!formulaDescription.trim()) missing.push('الوصف');
    if (!(batchSize > 0)) missing.push('حجم الطلبية');
    if (!batchUnit) missing.push('وحدة الطلبية');
    if (!formulaCategory.trim()) missing.push('القسم');
    if (!formulaCode.trim()) missing.push('الكود');
    if (!formulaStatus) missing.push('الحالة');
    if (!formulaQuality.trim()) missing.push('درجة الجودة');
    if (missing.length) {
      toast.warning('بيانات التركيبة ناقصة', `أكمل: ${missing.join('، ')}`);
      setCurrentStep(1);
      window.setTimeout(() => scrollToLabStep(1), 40);
      return;
    }
    const qualityColor = qualities.find((q) => q.id === formulaQuality)?.c;
    const payload = {
      code: formulaCode.trim(),
      name: formulaName.trim(),
      category: formulaCategory,
      categoryColor: sectionId === 'cosmetics' ? 'category-cosmetics' : sectionId === 'perfumes' ? 'category-perfumes' : 'category-detergents',
      emoji: formulaEmoji || '🧴',
      image: formulaImage || undefined,
      description: formulaDescription,
      baseBatchSize: String(batchSize || 0),
      batchUnit: batchUnit || primaryUnitSymbol || UNIT_KG,
      status: formulaStatus as Formula['status'],
      quality: formulaQuality,
      qualityColor,
      ingredientsCount: ingredients.length,
      /* لا تُخزَّن تكلفة تقديرية ما دام سطر خامة غير صالح */
      estimatedCost: materialsValid ? String(round2(rawMaterialsCost)) : '',
      expectedPrice: sellPrice || undefined,
      productWeight: productWeight || undefined,
      orderQuantity: productPcs || undefined,
      section: sectionId,
      packaging: costs.packaging,
      labor: costs.labor,
      electricity: costs.electricity,
      overhead: costs.overhead,
      wastagePercent: costs.wastagePercent,
      pricing: {
        productWeight,
        productWeightUnit,
        productPcs,
        autoPieces,
        sellPrice,
        targetProfitAmount,
        wastagePercent: costs.wastagePercent,
        packaging: costs.packaging,
        labor: costs.labor,
        electricity: costs.electricity,
        water: costs.water,
        transport: costs.transport,
        overhead: costs.overhead,
        other: costs.other,
        operatingRows: operatingRows.map((r) => ({
          id: r.id,
          name: r.name,
          category: r.category,
          mode: r.mode,
          value: r.value,
        })),
        costsSkipped,
      },
      products: [],
      steps: [],
      warnings: [],
      tips: [],
      ingredients: ingredients
        .filter((ing) => ing.materialName)
        .map((ing) => ({
          id: ing.id,
          materialId: ing.materialId,
          materialName: ing.materialName,
          materialUnit: ing.materialUnit,
          percentage: ing.percentage,
          quantity: ing.quantity,
          cost: ing.cost,
          price: ing.materialPrice,
          notes: ing.notes,
        })),
    };
    const saved = importedFormula
      ? updateFormula(importedFormula.id, payload) ?? createFormula(payload)
      : createFormula(payload);
    setImportedFormula(saved);
    toast.success('تم الحفظ في قسم التركيبات', `التركيبة "${saved.name}" أصبحت جاهزة ومحفوظة (${saved.code})`);
  };

  const goToStep = (id: LabStepId) => {
    if (!isStepUnlocked(id)) return;
    setCurrentStep(id);
    window.setTimeout(() => scrollToLabStep(id), 40);
  };

  const handleExportPricingPdf = () => {
    if (!pricingDone) {
      toast.warning('لسه فيه خطوات ناقصة', 'كمّل تسعير المنتج الأول عشان تقدر تصدّر PDF');
      setCurrentStep(firstIncompleteStep);
      window.setTimeout(() => scrollToLabStep(firstIncompleteStep), 40);
      return;
    }
    setCurrentStep(5);
    setExportToken((n) => n + 1);
    window.setTimeout(() => scrollToLabStep(5), 40);
  };

  const stepRequirements: Record<LabStepId, LabRequirement[]> = {
    1: [
      { label: 'اسم التركيبة مكتوب', met: !!formulaName.trim() },
      { label: 'وصف التركيبة مكتوب', met: !!formulaDescription.trim() },
      { label: 'حجم الطلبية أكبر من صفر', met: batchSize > 0 },
      { label: 'وحدة الطلبية محددة', met: !!batchUnit },
      { label: 'القسم محدد', met: !!formulaCategory.trim() },
      { label: 'كود التركيبة مكتوب', met: !!formulaCode.trim() },
      { label: 'حالة التركيبة محددة', met: !!formulaStatus },
      { label: 'درجة الجودة مختارة', met: !!formulaQuality.trim() },
    ],
    2: [
      { label: 'مكوّن واحد على الأقل', met: ingredients.length > 0 },
      { label: 'مجموع النسب 100%', met: ingredients.length > 0 && percentageValidation.valid },
    ],
    3: [
      { label: 'تسجيل بند تشغيل (اختياري — تُتخطى تلقائيًا)', met: costsDone },
    ],
    4: [
      { label: 'وزن القطعة أكبر من صفر', met: (parseFloat(productWeight) || 0) > 0 },
      { label: 'عدد القطع أكبر من صفر', met: (parseFloat(productPcs) || 0) > 0 },
      { label: 'سعر البيع أكبر من صفر', met: sellPriceNum > 0 },
    ],
    5: [
      { label: 'اكتمال بيانات التسعير', met: pricingDone },
    ],
  };
  const lockedGateRequirements = (step: LabStepId): LabRequirement[] => {
    const previousStep = Math.max(1, step - 1) as LabStepId;
    if (stepRequirements[previousStep].some((requirement) => !requirement.met)) return stepRequirements[previousStep];
    const blockingStep = ([1, 2, 3, 4] as LabStepId[]).filter((id) => id < step).find((id) => !stepDone[id]);
    return stepRequirements[blockingStep ?? previousStep];
  };
  // التحقق من توفر المخزون
  const checkStockAvailability = () => {
    return ingredients.map((ing) => ({
      ...ing,
      isAvailable: ing.available >= ing.quantity,
      shortage: Math.max(0, ing.quantity - ing.available),
    }));
  };

  const stockStatus = checkStockAvailability();
  const stockShortages = stockStatus.filter((s) => !s.isAvailable);
  const hasStockIssues = stockShortages.length > 0;

  const copyFormulaSummary = async () => {
    const lines = [
      `التركيبة: ${formulaName.trim() || '—'}`,
      `الكود: ${formulaCode.trim() || '—'}`,
      `حجم الطلبية: ${formatNumber(batchSize)} ${batchUnit || primaryUnitSymbol || UNIT_KG}`,
      `وزن القطعة: ${productWeight || '—'} ${productWeightUnit}`,
      `عدد القطع: ${productPcs || '—'}`,
      `تكلفة القطعة: ${materialsValid ? formatCurrency(productUnitCost) : '—'}`,
      `سعر البيع: ${sellPrice ? formatCurrency(sellPriceNum) : '—'}`,
      `إجمالي المبيعات: ${materialsValid ? formatCurrency(salesValue) : '—'}`,
      `صافي الربح: ${materialsValid ? `${formatCurrency(profitOrder)} (${formatNumber(marginPctValue, 2)}%)` : '—'}`,
    ];
    const text = lines.join('\n');
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        area.remove();
      }
      toast.success('تم نسخ التركيبة', 'ملخص التركيبة والتسعير في الحافظة');
    } catch {
      toast.warning('تعذر النسخ', 'المتصفح منع الوصول إلى الحافظة');
    }
  };

  const cancelImportedFormula = useCallback(() => {
    if (importedFormula) clearLive(groupKey(formulaName, formulaCode));
    setImportedFormula(null);
    setFormulaName('');
    setFormulaDescription('');
    setBatchSize(0);
    setBatchUnit('');
    setFormulaCategory('');
    setFormulaStatus('');
    setFormulaCode('');
    setFormulaQuality('');
    setIngredients([]);
    setProductWeight('');
    setProductPcs('');
    setFormulaImage('');
    setFormulaEmoji('🧴');
    resetPricingState();
    setCostsSkipped(false);
    setCurrentStep(1);
    toast.info('تمت إزالة التركيبة المستوردة', 'عادت الحقول فاضية وجاهزة لإدخال تركيبة جديدة');
    window.setTimeout(() => scrollToLabStep(1), 60);
  }, [formulaCode, formulaName, importedFormula, resetPricingState, scrollToLabStep, toast]);

  const clearFormulaContents = useCallback(() => {
    const liveKeys = new Set<string>();
    if (formulaName.trim() || formulaCode.trim()) liveKeys.add(groupKey(formulaName, formulaCode));
    if (importedFormula) liveKeys.add(groupKey(importedFormula.name, importedFormula.code));
    liveKeys.forEach((key) => clearLive(key));
    setImportedFormula(null);
    setFormulaName('');
    setFormulaDescription('');
    setBatchSize(0);
    setBatchUnit('');
    setFormulaCategory('');
    setFormulaStatus('');
    setFormulaCode('');
    setFormulaQuality('');
    setIngredients([]);
    setProductWeight('');
    setProductPcs('');
    setFormulaImage('');
    setFormulaEmoji('🧴');
    resetPricingState();
    setCurrentStep(1);
    setShowClearConfirm(false);
    toast.info('تم حذف محتويات التركيبة', 'الصفحة فاضية وجاهزة لإدخال تركيبة جديدة');
    window.setTimeout(() => scrollToLabStep(1), 60);
  }, [formulaCode, formulaName, importedFormula, resetPricingState, scrollToLabStep, toast]);

  return (
    <div data-section="formula-lab" className="form-tinted" style={{
      // الهوية من المصدر الموحد: كهرماني
      ...moduleCssVars('formula-lab'),
      /* درجات قالب المكونات والكميات — بنفسجية كما كانت */
      ['--sc-05' as string]: shade(ingredientsColor, 95),
      ['--sc-06' as string]: shade(ingredientsColor, 94),
      ['--sc-08' as string]: shade(ingredientsColor, 93),
      ['--sc-0A' as string]: shade(ingredientsColor, 92),
      ['--sc-0C' as string]: shade(ingredientsColor, 91),
      ['--sc-0F' as string]: shade(ingredientsColor, 90),
      ['--sc-10' as string]: shade(ingredientsColor, 90),
      ['--sc-12' as string]: shade(ingredientsColor, 88),
      ['--sc-14' as string]: shade(ingredientsColor, 87),
      ['--sc-22' as string]: shade(ingredientsColor, 84),
      ['--sc-33' as string]: shade(ingredientsColor, 76),
      ['--sc-44' as string]: shade(ingredientsColor, 69),
      ['--sc-55' as string]: shade(ingredientsColor, 62),
      ['--sc-66' as string]: shade(ingredientsColor, 55),
      ['--sc-88' as string]: shade(ingredientsColor, 42),
      ['--sc-99' as string]: shade(ingredientsColor, 34),
      ['--sl-22' as string]: shade(ingredientsLight, 84),
      ['--sl-26' as string]: shade(ingredientsLight, 81),
    }}>
      {/* الهيدر */}
      <div className="page-header">
        <div className="flex items-center gap-4">
          <div className="si-formula-lab-1 w-14 h-14 shrink-0 dsr-control flex items-center justify-center shadow-lg" >
            <FlaskConical className="text-[color:var(--sys-surface)]" size={28} />
          </div>
          <div>
            <h1 className="page-title">{t('formula_lab.title')}</h1>
            <p className="page-subtitle text-sm mt-1">
              إنشاء وحساب تكلفة وتسعير الطلبيات
            </p>
          </div>
        </div>
        <div className="page-header-actions">
          <HeaderActionButton label="نسخ التركيبة" icon={<Copy size={18} />} color={FORMULA_LAB_COLORS.amber600} colorLight={FORMULA_LAB_COLORS.amber400} gradient index={0} onClick={() => { void copyFormulaSummary(); }} />
          <HeaderActionButton label="تصدير PDF" icon={<Download size={18} />} color={FORMULA_LAB_COLORS.amber600} colorLight={FORMULA_LAB_COLORS.amber400} gradient index={1} onClick={handleExportPricingPdf} />
          <HeaderActionButton label="حفظ التركيبة" icon={<Save size={18} />} color={FORMULA_LAB_COLORS.amber600} colorLight={FORMULA_LAB_COLORS.amber400} gradient index={2} onClick={handleSaveNewFormula} />
        </div>
      </div>

      <LabStepper
        steps={LAB_STEPS}
        current={activeStep}
        done={stepDone}
        unlocked={isStepUnlocked}
        onSelect={goToStep}
      />

      <div className="formula-lab-container">
        {/* القسم الرئيسي */}
        <div className="space-y-6">
          {/* معلومات التركيبة */}
          <LabStepShell
            id="lab-step-1"
            meta={LAB_STEPS[0]}
            current={activeStep === 1}
            done={stepDone[1]}
            unlocked={isStepUnlocked(1)}
            requirements={stepRequirements[1]}
            lockedRequirements={[]}
            integrated
          >
          {({ actions: stepActions, guide: stepGuide }) => (
          <FormCard
            className="formula-lab-info-card"
            title="معلومات التركيبة"
            subtitle="الاسم وحجم الطلبية وصورة المنتج"
            icon={FlaskConical}
            actions={
              <>
                {stepActions}
                {hasFormulaContent && (
                  <Button
                    bare
                    type="button"
                    className="form-card-action is-danger lab-pop"
                    onClick={() => setShowClearConfirm(true)}
                    title={
                      isImported
                        ? 'إزالة التركيبة المستوردة ومسح محتويات الصفحة'
                        : 'حذف كل محتويات التركيبة من الصفحة'
                    }
                  >
                    <Trash2 size={15} />
                    {isImported ? 'إزالة التركيبة' : 'حذف المحتويات'}
                  </Button>
                )}
              </>
            }
          >
              {stepGuide}
              {/* 🖼️ الصورة + الاستيراد + حالة التركيبة — شريط واحد منظم */}
              <div
                className="si-formula-lab-2"
              >
                {/* ① صورة المنتج */}
                <div className="si-formula-lab-3">
                  <div
                    className="si-formula-lab-4"
                  >
                    {formulaImage ? (
                      <Img src={formulaImage} alt={formulaName || 'صورة المنتج'} className="si-formula-lab-5" />
                    ) : (
                      <span className="si-formula-lab-6">{formulaEmoji}</span>
                    )}
                  </div>
                  <div className="si-formula-lab-7">
                    <p className="si-formula-lab-8">صورة المنتج</p>
                    <p className="si-formula-lab-9">
                      بتظهر فوق كارت التسعير وفي البريزنتيشن وصفحة التصدير
                    </p>
                    <div className="si-formula-lab-10">
                      <Button
                        bare
                        type="button"
                        onClick={() => imageInputRef.current?.click()}
                        className="form-card-action"
                      >
                        <ImageIcon size={15} /> {formulaImage ? 'تغيير الصورة' : 'رفع صورة'}
                      </Button>
                      {formulaImage && (
                        <Button
                          bare
                          type="button"
                          onClick={() => setFormulaImage('')}
                          className="form-card-action is-outline-danger"
                        >
                          <X size={15} /> إزالة الصورة
                        </Button>
                      )}
                      <FileInput inputRef={imageInputRef} accept="image/*" onChange={onImageFile} />
                    </div>
                  </div>
                </div>

                {/* ② استيراد تركيبة جاهزة */}
                <div className="si-formula-lab-11">
                  <span className="si-formula-lab-12">
                    <Sparkles size={22} />
                  </span>
                  <div className="si-formula-lab-7">
                    <p className="si-formula-lab-8">استيراد تركيبة جاهزة</p>
                    <p className="si-formula-lab-9">
                      اختر تركيبة من قسم التركيبات لتعبئة اسم المنتج ونسب المواد وحجم الطلبية تلقائياً
                    </p>
                    <div className="si-formula-lab-10">
                      <Button
                        bare
                        type="button"
                        onClick={() => setShowFormulaPicker(true)}
                        className="form-card-action"
                      >
                        <Sparkles size={16} /> اختيار تركيبة جاهزة
                      </Button>
                      {importedFormula && (
                        <Button
                          bare
                          type="button"
                          onClick={cancelImportedFormula}
                          className="form-card-action is-danger"
                        >
                          <Trash2 size={15} /> إلغاء الاستيراد
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                {/* ③ حالة التركيبة / حفظ الجديدة */}
                <div className="si-formula-lab-13">
                  {isImported ? (
                    <div
                      className="si-formula-lab-14 bravo-fl-import-card"
                    >
                      <span
                        className="si-formula-lab-15 bravo-fl-import-badge"
                      >
                        <BadgeCheck size={24} />
                      </span>
                      <div className="si-formula-lab-16">
                        <span
                          className="si-formula-lab-17 bravo-fl-import-tag"
                        >
                          <BadgeCheck size={12} /> تركيبة جاهزة مستوردة
                        </span>
                        <p title={formulaName || '—'} className="si-formula-lab-18">
                          {formulaName || '—'}
                        </p>
                        <span
                          className="si-formula-lab-19 bravo-fl-import-cat"
                        >
                          {formulaCategory || 'بدون قسم'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <>
                      <span className="si-formula-lab-20">
                        <FlaskConical size={22} />
                      </span>
                      <div className="si-formula-lab-21">
                        <p className="si-formula-lab-22">تركيبة جديدة — لم تُحفظ بعد</p>
                        <Button
                          bare
                          type="button"
                          onClick={handleSaveNewFormula}
                          className="form-card-action flv-save-btn"
                        >
                          <Save size={16} /> حفظ التركيبة
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              </div>
                  {(() => {
                    const f = importedFormula ?? EMPTY_LAB_FORMULA;
                    const ST = (() => {
                      switch (formulaStatus || f.status) {
                        case 'approved': return { bg: FORMULA_LAB_COLORS.green600, glow: FORMULA_LAB_COLORS.greenGlow };
                        case 'testing': return { bg: FORMULA_LAB_COLORS.amber600, glow: FORMULA_LAB_COLORS.amberGlow };
                        case 'archived': return { bg: FORMULA_LAB_COLORS.blue600, glow: FORMULA_LAB_COLORS.blueGlow };
                        default: return { bg: FORMULA_LAB_COLORS.slate500, glow: FORMULA_LAB_COLORS.slateGlow };
                      }
                    })();
                    return (
<div
                        className="si-formula-lab-23 mt-4 bravo-fl-info-card"
                      >
                        {/* الحقول: الاسم · الوصف · حجم الطلبية · القسم · الكود · الحالة */}
                        <div className="si-formula-lab-24">
                          <div className="pp-formula-info-grid">
                            <div className="pp-info-wide">
                              <label className="si-formula-lab-25 input-label block mb-2 text-center" >اسم التركيبة</label>
                              <div className="si-formula-lab-26 lab-box" >
                                <TextField
                                  plain
                                  type="text"
                                  className="flv-field-wide"
                                  placeholder="اسم التركيبة"
                                  value={formulaName}
                                  onChange={setFormulaName}
                                />
                              </div>
                            </div>

                            <div className="pp-info-wide">
                              <label className="si-formula-lab-25 input-label block mb-2 text-center" >وصف التركيبة</label>
                              <div className="si-formula-lab-26 lab-box" >
                                <TextField
                                  plain
                                  type="text"
                                  className="flv-field-wide"
                                  placeholder="وصف مختصر للتركيبة"
                                  value={formulaDescription}
                                  onChange={setFormulaDescription}
                                />
                              </div>
                            </div>

<div className="si-formula-lab-27">
                              <label className="si-formula-lab-25 input-label block mb-2 text-center" >حجم الطلبية</label>
                              {/* رقم + وحدة جوّه نفس المربع — زي باقي الحقول بالظبط */}
                              <div className="si-formula-lab-28 lab-box" >
                                <TextField
                                  plain
                                  type="text"
                                  inputMode="decimal"
                                  dir="ltr"
                                  className="flv-qty-field"
                                  placeholder="0"
                                  value={batchSize ? String(batchSize) : ''}
                                  onChange={(v) => handleBatchSizeInput(v.replace(/[^0-9.]/g, ''))}
                                />
                                <UnitSelect
                                  options={unitsState.symbols.map((x) => ({ value: x, label: x }))}
                                  value={batchUnit}
                                  placeholder={primaryUnitSymbol}
                                  popupClassName="lab-amber-popup"
                                  onChange={(v) => setBatchUnit(v)}
                                  title="وحدة قياس حجم الطلبية"
                                />
                              </div>
                            </div>
                            <div className="si-formula-lab-29">
                              <label className="si-formula-lab-25 input-label block mb-2 text-center" >القسم</label>
                              <div className="si-formula-lab-30 lab-box" >
                                <Select
                                  options={categoryOptions.map((c) => ({ value: c, label: c }))}
                                  value={formulaCategory}
                                  valueLabel={formulaCategory || 'اختر القسم'}
                                  placeholder="اختر القسم"
                                  popupClassName="lab-amber-popup"
                                  onChange={(v) => setFormulaCategory(v)}
                                />
                              </div>
                            </div>

                            <div className="si-formula-lab-31">
                              <label className="si-formula-lab-25 input-label block mb-2 text-center" >الكود</label>
                              <div className="si-formula-lab-30 lab-box" >
                                <TextField
                                  plain
                                  type="text"
                                  className="flv-field-sm"
                                  placeholder="FRM-000"
                                  value={formulaCode}
                                  onChange={setFormulaCode}
                                />
                              </div>
                            </div>

                            <div className="si-formula-lab-32">
                              <label className="si-formula-lab-25 input-label block mb-2 text-center" >الحالة</label>
                              <div className="si-formula-lab-30 lab-box" >
                                <Select
                                  options={[
                                    { value: 'approved', label: 'معتمدة' },
                                    { value: 'testing', label: 'تحت الاختبار' },
                                    { value: 'draft', label: 'مسودة' },
                                    { value: 'archived', label: 'مؤرشفة' },
                                  ]}
                                  valueLabel={formulaStatus ? statusLabel(formulaStatus) : 'اختر الحالة'}
                                  value={formulaStatus}
                                  popupClassName="lab-amber-popup"
                                  onChange={(v) => setFormulaStatus(v as Formula['status'])}
                                />
                              </div>
                            </div>

                            <div className="si-formula-lab-33">
                              <BlockRenderer
                                id="quality-family"
                                variant="cards"
                                tone="accent"
                                value={formulaQuality}
                                onChange={setFormulaQuality}
                                qualities={qualities}
                                onCreateQuality={createQuality}
                                onUpdateQuality={updateQuality}
                                onDeleteQuality={removeQuality}
                                accent={{ main: FORMULA_LAB_COLORS.amber400, dark: FORMULA_LAB_COLORS.amber600, border: FORMULA_LAB_COLORS.amberBorder }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="si-formula-lab-34 lab-box" >
                          <Info size={16} className="shrink-0" color={FORMULA_LAB_COLORS.white} />
                          <p className="si-formula-lab-35">
                            أي تعديل في حجم الطلبية يعيد حساب كمية كل مكوّن في جدول الكميات بالأسفل تلقائياً
                          </p>
                        </div>

                        {/* الحافة السفلية بلون الفورم */}
                        <div className="si-formula-lab-36" />
                      </div>
                    );
                  })()}
          </FormCard>
          )}
          </LabStepShell>

          {/* المكونات — مطابق لقسم التركيبات */}
          <LabStepShell
            id="lab-step-2"
            meta={LAB_STEPS[1]}
            current={activeStep === 2}
            done={stepDone[2]}
            unlocked={isStepUnlocked(2)}
            requirements={stepRequirements[2]}
            lockedRequirements={lockedGateRequirements(2)}
            integrated
          >
          {({ actions: stepActions, guide: stepGuide }) => (
          <FormCard
            className="ingredients-card"
            title="المكونات والكميات"
            subtitle="تفصيل الخامات والنسب والكميات وتكلفتها"
            icon={FlaskConical}
            accent={FORMULA_LAB_COLORS.violet600}
            actions={
              <>
                {stepActions}
                <span className="form-card-count"><CountText value={ingredients.length} /> مكون</span>
                <Button
                  bare
                  type="button"
                  className="form-card-action"
                  onClick={() => setShowMaterialSelector(true)}
                >
                  <Plus size={16} /> إضافة مكون
                </Button>
              </>
            }
          >
              {stepGuide}
              {hasStockIssues && (
                <div className="lab-stock-alert" role="alert">
                  <div className="lab-stock-alert-head">
                    <span className="lab-stock-alert-icon">
                      <AlertTriangle size={20} strokeWidth={2.5} />
                    </span>
                    <div>
                      <strong>بعض المواد غير متوفرة بالكمية المطلوبة</strong>
                      <p>الكمية المطلوبة أكبر من الكمية المتاحة في المخزن. راجع المواد المحددة باللون الأحمر.</p>
                    </div>
                  </div>
                  <ul className="lab-stock-alert-list">
                    {stockShortages.map((item) => (
                      <li key={item.id}>
                        <b>{item.materialName || 'مادة بدون اسم'}</b>
                        <span>المطلوب <strong>{formatQty(item.quantity, item.materialUnit || batchUnit)}</strong></span>
                        <span>المتاح <strong>{formatQty(item.available, item.materialUnit || batchUnit)}</strong></span>
                        <span className="is-shortage">النقص <strong>{formatQty(item.shortage, item.materialUnit || batchUnit)}</strong></span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {ingredients.length === 0 ? (
                <EmptyState
                  className="py-12"
                  icon={<FlaskConical />}
                  title="لا توجد مكونات"
                  description="ابدأ بإضافة المواد الخام للتركيبة"
                  descriptionVariant="spaced"
                  action={
                    <Button
                      bare
                      onClick={() => setShowMaterialSelector(true)}
                      className="form-card-action"
                    >
                      <Plus size={18} />
                      إضافة مكون
                    </Button>
                  }
                />
              ) : (
                <>
                  <IngTableHeader variant="edit" />
                  {ingredients.map((ing, i) => {
                    const rowMatId = ing.materialId || (ing.materialName ? `custom-${ing.id}` : '');
                    const rowMaterialOptions = !ing.materialId || rawMaterials.some((m) => m.id === ing.materialId)
                      ? rawMaterials
                      : [...rawMaterials, { id: ing.materialId, name: ing.materialName || 'مادة مخصصة', unit: ing.materialUnit || primaryUnitSymbol || UNIT_KG, price: ing.materialPrice ?? 0, available: Math.max(ing.available, ing.quantity || 0, 1000), category: 'إضافات' } as RawMaterial];
                    return (
                      <MoneyIngEditRow
                        key={ing.id}
                        idx={i}
                        materialOptions={rowMaterialOptions.map((m) => ({ value: m.id, label: m.name }))}
                        materialValue={rowMatId}
                        unitOptions={unitsState.symbols.map((s) => ({ value: s, label: s }))}
                        unitValue={ing.materialUnit || batchUnit}
                        qtyText={String(round4(ing.quantity || 0))}
                        pctText={String(round4(ing.percentage || 0))}
                        pctDisplay={`${formatNumber(ing.percentage || 0, 2)}%`}
                        pctEditable
                        priceText={String(ing.materialPrice ?? 0)}
                        costText={
                          ingredientLines[i].line.valid
                            ? <MoneyAmount plain value={round2(ingredientLines[i].line.cost ?? 0)} />
                            : <span title={`الوحدة «${ing.materialUnit || 'بدون وحدة'}» غير معروفة — التكلفة غير متاحة`}>—</span>
                        }
                        stockIssue={ing.available < (ing.quantity || 0)}
                        onPick={(v) => pickLabMaterial(ing.id, v)}
                        onUnit={(v) => setLabUnit(ing.id, v)}
                        onWeight={(v) => setLabWeight(ing.id, v)}
                        onPct={(v) => setLabPct(ing.id, v)}
                        onPrice={(v) => setLabPrice(ing.id, v)}
                        onCopy={() => copyLabIngredient(ing.id)}
                        onRemove={() => removeIngredient(ing.id)}
                      />
                    );
                  })}
                  <div className="mt-4">
                    <div className="mb-3">
                      <IngSummaryCard label="الإجمالي" value="ملخص الكميات والتكاليف" icon={<ClipboardList size={32} strokeWidth={2.5} className="mx-auto mb-1.5 text-[color:var(--sys-surface)] drop-shadow" />} c={FORMULA_LAB_COLORS.amber600} cl={FORMULA_LAB_COLORS.amber400} />
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      <IngSummaryCard label="عدد المواد في التركيبة" value={`${formatNumber(ingredients.length, 0)} مادة`} icon={<ListOrdered size={28} strokeWidth={2.5} className="mx-auto mb-1.5 text-[color:var(--sys-surface)] drop-shadow" />} c={FORMULA_LAB_COLORS.violet600} cl={FORMULA_LAB_COLORS.violet400} />
                      <IngSummaryCard label="الكمية الكلية" value={batchSize ? formatQty(batchSize, batchUnit) : '—'} icon={<FlaskConical size={28} strokeWidth={2.5} className="mx-auto mb-1.5 text-[color:var(--sys-surface)] drop-shadow" />} c={FORMULA_LAB_COLORS.blue600} cl={FORMULA_LAB_COLORS.blue400} />
                      <IngSummaryCard label="إجمالي النسب" value={`${formatNumber(totalPercentage, 2)}%`} icon={<Percent size={28} strokeWidth={2.5} className="mx-auto mb-1.5 text-[color:var(--sys-surface)] drop-shadow" />} c={percentageValidation.valid ? FORMULA_LAB_COLORS.emerald600 : FORMULA_LAB_COLORS.red600} cl={percentageValidation.valid ? FORMULA_LAB_COLORS.emerald400 : FORMULA_LAB_COLORS.red400} />
                      <IngSummaryCard label="التكلفة الإجمالية للطلبية" value={materialsValid ? <MoneyAmount plain value={rawMaterialsCost} /> : '—'} icon={<DollarSign size={28} strokeWidth={2.5} className="mx-auto mb-1.5 text-[color:var(--sys-surface)] drop-shadow" />} c={FORMULA_LAB_COLORS.amber600} cl={FORMULA_LAB_COLORS.amber400} />
                    </div>
                    {!percentageValidation.valid && ingredients.length > 0 && (
                      <>
                        <div className="si-formula-lab-37 pct-warn-card mt-3 dsr-control p-4" >
                          <div className="pct-warn-head flex items-center gap-3 dsr-control px-2 py-1">
                            <span className="si-formula-lab-38 flex items-center justify-center w-10 h-10 dsr-pill bg-[color:var(--sys-surface)] shrink-0 leading-none" >
                              <AlertTriangle size={22} strokeWidth={2.4} className="text-[var(--fl-red-700)] block" />
                            </span>
                            <p className="si-formula-lab-39 text-lg font-black text-[color:var(--sys-surface)] leading-snug" >النسب غير مضبوطة — اجمعها حتى تكون 100%</p>
                          </div>
                          <div className="mt-3 grid sm:grid-cols-3 gap-2">
                            <WarnStat
                              label="مجموع النسب الحالي"
                              value={`${formatNumber(totalPercentage, 2)}%`}
                              c={FORMULA_LAB_COLORS.red800} cl={FORMULA_LAB_COLORS.red600} icon={<Percent size={15} strokeWidth={2.5} className="text-[var(--fl-red-800)]" />}
                            />
                            {totalPercentage < 100 ? (
                              <WarnStat
                                label="تحتاج زيادة"
                                value={`${formatNumber(100 - totalPercentage, 2)}%`}
                                c={FORMULA_LAB_COLORS.red800} cl={FORMULA_LAB_COLORS.red600} icon={<ArrowUpRight size={15} strokeWidth={2.5} className="text-[var(--fl-red-800)]" />}
                              />
                            ) : (
                              <WarnStat
                                label="زيادة فوق الـ 100"
                                value={`${formatNumber(totalPercentage - 100, 2)}%`}
                                c={FORMULA_LAB_COLORS.red800} cl={FORMULA_LAB_COLORS.red600} icon={<ArrowUpRight size={15} strokeWidth={2.5} className="text-[var(--fl-red-800)]" />}
                              />
                            )}
                            <WarnStat
                              label="المطلوب"
                              value="100%"
                              c={FORMULA_LAB_COLORS.emerald700} cl={FORMULA_LAB_COLORS.emerald400} icon={<Check size={15} strokeWidth={2.5} className="text-[var(--fl-emerald-800)]" />}
                            />
                          </div>
                          <p className="si-formula-lab-40 relative mt-3 text-base font-bold text-[color:color-mix(in_srgb,var(--sys-surface)_95%,transparent)] text-center" >عدّل نسب إحدى الخامات حتى يصل المجموع إلى 100%</p>
                        </div>
                      </>
                    )}
                  </div>
                </>
              )}
          </FormCard>
          )}
          </LabStepShell>

          {/* 💰 تكاليف التشغيل — تعبئة وعمالة وكهرباء ومصاريف أخرى */}
          <LabStepShell
            id="lab-step-3"
            meta={LAB_STEPS[2]}
            current={activeStep === 3}
            done={stepDone[3]}
            unlocked={isStepUnlocked(3)}
            requirements={stepRequirements[3]}
            lockedRequirements={lockedGateRequirements(3)}
            integrated
          >
          {({ actions: stepActions, guide: stepGuide }) => (
          <CostIntelligenceSection
            raw={rawMaterialsCost}
            baseUnavailable={!materialsValid}
            batchSize={Number(batchSize) || 0}
            batchUnit={batchUnit}
            ingCount={ingredients.length}
            sellPrice={sellPriceNum}
            formulaName={formulaName}
            pieces={pcsOrder}
            initialRows={pendingOpRows as unknown as OperatingCostRow[] | null}
            onOperating={setOperatingTotals}
            onOperatingDetails={setOperatingRows}
            headerActions={stepActions}
            guide={stepGuide}
            className="lab-step-flush"
          />
          )}
          </LabStepShell>

          {/* 🧮 تسعير المنتج — تكلفة القطعة وتكلفة الطلبية والتعادل والسعر المقترح */}
          <LabStepShell
            id="lab-step-4"
            meta={LAB_STEPS[3]}
            current={activeStep === 4}
            done={stepDone[4]}
            unlocked={isStepUnlocked(4)}
            requirements={stepRequirements[4]}
            lockedRequirements={lockedGateRequirements(4)}
            integrated
          >
          {({ actions: stepActions, guide: stepGuide }) => (
          <ProductPricingSection
            name={formulaName}
            onName={setFormulaName}
            weight={productWeight}
            onWeight={handleProductWeightChange}
            weightUnit={pricingWeightUnit}
            onWeightUnit={setProductWeightUnit}
            unitGrams={(toBaseFactor(pricingWeightUnit) || 1) * 1000}
            unitOptions={unitsState.symbols.map((s) => ({ value: s, label: s }))}
            pieces={autoPieces && !pcsAvailable ? '' : productPcs}
            pcsIssue={pcsIssue}
            materialsIssue={materialsIssue}
            onPieces={handlePcsChange}
            batchSize={batchSize ? String(batchSize) : ''}
            onBatchSize={handleBatchSizeInput}
            batchUnit={batchUnit}
            onBatchUnit={setBatchUnit}
            image={formulaImage}
            formulaMeta={{
              name: formulaName,
              description: formulaDescription,
              code: formulaCode,
              category: formulaCategory,
              status: formulaStatus,
              quality: formulaQuality,
              image: formulaImage,
            }}
            onMetrics={onMetrics}
            autoPieces={autoPieces}
            onToggleAuto={() => { setSyncedAutoCount(null); setAutoPieces((v) => !v); }}
            sellPrice={sellPrice}
            onSellPrice={setSellPrice}
            targetProfit={targetProfitAmount}
            onTargetProfit={setTargetProfitAmount}
            materials={pricingMaterials}
            operatingDetails={operatingRows}
            exportToken={exportToken}
            qualitySlot={
              <BlockRenderer
                id="quality-family"
                variant="cards"
                tone="accent"
                value={formulaQuality}
                onChange={setFormulaQuality}
                qualities={qualities}
                onCreateQuality={createQuality}
                onUpdateQuality={updateQuality}
                onDeleteQuality={removeQuality}
                accent={{ main: FORMULA_LAB_COLORS.amber400, dark: FORMULA_LAB_COLORS.amber600, border: FORMULA_LAB_COLORS.amberBorder }}
              />
            }
            view="pricing"
            hideIdentityFields
            headerActions={stepActions}
            guide={stepGuide}
            className="lab-step-flush"
          />
          )}
          </LabStepShell>

          <LabStepShell
            id="lab-step-5"
            meta={LAB_STEPS[4]}
            current={activeStep === 5}
            done={stepDone[5]}
            unlocked={isStepUnlocked(5)}
            requirements={stepRequirements[5]}
            lockedRequirements={lockedGateRequirements(5)}
            integrated
          >
          {({ actions: stepActions, guide: stepGuide }) => (
          <ProductPricingSection
            name={formulaName}
            onName={setFormulaName}
            weight={productWeight}
            onWeight={handleProductWeightChange}
            weightUnit={pricingWeightUnit}
            onWeightUnit={setProductWeightUnit}
            unitGrams={(toBaseFactor(pricingWeightUnit) || 1) * 1000}
            unitOptions={unitsState.symbols.map((s) => ({ value: s, label: s }))}
            pieces={autoPieces && !pcsAvailable ? '' : productPcs}
            pcsIssue={pcsIssue}
            materialsIssue={materialsIssue}
            onPieces={handlePcsChange}
            batchSize={batchSize ? String(batchSize) : ''}
            onBatchSize={handleBatchSizeInput}
            batchUnit={batchUnit}
            onBatchUnit={setBatchUnit}
            image={formulaImage}
            formulaMeta={{
              name: formulaName,
              description: formulaDescription,
              code: formulaCode,
              category: formulaCategory,
              status: formulaStatus,
              quality: formulaQuality,
              image: formulaImage,
            }}
            onMetrics={onMetrics}
            autoPieces={autoPieces}
            onToggleAuto={() => { setSyncedAutoCount(null); setAutoPieces((v) => !v); }}
            sellPrice={sellPrice}
            onSellPrice={setSellPrice}
            targetProfit={targetProfitAmount}
            onTargetProfit={setTargetProfitAmount}
            materials={pricingMaterials}
            operatingDetails={operatingRows}
            exportToken={exportToken}
            view="outputs"
            headerActions={stepActions}
            guide={stepGuide}
            className="lab-step-flush"
          />
          )}
          </LabStepShell>
        </div>

{/* القسم الجانبي - حساب التكاليف */}
        <div className="space-y-6">
      </div>

      <DeleteConfirm
        isOpen={showClearConfirm}
        title="حذف محتويات التركيبة"
        headline={isImported ? `إزالة «${formulaName || 'التركيبة المستوردة'}» من الصفحة` : 'مسح كل محتويات التركيبة من الصفحة'}
        effect={
          <>
            هيتم مسح الاسم والوصف والصورة وحجم الطلبية والمكونات والتكاليف وبيانات التسعير من الصفحة الحالية.
            <br />
            التركيبة المحفوظة في قسم التركيبات مش هتتأثر.
          </>
        }
        warning="الصفحة هتفضل فاضية وجاهزة لتركيبة جديدة — تقدر تستورد التركيبة تاني من قسم التركيبات في أي وقت."
        confirmLabel={isImported ? 'إزالة من الصفحة' : 'مسح المحتويات'}
        onConfirm={clearFormulaContents}
        onCancel={() => setShowClearConfirm(false)}
      />

      {/* مودال استيراد تركيبة جاهزة */}
      <Modal
        isOpen={showFormulaPicker}
        onClose={() => setShowFormulaPicker(false)}
        title="استيراد تركيبة جاهزة"
        subtitle="اختر تركيبة من التركيبات الجاهزة لتعبئة بياناتها تلقائياً"
        icon={Download}
        accent={{ main: FORMULA_LAB_COLORS.amber600, light: FORMULA_LAB_COLORS.amber400, soft: FORMULA_LAB_COLORS.amber50 }}
        headerVariant="card"
        size="xl"
        className="form-tinted form-picker-wide formula-lab-info-card"
      >
        <div className="space-y-4">
          <BlockRenderer
            id="filter-bar"
            variant="search"
            tone="accent"
            search={searchFormula}
            onSearch={setSearchFormula}
            searchPlaceholder="ابحث عن تركيبة جاهزة بالاسم أو التصنيف..."
          />

          <div className="si-formula-lab-43 lab-formula-list space-y-2" >
            {filteredFormulas.length === 0 ? (
              <div className="py-10 text-center text-sm font-bold text-[color:var(--c-slate-600)]">
                لا توجد تركيبات مطابقة للبحث
              </div>
            ) : (
              filteredFormulas.map((f) => {
                return (
                  <div
                    key={f.id}
                    className="si-formula-lab-44 lab-pick w-full bravo-fl-pick"
                  >
                    <span className="si-formula-lab-45 grid place-items-center w-12 h-12 dsr-control shrink-0" >
                      {f.image ? (
                        <Img src={f.image} alt={f.name} className="si-formula-lab-46" />
                      ) : (
                        f.emoji || '🧪'
                      )}
                    </span>
                    <span className="si-formula-lab-47">
                      <h4 className="si-formula-lab-48">{f.name}</h4>
                      <span className="si-formula-lab-49">
                        <span className="si-formula-lab-50">{f.category || 'غير مصنّف'}</span>
                        <QualityBadge id={f.quality} />
                      </span>
                    </span>
                    <Button
                      bare
                      onClick={(e) => { e.stopPropagation(); applyFormula(f); }}
                      className="lab-pick-add flv-summary-pill"
                    >
                      <Download size={16} /> استيراد
                    </Button>
<span className="si-formula-lab-51 text-[var(--p-px-13)] font-extrabold" >
                          <span className="si-formula-lab-52">محتويات التركيبة الجاهزة:</span>
                          <div className="si-formula-lab-53">
                          <div
                            className="si-formula-lab-54 bravo-fl-pick-stat"
                          >
                            <div className="si-formula-lab-55 w-8 h-8 dsr-control flex items-center justify-center flex-shrink-0" >
                              <Boxes size={15} />
                            </div>
                            <div className="si-formula-lab-56">
                              <p className="si-formula-lab-57">القسم</p>
                              <p className="si-formula-lab-58">{f.category || '—'}</p>
                            </div>
                          </div>
                          <div
                            className="si-formula-lab-54 bravo-fl-pick-stat"
                          >
                            <div className="si-formula-lab-55 w-8 h-8 dsr-control flex items-center justify-center flex-shrink-0" >
                              <Barcode size={15} />
                            </div>
                            <div className="si-formula-lab-56">
                              <p className="si-formula-lab-57">الكود</p>
                              <p className="si-formula-lab-58">{f.code || '—'}</p>
                            </div>
                          </div>
<span className="si-formula-lab-59 dsr-control px-3 py-1.5 text-center bravo-fl-pick-stat" 
                        >
                          <div className="si-formula-lab-55 w-8 h-8 dsr-control flex items-center justify-center flex-shrink-0" >
                            <Package size={16} />
                          </div>
                          <div className="si-formula-lab-56">
                            <p className="si-formula-lab-57">المكونات</p>
                            <p className="si-formula-lab-58">{(f.ingredients || []).filter((x) => x.materialName).length || 0}</p>
                          </div>
                        </span>
                          </div>
                          <div className="si-formula-lab-53">

                          <span className="si-formula-lab-59 dsr-control px-3 py-1.5 text-center bravo-fl-pick-stat" 
                        >
                          <div className="si-formula-lab-55 w-8 h-8 dsr-control flex items-center justify-center flex-shrink-0" >
                            <FlaskConical size={16} />
                          </div>
                          <div className="si-formula-lab-56">
                            <p className="si-formula-lab-57">حجم الطلبية</p>
                            <p className="si-formula-lab-58">{formatNumber(parseFloat(f.baseBatchSize) || 0)} {f.batchUnit || ''}</p>
                          </div>
                        </span>
                      <span className="si-formula-lab-59 dsr-control px-3 py-2 text-center text-[color:var(--sys-surface)] whitespace-nowrap bravo-fl-pick-stat" 
                        >
                          <div className="si-formula-lab-55 w-8 h-8 dsr-control flex items-center justify-center flex-shrink-0" >
                            <Wallet size={16} />
                          </div>
                          <div className="si-formula-lab-56">
                            <p className="si-formula-lab-57">التكلفة التقديرية</p>
                            <p className="si-formula-lab-58">≈ {(() => {
                              const cost = liveCostOf(f, rawMaterials);
                              return cost === null
                                ? <span title="تكلفة غير متاحة — سطر خامة بوحدة غير معروفة">—</span>
                                : <MoneyAmount plain value={cost} />;
                            })()}</p>
                          </div>
                        </span>
                          <div
                            className="si-formula-lab-54 bravo-fl-pick-stat"
                          >
                            <div className="si-formula-lab-55 w-8 h-8 dsr-control flex items-center justify-center flex-shrink-0" >
                              <Clock size={15} />
                            </div>
                            <div className="si-formula-lab-56">
                              <p className="si-formula-lab-57">الحالة</p>
                              <StatusBadge status={f.status} />
                            </div>
                          </div>
                        </div>
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </Modal>

      {/* مودال اختيار المواد الخام — قالب مشترك بنفس الشكل */}
      {showMaterialSelector && (
        <MaterialPickerModal
          materials={rawMaterials}
          addedIds={ingredients.map((i) => i.materialId)}
          unitOptions={unitsState.symbols.map((s) => ({ value: s, label: s }))}
          accent={{ main: FORMULA_LAB_COLORS.violet600, light: FORMULA_LAB_COLORS.violet400, dark: FORMULA_LAB_COLORS.violet700, border: FORMULA_LAB_COLORS.violet200, soft: FORMULA_LAB_COLORS.violet50, text: FORMULA_LAB_COLORS.violet900 }}
          onConfirm={confirmMultiAdd}
          onClose={() => setShowMaterialSelector(false)}
        />
      )}
      </div>
    </div>
  );
}