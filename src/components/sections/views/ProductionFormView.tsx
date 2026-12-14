'use client';
import {fetchProductionPreview} from '@/lib/production-preview-client';

import ProductionFormulaPicker from '@/components/production/ProductionFormulaPicker';
import ProductionCostControls,{ProductionQuantityUnit} from '@/components/production/ProductionCostControls';
import {emptyOperatingCosts,OPERATING_COST_FIELDS} from '@/lib/production-costs';
import ProductionShortageModal from '@/components/production/ProductionShortageModal';
import { Button, ButtonLink } from '@/design/primitives/Button';
import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, ArrowRight, Beaker, Calendar, CalendarCheck, CheckCircle2, Coins, Factory, Hash, Layers, LayoutGrid, Package, Save, StickyNote, X } from 'lucide-react';
import PageHeader from '@/components/shell/PageHeader';
import { FormFooter, StatCard } from '@/design/primitives/Card';
import FormTabs from '@/design/primitives/FormTabs';
import type { FormTab } from '@/design/primitives/FormTabs';
import { Field as Field } from '@/design/primitives/field/Field';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import Select from '@/design/primitives/field/Select';
import DateTimePicker from '@/design/primitives/field/DateTimePicker';
import NumberField from '@/design/primitives/field/NumberField';
import { Textarea } from '@/design/primitives/Field';
import { THead, TBody, TR, TH, TD } from '@/design/primitives/Table';
import { RMMoney } from '@/design/primitives/Text';
import { RMStatusPill } from '@/design/primitives/Badge';
import {
  PackStateControl,
  ProdAlert,
  ProdBlock,
  ProdCoverage,
  ProdEmpty,
  ProdItem,
  ProdPricing,
  ProdTable,
  ProdWarehouseChips,
  packagingTotals,
} from '@/components/production/production-ui';
import type { ProdLine } from '@/components/production/production-ui';
import { useToast } from '@/design/primitives/feedback/Toast';
import { formatNumber } from '@/lib/utils';
import { getLocalizedName } from '@/lib/localization';
import { parseLocalizedNumber, getProgramCurrencySymbol } from '@/lib/number-format';
import { toApiNumber } from '@/lib/display-format';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { PFV_COLORS } from '@/design/palette/screens/production';
import { WarehouseSelect, useWarehouseOptions } from './warehouse-select';
import { CardShell } from '@/design/primitives/Card';
import { FormPage, FormProgress } from '@/design/system/FormPage';

const compactPlanNumber = (value: number) => {
  const rounded = Math.round(value * 1000) / 1000;
  return formatNumber(rounded, Math.min(3, (String(rounded).split('.')[1] || '').length));
};
function PlanQuantity({value,unit,tone}:{value:number;unit?:string|null;tone?:'shortage'|'surplus'}) {
  return <span className={`production-plan-quantity${tone?` is-${tone}`:''}`}><strong dir="ltr">{compactPlanNumber(value)}</strong>{unit&&<small>{unit}</small>}</span>;
}

const SC = MODULE_COLORS.production.main;
const SC_LIGHT = MODULE_COLORS.production.light;

interface ProductOption {
  id: string;
  name: { ar: string; en?: string };
  code?: string | null;
  currentQuantity?: string | null;
  formulaId?: string | null;
  formulaVersionId?: string | null;
  /** حجم/وزن العبوة المسجّل للمنتج + وحدته (لوزن القطعة) */
  packageSize?: string | null;
  packageUnitId?: string | null;
  /** أسعار البيع المسجّلة — الأساس لمحاكاة الربح */
  retailPrice?: string | null;
  wholesalePrice?: string | null;
}

interface FormulaVersionOption {
  id: string;
  version: number;
  baseBatchSize?: string | null;
  changeReason?: string | null;
  createdAt?: string | null;
}

interface PreviewWarehouseStock {
  warehouseId: string;
  warehouseName: string;
  quantity: string;
}

interface PreviewRequirement {
  percentage?: string;
  kind: 'raw_material' | 'packaging';
  id: string;
  name: string;
  code?: string | null;
  image?: string | null;
  requiredQty: string;
  available: string;
  /** الفائض = المتاح − المطلوب */
  surplusQty: string;
  unitPrice: string;
  cost: string;
  sufficient: boolean;
  optional: boolean;
  unit?: string;
  /** حجم العبوة ومادتها وأبعادها (للتعبئة) */
  capacity?: string;
  capacityUnit?: string;
  material?: string | null;
  dimensions?: string | null;
  /** رصيد الصنف في كل مستودع */
  warehouseStocks?: PreviewWarehouseStock[];
}

interface PlanPreview {
  productId: string;
  remainder?:{quantity:string;unit:string};
  productName: string;
  productImage?: string | null;
  formulaName: string;
  status: 'ready' | 'shortage';
  plannedQuantity: string;
  batchQuantity: string;
  scale: string;
  unit: string;
  rawMaterialsCost: string;
  packagingCost: string;
  totalCost: string;
  requirements: PreviewRequirement[];
  shortages: PreviewRequirement[];
  /** الفائض: أصناف متوفرة أكثر من المطلوب */
  surpluses?: PreviewRequirement[];
  /** العبوات المستبعدة — تظهر بخيار الإرجاع */
  excludedPackaging?: PreviewRequirement[];
  /** العبوات المحجوزة لهذه الدفعة فقط */
  reservedPackaging?: PreviewRequirement[];
  excludedPackagingIds: string[];
}

const toDateInput = (value?: string | null) => {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};

export default function ProductionFormView({
  sectionId,
  id,
}: {
  sectionId?: SectionId;
  id?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const isEdit = !!id;
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const [section, setSection] = useState<SectionId>(sectionId || 'perfumes');
  const activeSection = sectionId || section;
  const warehouseOptions = useWarehouseOptions(activeSection);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPackagingId,setSelectedPackagingId]=useState('');
  const [packagingWarehouseId,setPackagingWarehouseId]=useState('');
  const [packagingOptions,setPackagingOptions]=useState<{loading:boolean;error:string;items:{id:string;name:{ar:string;en?:string};code:string}[]}>({loading:true,error:'',items:[]});
  const [orderValidationShown,setOrderValidationShown]=useState(false);
  const [shortageOpen, setShortageOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [productId, setProductId] = useState('');
  const [sourceFormulaId,setSourceFormulaId]=useState('');
  const [sourceFormulaName,setSourceFormulaName]=useState('');
  const [formulaPickerOpen,setFormulaPickerOpen]=useState(false);
  const [quantityUnitId,setQuantityUnitId]=useState('');
  const [pieceSize,setPieceSize]=useState('');
  const [pieceUnitId,setPieceUnitId]=useState('');
  const [operatingCosts,setOperatingCosts]=useState(emptyOperatingCosts);
  const [plannedQuantity, setPlannedQuantity] = useState('');
  const [formulaVersions, setFormulaVersions] = useState<FormulaVersionOption[]>([]);
  const [formulaVersionId, setFormulaVersionId] = useState('');
  const [plannedStartDate, setPlannedStartDate] = useState('');
  const [plannedEndDate, setPlannedEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [consumptionWarehouseId, setConsumptionWarehouseId] = useState('');
  const [outputWarehouseId, setOutputWarehouseId] = useState('');
  const [previewResult, setPreview] = useState<PlanPreview | null>(null);
  const [previewKey,setPreviewKey]=useState('');
  const [previewRetry,setPreviewRetry]=useState(0);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  /** عبوات حذفها المستخدم من هذه الدفعة (لا تُستهلك ولا تُحجز) */
  const [excludedPackagingIds, setExcludedPackagingIds] = useState<string[]>([]);
  /** عبوات محجوزة لهذه الدفعة فقط (تُحجز ولا تُستهلك) */
  const [reservedPackagingIds, setReservedPackagingIds] = useState<string[]>([]);
  const currentPreviewKey=JSON.stringify([productId,plannedQuantity,quantityUnitId,pieceSize,pieceUnitId,formulaVersionId,activeSection,selectedPackagingId,packagingWarehouseId,excludedPackagingIds,reservedPackagingIds]);
  const preview=previewKey===currentPreviewKey ? previewResult : null;
  /** رموز الوحدات (id → رمز) لحساب وزن القطعة */
  const [unitSymbols, setUnitSymbols] = useState<Record<string, string>>({});
  /** سعر بيع القطعة للمحاكاة — مربوط بالمنتج، ويرجع لسعر المنتج المسجّل تلقائيًا */
  const [sellPriceOverride, setSellPriceOverride] = useState<{
    productId: string;
    value: string;
  } | null>(null);
  /** تبويب الفورم: بيانات الأمر · الخطة والتوفر · التسعير والربح */
  const [activeTab, setActiveTab] = useState<'order' | 'plan' | 'pricing'>('order');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const requests: Promise<Response>[] = [
          fetch(`/api/products?section=${activeSection}&limit=500`, { cache: 'no-store' }),
          fetch('/api/units', { cache: 'no-store' }),
        ];
        if (id) {
          requests.push(fetch(`/api/production-batches/${id}`, { cache: 'no-store' }));
        }
        const [productsRes, unitsRes, batchRes] = await Promise.all(requests);
        const productsJson = await productsRes.json();
        const unitsJson = await unitsRes.json();
        if (cancelled) return;
        const loadedProducts:ProductOption[]=productsJson?.success ? productsJson.data || [] : [];
        setProducts(loadedProducts);
        if(!id) {
          const source=new URLSearchParams(window.location.search).get('formulaId') || '';
          setSourceFormulaId(source);
          const matches=loadedProducts.filter(p=>p.formulaId===source);
          if(source && matches.length===1)setProductId(matches[0].id);
        }
        if (unitsJson?.success && Array.isArray(unitsJson.data)) {
          const map: Record<string, string> = {};
          for (const u of unitsJson.data as Array<{ id?: string; symbol?: string }>) {
            if (u?.id && u?.symbol) map[String(u.id)] = String(u.symbol);
          }
          setUnitSymbols(map);
        }

        if (id && batchRes) {
          const batchJson = await batchRes.json();
          if (cancelled) return;
          if (batchJson?.success && batchJson.data) {
            const b = batchJson.data;
            setOperatingCosts(Object.fromEntries(OPERATING_COST_FIELDS.map(([key])=>[key,String(b[key] ?? '0')])) as ReturnType<typeof emptyOperatingCosts>);
            setQuantityUnitId(String(b.formulaSnapshot?.requestedProduction?.unitId || ''));
            setPieceSize(String(b.formulaSnapshot?.pieceSpec?.size ?? ''));
            setPieceUnitId(String(b.formulaSnapshot?.pieceSpec?.unitId ?? ''));
            setProductId(String(b.productId || ''));
            setFormulaVersionId(String(b.formulaVersionId || ''));
            setPlannedQuantity(() => {
              const qty = Number(b.formulaSnapshot?.requestedProduction?.quantity ?? b.plannedQuantity ?? 0);
              return Number.isFinite(qty) && qty > 0 ? String(qty) : '1';
            });
            setPlannedStartDate(toDateInput(b.plannedStartDate));
            setPlannedEndDate(toDateInput(b.plannedEndDate));
            setNotes(String(b.notes || ''));
            setConsumptionWarehouseId(String(b.consumptionWarehouseId || ''));
            setOutputWarehouseId(String(b.outputWarehouseId || ''));
            /* العبوات المحذوفة محفوظة في لقطة الخطة */
            const snap = b.formulaSnapshot as { selectedPackagingId?:string; packagingWarehouseId?:string; excludedPackagingIds?: unknown } | null;
            setSelectedPackagingId(snap?.selectedPackagingId||'');
            setPackagingWarehouseId(snap?.packagingWarehouseId||'');
            setExcludedPackagingIds(
              Array.isArray(snap?.excludedPackagingIds)
                ? (snap.excludedPackagingIds as unknown[]).map((v) => String(v)).filter(Boolean)
                : []
            );
          } else {
            toast.error('تعذر التحميل', batchJson?.error || 'دفعة التصنيع غير موجودة');
          }
        }
      } catch {
        if (!cancelled) toast.error('خطأ في الاتصال', 'تعذر تحميل بيانات التصنيع');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection, id]);

  // تحميل نسخ تركيبة المنتج المختار (اختيار نسخة محددة بدل الأحدث تلقائياً).
  useEffect(() => {
    let cancelled = false;
    const selected = products.find((p) => p.id === productId);
    const formulaId = selected?.formulaId || null;

    const load = async () => {
      if (!formulaId) {
        if (!cancelled) {
          setFormulaVersions([]);
          setFormulaVersionId('');
        }
        return;
      }
      try {
        const res = await fetch(`/api/formulas/${formulaId}`, { cache: 'no-store' });
        const json = await res.json();
        if (cancelled) return;
        if(json?.success)setSourceFormulaName(getLocalizedName(json.data?.name));
        const versions: FormulaVersionOption[] = json?.success ? json.data?.versions || [] : [];
        setFormulaVersions(versions);
        setFormulaVersionId((prev) => {
          if (prev && versions.some((v) => v.id === prev)) return prev;
          const preferred = selected?.formulaVersionId;
          if (preferred && versions.some((v) => v.id === preferred)) return preferred;
          return versions[0]?.id || '';
        });
      } catch {
        if (!cancelled) {
          setFormulaVersions([]);
          setFormulaVersionId('');
        }
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [productId, products]);

  useEffect(()=>{
    const controller=new AbortController();
    const load=async()=>{
      try{
        const items:{id:string;name:{ar:string;en?:string};code:string}[]=[];
        for(let page=1; ;page++){
          const response=await fetch(`/api/packaging?limit=500&page=${page}`,{signal:controller.signal,cache:'no-store'});
          const json=await response.json();
          if(!response.ok||!json.success)throw new Error('تعذر تحميل قائمة العبوات');
          items.push(...json.data);
          if(page>=(json.pagination?.totalPages||1))break;
        }
        if(!controller.signal.aborted)setPackagingOptions({loading:false,error:'',items});
      }catch(error){if(!controller.signal.aborted)setPackagingOptions({loading:false,error:error instanceof Error?error.message:'تعذر تحميل العبوات',items:[]});}
    };
    void load();
    return ()=>controller.abort();
  },[]);

  // معاينة فورية لخطة الإنتاج (BOM + التوفر + التكلفة) عند اختيار المنتج/تغيير الكمية.
  // نؤجل الطلب قليلاً (debounce) ونحدّث الحالة داخل ردود النداء فقط لتفادي setState المتزامن.
  useEffect(() => {
    let cancelled = false;
    const controller=new AbortController();
    const handle = window.setTimeout(() => {
      const qty = parseLocalizedNumber(plannedQuantity) || 0;
      if (!productId || qty <= 0 || (!isEdit && (!quantityUnitId || !pieceUnitId || !(Number(pieceSize)>0)))) {
        setPreview(null);
        setPreviewError(null);
        setPreviewLoading(false);
        return;
      }
      setPreviewLoading(true);
      fetchProductionPreview({productId,plannedQuantity,quantityUnitId,pieceSize:pieceSize||undefined,pieceUnitId:pieceUnitId||undefined,formulaVersionId,section:activeSection,selectedPackagingId:selectedPackagingId||undefined,packagingWarehouseId:packagingWarehouseId||null,excludedPackagingIds,reservedPackagingIds},controller.signal)
        .then((json) => {
          if (cancelled) return;
          if (json?.success) {
            const data = json.data as PlanPreview;
            setPreview(data);
            setPreviewKey(currentPreviewKey);
            setPreviewError(null);
          } else {
            setPreview(null);
            setPreviewError(json?.error || 'تعذر حساب خطة الإنتاج');
          }
          setPreviewLoading(false);
        })
        .catch((error) => {
          if (cancelled) return;
          setPreview(null);
          setPreviewError(error instanceof Error?error.message:'تعذر حساب الخطة. أعد المحاولة.');
          setPreviewLoading(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(handle);
    };
  }, [productId, plannedQuantity, quantityUnitId, pieceSize,pieceUnitId,formulaVersionId, activeSection, selectedPackagingId, packagingWarehouseId, excludedPackagingIds, reservedPackagingIds,isEdit,currentPreviewKey,previewRetry]);

  /** حالة العبوة في الدفعة: مستخدمة · محجوزة · مستبعدة */
  type PackState = 'used' | 'reserved' | 'excluded';
  const packState = (id: string): PackState =>
    excludedPackagingIds.includes(id)
      ? 'excluded'
      : reservedPackagingIds.includes(id)
        ? 'reserved'
        : 'used';

  /** ضبط حالة عبوة — الاستبعاد والحجز متعارضان، فلا يُحجز ما هو مستبعد */
  const setPackagingState = (id: string, next: PackState) => {
    setExcludedPackagingIds((prev) =>
      next === 'excluded' ? [...new Set([...prev, id])] : prev.filter((v) => v !== id)
    );
    setReservedPackagingIds((prev) =>
      next === 'reserved' ? [...new Set([...prev, id])] : prev.filter((v) => v !== id)
    );
  };

  /* كل عبوات المنتج (بما فيها المحجوزة والمستبعدة) — مشتقّة من الخطة */
  const allPackaging = useMemo<PreviewRequirement[]>(() => {
    const map = new Map<string, PreviewRequirement>();
    for (const line of preview?.requirements ?? []) {
      if (line.kind === 'packaging') map.set(line.id, line);
    }
    for (const line of preview?.excludedPackaging ?? []) map.set(line.id, line);
    for (const line of preview?.reservedPackaging ?? []) map.set(line.id, line);
    return [...map.values()];
  }, [preview]);

  const rawLines: ProdLine[] = (preview?.requirements ?? []).filter(
    (line) => line.kind === 'raw_material'
  );
  const activePackaging = allPackaging.filter((line) => packState(line.id) !== 'excluded');
  const { pieces } = packagingTotals(activePackaging);
  const rawShortageCount = rawLines.filter((line) => line.sufficient === false).length;
  const packShortageCount = activePackaging.filter((line) => line.sufficient === false).length;
  /** حجم الطلبية (الكمية المخططة) — الحجم اللي بيتسعّر منه الربح */
  const orderSize = Number(preview?.plannedQuantity ?? 0) || 0;
  const materialCost = Number(preview?.rawMaterialsCost ?? 0) || 0;
  const packagingCost = Number(preview?.packagingCost ?? 0) || 0;
  const totalCost =
    (Number(preview?.totalCost ?? 0) || materialCost + packagingCost) + OPERATING_COST_FIELDS.reduce((sum,[key])=>sum+(Number(operatingCosts[key])||0),0);
  const currency = getProgramCurrencySymbol();
  /** كميات النواقص: بدون كسور لو صحيحة */

  /** المنتج المختار — منه وزن القطعة (حجم العبوة) وسعر البيع المسجّل */
  const selectedProduct = useMemo(
    () => products.find((p) => p.id === productId) || null,
    [products, productId]
  );
  const pieceWeight = Number(pieceSize) || 0;
  const pieceWeightUnit = pieceUnitId
    ? unitSymbols[pieceUnitId] || ''
    : '';

  // سعر البيع يبدأ من سعر المنتج المسجّل (تجزئة) ويظل قابلًا للتعديل للمحاكاة.
  // مربوط بالمنتج: عند تغيير المنتج يرجع تلقائيًا لسعره المسجّل.
  const retailPrice = Number(selectedProduct?.retailPrice);
  const defaultSellPrice =
    Number.isFinite(retailPrice) && retailPrice > 0 ? String(retailPrice) : '';
  const sellPrice =
    sellPriceOverride && sellPriceOverride.productId === productId
      ? sellPriceOverride.value
      : defaultSellPrice;
  const setSellPrice = (value: string) => setSellPriceOverride({ productId, value });

  /* التبويبات — نفس نظام الموردين والمواد الخام */
  const qtyOk = (parseLocalizedNumber(plannedQuantity) || 0) > 0 && (isEdit || (!!quantityUnitId && !!pieceUnitId && Number(pieceSize)>0));
  const validWarehouse=(value:string)=>!!value&&warehouseOptions.some(option=>option.value===value);
  const validDate=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(new Date(`${value}T00:00:00`).getTime());
  const orderChecks = [
    {key:'section',ok:!!activeSection,message:'اختر قسم التصنيع'},
    {key:'product',ok:products.some(product=>product.id===productId),message:'اختر المنتج المراد تصنيعه'},
    {key:'version',ok:!!formulaVersionId&&formulaVersions.some(version=>version.id===formulaVersionId),message:'اختر نسخة صالحة من تركيبة المنتج'},
    {key:'packaging',ok:!!selectedPackagingId&&packagingOptions.items.some(item=>item.id===selectedPackagingId),message:'اختر عبوة من قائمة العبوات'},
    {key:'quantity',ok:Number.isFinite(parseLocalizedNumber(plannedQuantity))&&parseLocalizedNumber(plannedQuantity)>0,message:'أدخل حجم طلبية أكبر من صفر'},
    {key:'quantityUnit',ok:!!quantityUnitId,message:'اختر وحدة كمية التصنيع'},
    {key:'pieceSize',ok:Number.isFinite(Number(pieceSize))&&Number(pieceSize)>0,message:'أدخل وزن أو حجم القطعة أكبر من صفر'},
    {key:'pieceUnit',ok:!!pieceUnitId,message:'اختر وحدة وزن أو حجم القطعة'},
    {key:'rawWarehouse',ok:validWarehouse(consumptionWarehouseId),message:'اختر مستودع استهلاك الخامات'},
    {key:'packWarehouse',ok:validWarehouse(packagingWarehouseId),message:'اختر مستودع استهلاك العبوات'},
    {key:'outputWarehouse',ok:validWarehouse(outputWarehouseId),message:'اختر مستودع استلام المنتج النهائي'},
    {key:'startDate',ok:validDate(plannedStartDate),message:'حدد تاريخ البدء المخطط'},
    {key:'endDate',ok:validDate(plannedEndDate),message:'حدد تاريخ الانتهاء المخطط'},
    {key:'dateRange',ok:!plannedStartDate||!plannedEndDate||plannedEndDate>=plannedStartDate,message:'تاريخ الانتهاء لا يمكن أن يسبق تاريخ البدء'},
  ];
  const orderRequired=orderChecks.map(check=>check.ok);
  const fieldError=(key:string)=>orderValidationShown?orderChecks.find(check=>check.key===key&&!check.ok)?.message:undefined;
  const validateOrder=()=>{
    setOrderValidationShown(true);
    const missing=orderChecks.find(check=>!check.ok);
    const message=missing?.message || (previewError?`تعذر التحقق من الخطة: ${previewError}`:previewLoading||!preview?'انتظر اكتمال حساب الكميات والتحقق من الوحدات قبل المتابعة':'');
    if(message){setActiveTab('order');toast.warning('راجع بيانات الأمر',message);return false;}
    return true;
  };
  const navigateTo=(next:'order'|'plan'|'pricing')=>{
    if(next!=='order'&&!validateOrder())return;
    setShortageOpen(false);setActiveTab(next);
  };
  const tabs: FormTab[] = [
    { id: 'order', label: 'بيانات الأمر والمواعيد', icon: Factory, required: orderRequired },
    { id: 'plan', label: 'الخامات والتغليف', icon: Layers, required: [] },
    { id: 'pricing', label: 'التسعير والربح', icon: Coins, required: [] },
  ];
  const TAB_META: Record<'order' | 'plan' | 'pricing', { sub: string }> = {
    order: { sub: 'المنتج والكمية والمواعيد' },
    plan: { sub: 'المكوّنات والتوفر والنواقص' },
    pricing: { sub: 'تكلفة الطلبية والربح المتوقع' },
  };
  const currentTab = tabs.find((t) => t.id === activeTab);
  const totalRequired = orderRequired.length;
  const doneRequired = orderRequired.filter(Boolean).length;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if(!validateOrder())return;
    if (!productId) {
      setActiveTab('order');
      toast.warning('بيانات ناقصة', 'اختر المنتج المراد تصنيعه');
      return;
    }
    if (parseLocalizedNumber(plannedQuantity) <= 0) {
      setActiveTab('order');
      toast.warning('بيانات ناقصة', 'الكمية المخططة يجب أن تكون أكبر من صفر');
      return;
    }
    if(!isEdit&&!selectedPackagingId){toast.warning('بيانات ناقصة','اختر العبوة من القائمة أسفل المنتج');setActiveTab('order');return;}
    if(!qtyOk) {toast.warning('بيانات ناقصة','حدد حجم الطلبية ووحدتها ووزن/حجم القطعة ووحدتها');setActiveTab('order');return;}
    if(previewLoading || !preview) {toast.warning('راجع الخطة','انتظر حساب الاحتياجات قبل الحفظ');return;}
    if(preview.shortages.length>0) {toast.warning('لا يمكن بدء التصنيع','راجع النواقص في تبويب الخامات والتعبئة والتغليف');return;}
    setSaving(true);
    try {
      const res = await fetch(isEdit ? `/api/production-batches/${id}` : '/api/production-batches', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section: activeSection,
          productId,
          plannedQuantity,
          quantityUnitId,
          pieceSize:pieceSize || undefined,
          pieceUnitId:pieceUnitId || undefined,
          operatingCosts,
          formulaVersionId: formulaVersionId || undefined,
          selectedPackagingId:selectedPackagingId||undefined,
          packagingWarehouseId:packagingWarehouseId||null,
          excludedPackagingIds,
          reservedPackagingIds,
          plannedStartDate: plannedStartDate || undefined,
          plannedEndDate: plannedEndDate || undefined,
          consumptionWarehouseId: consumptionWarehouseId || undefined,
          outputWarehouseId: outputWarehouseId || undefined,
          notes: notes || undefined,
        }),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success(isEdit ? 'تم الحفظ' : 'تم الإنشاء', json.message || 'تم حفظ دفعة التصنيع');
        const newId = isEdit ? id : json.data?.id;
        router.push(newId ? `${base}/production/${newId}` : `${base}/production`);
      } else {
        toast.error('فشل الحفظ', json?.error || 'حدث خطأ أثناء حفظ دفعة التصنيع');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div data-section="production" className="form-tinted prod-shell" style={moduleCssVars('production')}>
      <PageHeader
        icon={<Factory />}
        title={isEdit ? 'تعديل أمر التصنيع' : 'أمر إنتاج جديد'}
        subtitle={isEdit ? 'تحديث الكميات والمواعيد المخططة' : 'إنشاء دفعة تصنيع جديدة'}
        actions={
          <ButtonLink variant="back" href={isEdit ? `${base}/production/${id}` : `${base}/production`} >
            <ArrowRight size={18} />
            رجوع
          </ButtonLink>
        }
      />

      <ProductionFormulaPicker open={formulaPickerOpen} onClose={()=>setFormulaPickerOpen(false)} sectionId={activeSection} onSelect={formula=>{setSourceFormulaId(formula.id);setSourceFormulaName(formula.name);setProductId('');setFormulaVersionId('');setPlannedQuantity('');setPieceSize('');setQuantityUnitId('');setPieceUnitId('');setExcludedPackagingIds([]);setReservedPackagingIds([]);setFormulaPickerOpen(false);const matches=products.filter(p=>p.formulaId===formula.id);if(matches.length===1)setProductId(matches[0].id);}}/>
      {loading ? (
        <CardShell className="card-body text-center py-16 font-bold text-[color:var(--c-slate-500)]">
          جاري التحميل...
        </CardShell>
      ) : (
        <FormPage
          onSubmit={submit}
          grid={false}
          above={
            <>
              <FormTabs
                tabs={tabs}
                active={activeTab}
                onChange={(id) => navigateTo(id as 'order' | 'plan' | 'pricing')}
              />


            </>
          }
          title={currentTab?.label ?? 'بيانات الأمر'}
            subtitle={
              activeTab === 'plan' && preview
                ? `التركيبة: ${preview.formulaName}`
                : TAB_META[activeTab].sub
            }
            icon={currentTab?.icon}
            progress={
              <FormProgress done={doneRequired} total={totalRequired} />
            }
            footer={
              <FormFooter align="start">
                {activeTab !== 'pricing' && <HeaderActionButton
                  label={activeTab==='order'?'التالي: الخامات والعبوات':'التالي: التسعير والربح'}
                  icon={<ArrowRight size={20}/>}
                  color={SC} colorLight={SC_LIGHT} index={0} type="button"
                  onClick={()=>navigateTo(activeTab==='order'?'plan':'pricing')}
                />}
                {activeTab === 'pricing' && <HeaderActionButton
                  label={saving ? 'جاري الحفظ...' : isEdit ? 'حفظ التعديلات' : 'إنشاء أمر التصنيع'}
                  icon={saving ? <span className="loading-spinner w-4 h-4" /> : <Save size={20} />}
                  color={SC}
                  colorLight={SC_LIGHT}
                  index={0}
                  type="submit"
                  disabled={saving}
                />}
                <HeaderActionButton
                  label="إلغاء"
                  icon={<X size={20} />}
                  color={PFV_COLORS.red600}
                  colorLight={PFV_COLORS.red100}
                  index={1}
                  href={`${base}/production`}
                />
              </FormFooter>
            }
          >
            {activeTab === 'order' && (
              <div className="form-grid-2">
                {!sectionId && (
                  <Field label={<><FieldIcon><LayoutGrid size={15} /></FieldIcon>القسم</>} required htmlFor="section">
                    <Select
                      options={[
                        { value: 'perfumes', label: 'قسم العطور' },
                        { value: 'cosmetics', label: 'قسم التجميل' },
                        { value: 'detergents', label: 'قسم المنظفات' },
                      ]}
                      value={section}
                      onChange={(v) => setSection(v as SectionId)}
                    />
                  </Field>
                )}
                {!isEdit && <div className="production-formula-start"><strong>{sourceFormulaName || (sourceFormulaId?'تم اختيار تركيبة جاهزة':'ابدأ باختيار تركيبة جاهزة')}</strong><Button type="button" variant="primary" onClick={()=>setFormulaPickerOpen(true)}><Beaker size={18}/>اختيار من التركيبات أو التكلفة والتسعير</Button></div>}
                <div className="production-product-version-fields">
                <Field label={<><FieldIcon><Package size={15} /></FieldIcon>المنتج</>} error={fieldError('product')} required htmlFor="productId">
                  <Select
                    placeholder="اختر المنتج"
                    options={products.map((product) => ({
                      value: product.id,
                      label: `${getLocalizedName(product.name)}${product.code ? ` — ${product.code}` : ''}`,
                    }))}
                    value={productId}
                    onChange={(nextId)=>{
                      const next=products.find(product=>product.id===nextId);
                      setProductId(nextId);
                      setSourceFormulaId(next?.formulaId||'');
                      setSourceFormulaName('');
                      setFormulaVersionId('');
                      setFormulaVersions([]);
                      setPreview(null);
                      setExcludedPackagingIds([]);
                      setReservedPackagingIds([]);
                    }}
                    searchable
                    searchPlaceholder="ابحث باسم المنتج..."
                  />
                </Field>
                {(productId || orderValidationShown) && (
                  <Field label={<><FieldIcon><Layers size={15}/></FieldIcon>نسخة التركيبة</>} htmlFor="formulaVersionId" required error={fieldError('version')}>
                    <Select
                      disabled={!productId||formulaVersions.length===0}
                      placeholder="اختر نسخة التركيبة"
                      options={formulaVersions.map(version=>({value:version.id,label:`نسخة ${formatNumber(version.version,0)}${version.changeReason?` — ${version.changeReason}`:''}`}))}
                      value={formulaVersionId}
                      onChange={setFormulaVersionId}
                    />
                  </Field>
                )}
                </div>
                <div className="production-packaging-fields">
                <Field label={<><FieldIcon><Package size={15}/></FieldIcon>العبوة</>} required error={fieldError('packaging')} htmlFor="selectedPackagingId">
                  <Select value={selectedPackagingId} onChange={id=>{setSelectedPackagingId(id);setExcludedPackagingIds([]);setReservedPackagingIds([]);}} options={packagingOptions.items.map(item=>({value:item.id,label:`${getLocalizedName(item.name)} — ${item.code}`}))} placeholder={packagingOptions.loading?'جارٍ تحميل العبوات…':'اختر عبوة واحدة'} disabled={packagingOptions.loading} searchable searchPlaceholder="ابحث باسم العبوة أو الكود…"/>
                  {packagingOptions.error&&<p role="alert">{packagingOptions.error}</p>}
                </Field>
                  <WarehouseSelect error={fieldError('packWarehouse')} label="مستودع استهلاك العبوات" value={packagingWarehouseId} onChange={setPackagingWarehouseId} options={warehouseOptions} placeholder="اختر مستودع استهلاك العبوات" hint="مطلوب — تُخصم منه العبوات عند إكمال التصنيع."/>
                </div>
                {sourceFormulaId && !products.some(p=>p.formulaId===sourceFormulaId) && <div className="factory-notice is-warning"><p>التركيبة ليس لها صنف منتج نهائي مسجل بعد. سجّل بطاقة المنتج ووزن القطعة والتغليف بدون رصيد افتتاحي، ثم ارجع لتحديد حجم الطلبية. المخزون يُضاف بعد التصنيع الفعلي فقط.</p><ButtonLink variant="primary" href={`${base}/products/new?formulaId=${encodeURIComponent(sourceFormulaId)}`}>تجهيز بطاقة المنتج النهائي</ButtonLink></div>}
                <div className="production-order-measures">
                <Field label={<><FieldIcon><Hash size={15} /></FieldIcon>حجم الطلبية المطلوب</>} error={fieldError('quantity')} required htmlFor="plannedQuantity">
                  <NumberField
                    id="plannedQuantity"
                    value={plannedQuantity}
                    onChange={setPlannedQuantity}
                  />
                </Field>
                <ProductionQuantityUnit error={fieldError('quantityUnit')} value={quantityUnitId} onChange={setQuantityUnitId} requiredSelection={!isEdit}/>

                <Field label="وزن / حجم القطعة الواحدة" error={fieldError('pieceSize')} required htmlFor="piece-size"><NumberField id="piece-size" value={pieceSize} onChange={setPieceSize}/></Field>
                <ProductionQuantityUnit error={fieldError('pieceUnit')} value={pieceUnitId} onChange={setPieceUnitId} requiredSelection label="وحدة وزن / حجم القطعة"/>
                </div>
                <div className="production-piece-output" aria-live="polite" aria-busy={previewLoading}>
                  {orderValidationShown&&previewError&&<p className="input-error" role="alert">{previewError}</p>}
                  <StatCard label="عدد القطع الناتج" value={previewLoading?'جارٍ الحساب…':preview?formatNumber(Math.floor(Number(preview.plannedQuantity)),0):'—'} icon={<Package size={24}/>} subtitle={preview?'قطعة — العدد المتوقع إنتاجه من هذه الطلبية':'يُحسب بعد تحديد حجم الطلبية ووزن / حجم القطعة'} />
                </div>
                <div className="production-order-warehouses">
                <WarehouseSelect
                  label="مستودع استهلاك الخامات"
                  error={fieldError('rawWarehouse')}
                  placeholder="اختر مستودع استهلاك الخامات"
                  value={consumptionWarehouseId}
                  onChange={setConsumptionWarehouseId}
                  options={warehouseOptions}
                  hint="مطلوب — تُخصم منه خامات التصنيع عند الإكمال."
                />
                <WarehouseSelect
                  label="مستودع المنتج النهائي"
                  error={fieldError('outputWarehouse')}
                  placeholder="اختر مستودع استلام المنتج النهائي"
                  value={outputWarehouseId}
                  onChange={setOutputWarehouseId}
                  options={warehouseOptions}
                  hint="مطلوب — يُضاف إليه المنتج بعد اكتمال التصنيع."
                />
                </div>

                <Field label={<><FieldIcon><Calendar size={15} /></FieldIcon>تاريخ البدء المخطط</>} error={fieldError('startDate')} required htmlFor="plannedStartDate">
                  <DateTimePicker
                    id="plannedStartDate"
                    required
                    value={plannedStartDate}
                    onChange={setPlannedStartDate}
                    ariaLabel="تاريخ البدء المخطط"
                  />
                </Field>
                <Field label={<><FieldIcon><CalendarCheck size={15} /></FieldIcon>تاريخ الانتهاء المخطط</>} error={fieldError('endDate')||fieldError('dateRange')} required htmlFor="plannedEndDate">
                  <DateTimePicker
                    id="plannedEndDate"
                    required
                    min={plannedStartDate||undefined}
                    value={plannedEndDate}
                    onChange={setPlannedEndDate}
                    ariaLabel="تاريخ الانتهاء المخطط"
                  />
                </Field>
                <Field label={<><FieldIcon><StickyNote size={15} /></FieldIcon>ملاحظات طلبية التصنيع</>} htmlFor="notes" className="sm:col-span-2" hint="اختياري — تعليمات إضافية تخص هذه الطلبية. لا تغيّر النسب أو الكميات المحسوبة.">
                  <Textarea
                    bare
                    autoGrow
                    id="notes"
                    placeholder="مثال: تعليمات خاصة بالخلط أو التعبئة، أو ملاحظة لفريق التصنيع…"
                    className="min-h-[var(--p-px-100)]"
                    value={notes}
                    onChange={setNotes}
                  />
                </Field>

              </div>
            )}

            {activeTab === 'plan' && (
              previewLoading ? (
                <div className="py-8 text-center font-bold text-[color:var(--c-slate-500)]">جاري حساب خطة الإنتاج...</div>
              ) : previewError ? (
                <div className="flex items-center gap-2 dsr-control border border-[color:var(--c-amber-200)] bg-[color:var(--c-amber-50)] px-4 py-3 font-bold text-[color:var(--c-amber-800)]">
                  <AlertTriangle size={18} />
                  {previewError}
                  <Button type="button" variant="outline" onClick={()=>setPreviewRetry(value=>value+1)}>إعادة حساب الخطة</Button>
                </div>
              ) : preview ? (
                <>
                  <ProductionShortageModal open={activeTab === 'plan' && shortageOpen} onClose={()=>setShortageOpen(false)} lines={preview.requirements} title="بيان نواقص طلبية التصنيع" quantity={plannedQuantity}/>
                  {rawLines.length > 0 && (
                    <ProdBlock
                      title="الخامات"
                      count={rawLines.length}
                      icon={<Beaker size={15} />}
                      note={
                        rawShortageCount > 0
                          ? `${rawShortageCount} صنف ناقص`
                          : 'كل الخامات متوفرة'
                      }
                    >
                      <ProdTable minWidth={980} label="بيان الخامات">
                        <THead>
                          <TR>
                            <TH className="rm-col-text">المادة الخام</TH>
                            <TH>النسبة ٪</TH>
                            <TH>المطلوب</TH>
                            <TH>المتاح</TH>
                            <TH>الفائض</TH>
                            <TH>الناقص</TH>
                            <TH>تغطية المطلوب</TH>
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
                                <TD>{line.percentage == null ? '—' : `${compactPlanNumber(Number(line.percentage))}٪`}</TD>
                                <TD>
                                  <PlanQuantity value={required} unit={line.unit}/>
                                </TD>
                                <TD>
                                  <PlanQuantity value={available} unit={line.unit}/>
                                  <details className="production-stock-details"><summary>توزيع المستودعات</summary><ProdWarehouseChips
                                    stocks={line.warehouseStocks}
                                    format={(value)=>compactPlanNumber(Number(value))}
                                  /></details>
                                </TD>
                                <TD>
                                  {surplusQty > 0 ? (
                                    <PlanQuantity value={surplusQty} unit={line.unit} tone="surplus"/>
                                  ) : (
                                    <span className="prod-empty-cell">—</span>
                                  )}
                                </TD>
                                <TD>
                                  {shortageQty > 0 ? (
                                    <PlanQuantity value={shortageQty} unit={line.unit} tone="shortage"/>
                                  ) : (
                                    <span className="prod-empty-cell">—</span>
                                  )}
                                </TD>
                                <TD>
                                  <ProdCoverage required={required} available={available} />
                                </TD>
                                <TD>
                                  {line.sufficient !== false ? (
                                    <RMStatusPill bg={PFV_COLORS.green600} border={PFV_COLORS.green700}>
                                      متوفر
                                    </RMStatusPill>
                                  ) : line.optional ? (
                                    <RMStatusPill bg={PFV_COLORS.amber500} border={PFV_COLORS.amber600}>
                                      اختياري
                                    </RMStatusPill>
                                  ) : (
                                    <RMStatusPill bg={PFV_COLORS.red600} border={PFV_COLORS.red700}>
                                      ناقص
                                    </RMStatusPill>
                                  )}
                                </TD>
                                <TD>
                                  <RMMoney value={line.cost ?? 0} />
                                </TD>
                              </TR>
                            );
                          })}
                        </TBody>
                      </ProdTable>
                    </ProdBlock>
                  )}

                  <div className="production-packaging-review">
                    <strong>اختيار عبوات الطلبية</strong>
                    <p>العبوة المختارة من بيانات الأمر هي المستخدمة في حساب الاحتياجات والتكلفة، بواقع عبوة لكل قطعة منتج.</p>
                    <p>المختارة: {formatNumber(activePackaging.length,0)} · المستبعدة: {formatNumber(allPackaging.length-activePackaging.length,0)}</p>
                  </div>
                  {allPackaging.length > 0 && (
                    <ProdBlock
                      title="العبوات"
                      count={allPackaging.length}
                      icon={<Package size={15} />}
                      note={
                        packShortageCount > 0
                          ? `${packShortageCount} عبوة ناقصة`
                          : 'العبوة المختارة في بيانات الأمر'
                      }
                    >
                      <ProdTable minWidth={880} label="بيان العبوات">
                        <THead>
                          <TR>
                            <TH className="rm-col-text">العبوة</TH>
                            <TH>المطلوب</TH>
                            <TH>المتاح</TH>
                            <TH>الناقص</TH>
                            <TH>تغطية المطلوب</TH>
                            <TH>الحالة في الدفعة</TH>
                          </TR>
                        </THead>
                        <TBody>
                          {allPackaging.map((line) => {
                            const required = Number(line.requiredQty) || 0;
                            const available = Number(line.available) || 0;
                            const shortageQty = Math.max(0, required - available);
                            const state = packState(line.id);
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
                              <TR
                                key={`pkg-${line.id}`}
                                
                               className="pfv-auto-2" style={{ ['--pfv-dyn-2' as string]: state === 'excluded' ? 0.72 : 1 }}>
                                <TD className="rm-col-text">
                                  <ProdItem
                                    name={line.name}
                                    code={line.code}
                                    image={line.image}
                                    meta={meta}
                                  />
                                </TD>
                                <TD>
                                  <span className="prod-num">{formatNumber(required)}</span>
                                </TD>
                                <TD>
                                  <span className="prod-num">{formatNumber(available)}</span>
                                </TD>
                                <TD>
                                  {shortageQty > 0 ? (
                                    <span className="prod-num text-[color:var(--c-red-600)]">
                                      {formatNumber(shortageQty)}
                                    </span>
                                  ) : (
                                    <span className="prod-empty-cell">—</span>
                                  )}
                                </TD>
                                <TD>
                                  <ProdCoverage required={required} available={available} />
                                </TD>
                                <TD>
                                  {selectedPackagingId ? <span>{line.sufficient===false?'ناقص':'متوفر'}</span> : <PackStateControl value={state} onChange={next=>setPackagingState(line.id,next)}/>}
                                </TD>
                              </TR>
                            );
                          })}
                        </TBody>
                      </ProdTable>
                    </ProdBlock>
                  )}


                  {allPackaging.length === 0 && <p>لا توجد عبوات مرتبطة بالمنتج. راجع إعداد التعبئة قبل التصنيع.</p>}
                  <div className="production-shortage-actions">
                    <Button type="button" variant="outline" disabled={previewLoading} onClick={()=>setShortageOpen(true)}><AlertTriangle size={16}/>بيان نواقص الخامات والعبوات المختارة ({formatNumber(preview.requirements.filter(line=>Number(line.requiredQty)>Number(line.available)).length,0)})</Button>
                  </div>
                  {preview.status === 'ready' && (
                    <ProdAlert tone="success" icon={<CheckCircle2 size={18} />}>
                      جميع المكوّنات متوفرة — سيتم إنشاء الأمر بحالة «جاهز للبدء».
                    </ProdAlert>
                  )}
                </>
              ) : (
                <ProdEmpty
                  icon={<Layers size={26} />}
                  title="اختار المنتج والكمية الأول"
                  hint="هيتحسب تلقائيًا توفر الخامات والعبوات المطلوبة."
                />
              )
            )}

            {activeTab === 'pricing' && (
              previewLoading ? (
                <div className="py-8 text-center font-bold text-[color:var(--c-slate-500)]">جاري حساب التكلفة والربح...</div>
              ) : previewError ? (
                <div className="flex items-center gap-2 dsr-control border border-[color:var(--c-amber-200)] bg-[color:var(--c-amber-50)] px-4 py-3 font-bold text-[color:var(--c-amber-800)]">
                  <AlertTriangle size={18} />
                  {previewError}
                </div>
              ) : preview ? (
                <><ProductionCostControls costs={operatingCosts} onChange={setOperatingCosts} rawCost={materialCost} packagingCost={packagingCost} outputQuantity={orderSize} batchQuantity={Number(preview.batchQuantity)} batchUnit={preview.unit}/><ProdPricing
                  batchSize={Number(preview.batchQuantity)}
                  batchUnit={preview.unit}
                  pieceCount={orderSize}
                  pieceWeight={pieceWeight}
                  pieceWeightUnit={pieceWeightUnit}
                  materialCost={materialCost}
                  packagingCost={packagingCost}
                  totalCost={totalCost}
                  sellPrice={sellPrice}
                  onSellPriceChange={setSellPrice}
                  format={formatNumber}
                  currency={currency}
                /></>
              ) : (
                <ProdEmpty
                  icon={<Coins size={26} />}
                  title="محتاج بيانات الطلبية الأول"
                  hint="اختار المنتج والكمية عشان نحسب تكلفة الطلبية والربح المتوقع."
                />
              )
            )}
        </FormPage>
      )}
    </div>
  );
}
