'use client';
import React from 'react';
/* ═══ production المركزي — ملفات مدموجة في production.tsx (بانر باسم كل ملف أصلي). ═══ */

import { AlertTriangle, ArrowLeft, Banknote, Building2, Calculator, CheckCircle, ChevronDown, Coins, Download, Droplets, Ellipsis, Factory, FileSpreadsheet, FlaskConical, Hash, Info, Layers, LoaderCircle, Package, PackageSearch, Percent, Printer, RefreshCw, Scale, Search, ShoppingBag, Tags, TrendingDown, TrendingUp, Truck, Users, X, Zap } from 'lucide-react';
import { PricingOutput, ProductPricingSection } from '@/components/formula';
import { useEffect, useMemo, useState } from 'react';
import { MODULE_COLORS, type SectionId, moduleCssVars } from '@/config/sections';
import { Button, Field, FormCard, Img, MeasureField, Modal, MoneyAmount, Select, StatCard, TBody, TD, TH, THead, TR, Table, TextField } from '@/design/primitives';
import { formatDate, formatNumber } from '@/lib/core';
import { getFormula, loadFormulas } from '@/lib/formula';
import { useFormat } from '@/lib/hooks';
import { getLocalizedName } from '@/lib/core';
import { parseLocalizedNumber } from '@/lib/core';
import { OPERATING_COST_FIELDS, type OperatingCosts } from '@/lib/production';
import { fetchAllListJson } from '@/lib/core';
import { createShortagePdf } from '@/lib/core';

/* ═════════ src/components/production/ProductionCostControls.tsx (مدمج) ═════════ */
export function ProductionQuantityUnit({value,onChange,requiredSelection=false,label="وحدة كمية التصنيع",error}:{value:string;onChange:(value:string)=>void;requiredSelection?:boolean;label?:string;error?:string}) {
 const [units,setUnits]=useState<Array<{id:string;symbol:string;type:string}>>([]);
 useEffect(()=>{let alive=true;void fetch('/api/units',{cache:'no-store'}).then(res=>res.json()).then(json=>{if(alive&&json.success)setUnits(json.data.filter((unit:{type:string})=>['weight','volume'].includes(unit.type)));}).catch(()=>{});return()=>{alive=false};},[]);
 return <Field label={label} error={error} required={requiredSelection}><Select ariaLabel={label} value={value} onChange={onChange} options={[...(!requiredSelection ? [{value:'',label:'وحدة منتج'}] : []),...units.map(unit=>({value:unit.id,label:unit.symbol}))]} placeholder="اختر الوحدة"/></Field>;
}
export function ProductionCostControls({costs,onChange,rawCost,packagingCost,outputQuantity,batchQuantity,batchUnit,readOnly=false,showSummary=true}:{costs:OperatingCosts;onChange:(costs:OperatingCosts)=>void;rawCost:number;packagingCost:number;outputQuantity:number;batchQuantity?:number;batchUnit?:string;readOnly?:boolean;showSummary?:boolean}) {
 const operating=OPERATING_COST_FIELDS.reduce((sum,[key])=>sum+(Number(costs[key])||0),0),total=rawCost+packagingCost+operating;
 const icons={laborCost:Users,electricityCost:Zap,waterCost:Droplets,transportCost:Truck,overheadCost:Building2,otherCosts:Ellipsis};
 return <div className="production-pricing-unified">
 <FormCard title="مصاريف تشغيل الطلبية" subtitle="إجمالي كل مصروف لهذه الطلبية" icon={Coins}>
 <div className="production-pricing-fields">{OPERATING_COST_FIELDS.map(([key,label])=><Field label={label} icon={icons[key]} htmlFor={`production-${key}`} key={key}><div className="lab-box pps-lab-box production-pricing-input"><MeasureField id={`production-${key}`} badge="currency" value={costs[key]} onChange={value=>onChange({...costs,[key]:value})} readOnly={readOnly}/></div></Field>)}</div>
 <p className="execution-field-hint">مصاريف التشغيل تُضاف مرة واحدة للطلبية، وتُوزّع على عدد القطع.</p>
 </FormCard>
 {showSummary&&<FormCard title="ملخص تكلفة الإنتاج" subtitle="الخامات والعبوات والتشغيل" icon={Calculator}>
 <div className="production-pricing-output-grid">{[['الخامات',rawCost],['التعبئة والتغليف',packagingCost],['إجمالي التشغيل',operating],['إجمالي تكلفة الطلبية',total],['تكلفة القطعة',outputQuantity>0?total/outputQuantity:0],...(batchQuantity && batchQuantity>0 && batchUnit ? [[`تكلفة ${batchUnit} من الخلطة`,total/batchQuantity]] : [])].map(([label,value],index)=><PricingOutput key={String(label)} label={String(label)} value={<MoneyAmount plain value={Number(value)}/>} icon={index===3?<Calculator size={20}/>:<Coins size={20}/>} tone={index===3?'deepAmber':'key'} big={index===3}/>)}</div>
 </FormCard>}</div>;
}

/* ═════════ src/components/production/ProductionFormulaPicker.tsx (مدمج) ═════════ */
export interface ProductionFormulaChoice {id:string;name:string;code:string;source:'formulas'|'pricing';image?:string;description?:string;category?:string;status?:string;snapshot?:Record<string,unknown>;emoji?:string}
export function ProductionFormulaPicker({open,onClose,onSelect,sectionId}:{open:boolean;onClose:()=>void;onSelect:(formula:ProductionFormulaChoice)=>void;sectionId?:SectionId}) {
 const [source,setSource]=useState<'formulas'|'pricing'>('formulas');
 const [items,setItems]=useState<ProductionFormulaChoice[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[query,setQuery]=useState(''),[revision,setRevision]=useState(0);
 useEffect(()=>{
  if(!open)return;const controller=new AbortController();
  void (async()=>{setBusy(true);setError('');setItems([]);try {
   const params=new URLSearchParams();if(sectionId)params.set('section',sectionId);
   const json=source==='formulas'?await fetchAllListJson(`/api/formulas?${params}`):await fetch(`/api/formula-pricing?${params}`,{cache:'no-store',signal:controller.signal}).then(async r=>{const j=await r.json();if(!r.ok)throw new Error(j.error||'تعذر تحميل التركيبات');return j;});
   if(!json.success)throw new Error(json.error||'تعذر تحميل التركيبات');
   const local=loadFormulas();
   if(!controller.signal.aborted)setItems((json.data||[]).map((f:{id:string;name:string|{ar:string};code?:string;image?:string;images?:string[];description?:string|{ar:string};categoryName?:{ar:string};category?:string;status?:string;emoji?:string})=>({id:f.id,name:typeof f.name==='string'?f.name:getLocalizedName(f.name),code:f.code||'',source,emoji:f.emoji||getFormula(f.id)?.emoji||local.find(saved=>!!f.code && saved.code===f.code && saved.section===sectionId)?.emoji,image:f.image||f.images?.[0]||getFormula(f.id)?.image||local.find(saved=>!!f.code && saved.code===f.code && saved.section===sectionId)?.image,description:typeof f.description==='string'?f.description:getLocalizedName(f.description),category:f.category||getLocalizedName(f.categoryName),status:f.status,snapshot:source==='pricing'?f:undefined})));
  }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:'تعذر التحميل');}finally{if(!controller.signal.aborted)setBusy(false);}})();
  return()=>controller.abort();
 },[open,source,sectionId,revision]);
 const visible=items.filter(f=>`${f.name} ${f.code}`.includes(query.trim()));
 const accent=MODULE_COLORS.production;
 return <Modal isOpen={open} onClose={onClose} title="اختيار تركيبة لبدء التصنيع" subtitle="اختر التركيبة الجاهزة، ثم حدد حجم الطلبية ووزن القطعة." icon={Factory} size="full" className="production-picker-modal" accent={{main:accent.main,light:accent.light,soft:accent.soft}}>
  <div className="production-formula-picker">
   <div className="production-source-tabs" role="tablist" aria-label="مصدر تركيبة التصنيع">
    <Button bare type="button" role="tab" ariaSelected={source==='formulas'} aria-controls="production-picker-results" onClick={()=>setSource('formulas')}><span className="production-picker-icon"><FlaskConical aria-hidden="true"/></span><span>من قسم التركيبات<small>النسب والخامات المحفوظة</small></span></Button>
    <Button bare type="button" role="tab" ariaSelected={source==='pricing'} aria-controls="production-picker-results" onClick={()=>setSource('pricing')}><span className="production-picker-icon"><Calculator aria-hidden="true"/></span><span>من التكلفة والتسعير<small>التركيبات المحفوظة بالتكلفة والتسعير</small></span></Button>
   </div>
   <div className="production-picker-search" role="search">
    <span className="production-picker-icon"><Search aria-hidden="true" size={21}/></span>
    <TextField bare plain type="search" value={query} onChange={setQuery} placeholder="ابحث باسم التركيبة أو الكود…" aria-label="بحث التركيبات الجاهزة"/>
    {query&&<Button bare type="button" ariaLabel="مسح البحث" onClick={()=>setQuery('')}><X size={18}/></Button>}
   </div>
   <div className="production-picker-summary"><strong>اختر تركيبة التصنيع</strong><span aria-live="polite">{busy?'جارٍ التحميل…':`${visible.length} تركيبة`}</span></div>
   <div id="production-picker-results" role="tabpanel" aria-label={source==='formulas'?'تركيبات محفوظة':'تركيبات التكلفة والتسعير'} aria-busy={busy}>
   {busy?<div className="production-picker-state" role="status"><span className="production-picker-icon"><LoaderCircle className="animate-spin"/></span><p>جارٍ تحميل التركيبات المسجلة…</p></div>:error?<div className="production-picker-state" role="alert"><span className="production-picker-icon"><RefreshCw/></span><p>{error}</p><Button onClick={()=>setRevision(v=>v+1)}>إعادة المحاولة</Button></div>:!visible.length?<div className="production-picker-state"><span className="production-picker-icon"><PackageSearch/></span><p>لا توجد تركيبات محفوظة مطابقة في هذا المصدر.</p></div>:<div className="production-formula-options">{visible.map(f=><div className="production-choice-card" key={f.id}><Button bare type="button" onClick={()=>onSelect(f)}><span className="production-choice-icon production-picker-icon">{f.image?<Img src={f.image} alt={f.name} loading="lazy" onError={e=>{e.currentTarget.style.display='none';e.currentTarget.parentElement?.setAttribute('data-image-error','true');}}/>:<span className="production-choice-emoji" role="img" aria-label={`رمز ${f.name}`}>{f.emoji||'🧪'}</span>}</span><span className="production-choice-copy"><strong>{f.name}</strong><small><b dir="ltr">{f.code || '—'}</b> · {source==='pricing'?'محفوظة بالتكلفة والتسعير':'نسب وخامات التركيبة'}</small></span><span className="production-choice-select">اختيار <ArrowLeft aria-hidden="true" size={17}/></span></Button><ProductionFormulaDetails formula={f}/></div>)}</div>}
   </div>
  </div>
 </Modal>;
}

/* ═════════ src/components/production/ProductionFormulaDetails.tsx (مدمج) ═════════ */
function text(v:unknown):string {if(v==null)return '';if(typeof v==='object')return String((v as {ar?:string;en?:string}).ar||(v as {en?:string}).en||'');return String(v);}
export function ProductionFormulaDetails({formula}:{formula:ProductionFormulaChoice}){
 const format=useFormat();
 const [open,setOpen]=useState(false),[data,setData]=useState<Record<string,unknown>|null>(formula.snapshot||null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const toggle=async()=>{setOpen(!open);if(open||data||busy)return;setBusy(true);setError('');try{const response=await fetch(`/api/formulas/${encodeURIComponent(formula.id)}`,{cache:'no-store'});const json=await response.json();if(!response.ok||!json.success)throw new Error(json.error||'تعذر تحميل التفاصيل');setData(json.data);}catch(e){setError(e instanceof Error?e.message:'تعذر تحميل التفاصيل');}finally{setBusy(false);}};
 const images=[...new Set([formula.image,...(Array.isArray(data?.images)?data.images:[])].filter((v):v is string=>typeof v==='string'&&!!v))];
 return <div className="production-choice-details"><Button bare type="button" ariaExpanded={open} onClick={()=>void toggle()}><Info size={17}/>{open?'إخفاء التفاصيل':'الصور وبيانات التركيبة'}<ChevronDown size={17}/></Button>{open&&<div className="production-choice-detail-body">
 {busy?<p role="status">جارٍ تحميل التفاصيل…</p>:error?<div role="alert"><p>{error}</p><Button onClick={()=>void toggle()}>إغلاق وإعادة المحاولة</Button></div>:<>
 {images.length>0&&<div className="production-choice-gallery">{images.map(src=><Img key={src} src={src} alt={formula.name} loading="lazy"/>)}</div>}
 <div className="production-formula-overview-stats">
 {[
  {label:'كود التركيبة',value:formula.code||text(data?.code)||'—',icon:<Hash size={20}/>},
  {label:'عدد المكونات',value:Array.isArray(data?.ingredients)?format.number(data.ingredients.length,0):'—',icon:<Layers size={20}/>},
  {label:'الحالة',value:({draft:'مسودة',testing:'قيد الاختبار',approved:'معتمدة',archived:'مؤرشفة'} as Record<string,string>)[text(data?.status)||formula.status||'']||text(data?.status)||'—',icon:<CheckCircle size={20}/>},
  {label:'الفئة',value:text(data?.categoryName||data?.category)||formula.category||'—',icon:<Tags size={20}/>},
 ].map((stat,index)=><StatCard key={stat.label} label={stat.label} value={stat.value} icon={stat.icon} index={index}/>)}
 </div>

 </>}
 </div>}</div>;
}

/* ═════════ src/components/production/production-ui.tsx (مدمج) ═════════ */
/**
 * ============================================================
 *  مكونات شاشات التصنيع المشتركة
 *  ------------------------------------------------------------
 *  تُستخدم في شاشة أمر التصنيع (عرض/إنشاء) عشان الشكل يبقى واحد:
 *  شريط ملخّص الطلبية، كتلة بيان بعنوان وعدّاد، جدول موحّد،
 *  مؤشّر تغطية، ومفتاح حالة العبوة (مستخدمة · محجوزة · مستبعدة).
 *
 *  الشكل كله في src/app/production.css — والهوية من متغيّرات
 *  القسم (--sc / --sc-light / --sc-soft) بنفس باقي البرنامج.
 * ============================================================
 */

/** سطر في خطة التصنيع — مادة خام أو عبوة */
export interface ProdLine {
  percentage?: string;
  kind: 'raw_material' | 'packaging' | string;
  id: string;
  name: string;
  code?: string | null;
  image?: string | null;
  requiredQty: string | number;
  available?: string | number;
  surplusQty?: string | number;
  unitPrice?: string | number;
  cost?: string | number;
  sufficient?: boolean;
  optional?: boolean;
  unit?: string;
  capacity?: string | number;
  capacityUnit?: string;
  material?: string | null;
  dimensions?: string | null;
  warehouseStocks?: Array<{
    warehouseId: string;
    warehouseName: string;
    quantity: string | number;
  }>;
}

export type PackState = 'used' | 'reserved' | 'excluded';

export interface ProdFact {
  label: string;
  value: React.ReactNode;
  /** وحدة تُكتب جنب الرقم بخط أصغر */
  unit?: string;
  tone?: 'default' | 'danger' | 'warn' | 'success';
}

/* ------------------------------------------------------------
   ملخّص الطلبية — هوية المنتج + أرقام الطلبية
   ------------------------------------------------------------ */
export function ProdSummary({
  image,
  title,
  subtitle,
  facts,
  ariaLabel,
  columns,
}: {
  image?: string | null;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  facts: ProdFact[];
  ariaLabel?: string;
  /** عدد ثابت لأعمدة الأرقام — يوزّع الصفوف بالتساوي (4 لعشرية 8 حقائق) */
  columns?: number;
}) {
  return (
    <section className="prod-summary" aria-label={ariaLabel || 'ملخّص أمر التصنيع'}>
      <div className="prod-summary-id">
        {image ? (
          <Img src={image} alt="" className="prod-summary-avatar" />
        ) : (
          <span className="prod-summary-avatar" aria-hidden="true">
            <Package size={26} />
          </span>
        )}
        <div className="prod-summary-body">
          <div className="prod-summary-title">{title}</div>
          {subtitle ? <div className="prod-summary-sub">{subtitle}</div> : null}
        </div>
      </div>
      <dl className="prod-summary-facts" data-cols={columns || undefined}>
        {facts.map((fact, index) => (
          <div
            className="prod-fact"
            data-tone={fact.tone || 'default'}
            key={`${fact.label}-${index}`}
          >
            <dt className="prod-fact-label">{fact.label}</dt>
            <dd className="prod-fact-value">
              {fact.value}
              {fact.unit ? <span className="prod-fact-unit"> {fact.unit}</span> : null}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* ------------------------------------------------------------
   كتلة بيان بعنوان وعدّاد (الخامات / العبوات / اللقطة)
   ------------------------------------------------------------ */
export function ProdBlock({
  title,
  count,
  note,
  icon,
  children,
}: {
  title: React.ReactNode;
  count?: number;
  note?: React.ReactNode;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="prod-block">
      <div className="prod-block-head">
        {icon ? <span className="prod-block-icon">{icon}</span> : null}
        <h3 className="prod-block-title">{title}</h3>
        {typeof count === 'number' ? <span className="prod-block-count">{count}</span> : null}
        {note ? <span className="prod-block-note">{note}</span> : null}
      </div>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------
   غلاف الجدول الموحّد
   ------------------------------------------------------------ */
export function ProdTable({
  children,
  minWidth = 900,
  label,
}: {
  children: React.ReactNode;
  minWidth?: number;
  label?: string;
}) {
  return (
    <div className="prod-table-wrap">
      <Table className="table prod-table" style={{ minWidth }} aria-label={label}>
        {children}
      </Table>
    </div>
  );
}

/* ------------------------------------------------------------
   خلية الصنف: صورة + اسم + كود + وصف
   ------------------------------------------------------------ */
export function ProdItem({
  name,
  code,
  image,
  meta,
}: {
  name: React.ReactNode;
  code?: string | null;
  image?: string | null;
  meta?: React.ReactNode;
}) {
  return (
    <div className="prod-item">
      {image ? (
        <Img src={image} alt="" className="prod-item-media" />
      ) : (
        <span className="prod-item-media" aria-hidden="true">
          <Package size={16} />
        </span>
      )}
      <div className="prod-item-body">
        <div className="prod-item-name">{name}</div>
        {code ? <div className="prod-item-code">{code}</div> : null}
        {meta ? <div className="prod-item-meta">{meta}</div> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------
   أرصدة المستودعات — شرائح صغيرة
   ------------------------------------------------------------ */
export function ProdWarehouseChips({
  stocks,
  format,
}: {
  stocks?: ProdLine['warehouseStocks'];
  format: (value: string | number) => string;
}) {
  if (!stocks || stocks.length === 0) return null;
  return (
    <div className="prod-wh">
      <small className="prod-wh-label">توزيع المتاح على المستودعات</small>
      {stocks.map((stock) => (
        <span key={stock.warehouseId}>
          <span className="prod-wh-name">{stock.warehouseName}</span><b dir="auto">{format(stock.quantity)}</b>
        </span>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------
   مؤشّر التغطية: المتاح ÷ المطلوب
   ------------------------------------------------------------ */
export function ProdCoverage({
  required,
  available,
}: {
  required: number;
  available: number;
}) {
  const req = Number.isFinite(required) && required > 0 ? required : 0;
  const avail = Number.isFinite(available) && available > 0 ? available : 0;
  const ratio = req > 0 ? avail / req : 1;
  const pct = Math.min(100, Math.round(ratio * 100));
  const tone = ratio >= 1 ? 'ok' : ratio >= 0.6 ? 'warn' : 'danger';

  return (
    <div className="prod-cov" data-tone={tone}>
      <span
        className="prod-cov-track"
        role="img"
        aria-label={`نسبة التغطية ${pct}%`}
        title={`المتاح ${Math.round(ratio * 100)}% من المطلوب`}
      >
        <span className="prod-cov-fill pui-auto-1"   style={{ ['--pui-dyn-1' as string]: `${pct}%` }} />
      </span>
      <span className="prod-cov-pct">{pct}%</span>
    </div>
  );
}

/* ------------------------------------------------------------
   مفتاح حالة العبوة في الدفعة
   ------------------------------------------------------------ */
const PACK_STATES: Array<{ state: PackState; label: string; title: string }> = [
  {
    state: 'used',
    label: 'مستخدمة',
    title: 'جزء من التركيبة — تُستهلك عند إتمام التصنيع',
  },
  {
    state: 'reserved',
    label: 'محجوزة',
    title: 'تُحجز لهذه الدفعة فقط — لا يأخذها أمر آخر ولا تُستهلك',
  },
  {
    state: 'excluded',
    label: 'مستبعدة',
    title: 'خارج الدفعة — لا تُحجز ولا تُستهلك',
  },
];

export function PackStateControl({
  value,
  onChange,
  disabled,
}: {
  value: PackState;
  onChange: (next: PackState) => void;
  disabled?: boolean;
}) {
  return (
    <div className="prod-seg" role="group" aria-label="حالة العبوة في الدفعة">
      {PACK_STATES.map((option) => (
        <Button
          bare
          key={option.state}
          type="button"
          dataAttrs={{ 'data-state': option.state }}
          ariaPressed={value === option.state}
          onClick={() => onChange(option.state)}
          disabled={disabled}
          title={option.title}
        >
          {option.label}
        </Button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------
   تنبيه ملوّن + حالة الفراغ
   ------------------------------------------------------------ */
export function ProdAlert({
  tone = 'warn',
  icon,
  children,
  actions,
}: {
  tone?: 'danger' | 'warn' | 'success';
  icon?: React.ReactNode;
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="prod-alert" data-tone={tone}>
      {icon}
      <div className="min-w-0">
        {children}
        {actions ? <div className="prod-alert-actions">{actions}</div> : null}
      </div>
    </div>
  );
}

export function ProdEmpty({
  icon,
  title,
  hint,
}: {
  icon?: React.ReactNode;
  title: React.ReactNode;
  hint?: React.ReactNode;
}) {
  return (
    <div className="prod-empty">
      {icon ? <span className="prod-empty-icon">{icon}</span> : null}
      <p className="prod-empty-title">{title}</p>
      {hint ? <p className="prod-empty-hint">{hint}</p> : null}
    </div>
  );
}

/* ------------------------------------------------------------
   لوحة تسعير الطلبية — التكلفة + البيع والربح
   ------------------------------------------------------------
   نفس منطق قسم تسعير الطلبية:
     التكلفة الإجمالية = خامات + تعبئة
     تكلفة القطعة      = الإجمالي ÷ عدد القطع
     قيمة المبيعات     = سعر البيع × عدد القطع
     صافي الربح        = قيمة المبيعات − الإجمالي
     نسبة الربح        = الربح ÷ قيمة المبيعات      (هامش على البيع، مش زيادة على التكلفة)
   ------------------------------------------------------------ */
export interface ProdPricingProps {
  showCostDetails?: boolean;
  /** حجم الطلبية (الكمية المخططة) */
  batchSize: number;
  batchUnit: string;
  /** عدد القطع المنتَجة (من العبوات) */
  pieceCount: number;
  /** حجم/وزن القطعة الواحدة — من بيانات المنتج */
  pieceWeight: number;
  pieceWeightUnit: string;
  materialCost: number;
  packagingCost: number;
  /** الإجمالي = خامات + تعبئة + تشغيل */
  totalCost: number;
  sellPrice: string;
  onSellPriceChange: (value: string) => void;
  /** دالة تنسيق الأرقام (formatNumber) */
  format: (value: number | string, decimals?: number) => string;
  currency: string;
}

export function ProdPricing({
  showCostDetails=true,
  batchSize,
  batchUnit,
  pieceCount,
  pieceWeight,
  pieceWeightUnit,
  materialCost,
  packagingCost,
  totalCost,
  sellPrice,
  onSellPriceChange,
  format,
  currency,
}: ProdPricingProps) {
  const sellPriceId=React.useId();
  const count = Math.max(0, Math.floor(pieceCount) || 0);
  const hasPieces = count > 0;
  const sell = Math.max(0, parseLocalizedNumber(sellPrice) || 0);
  const hasSell = sell > 0;
  const sales = sell * count;
  const net = sales - totalCost;
  const netPct = sales > 0 ? (net / sales) * 100 : 0;
  const costPiece = hasPieces ? totalCost / count : 0;
  const profitPiece = hasPieces ? net / count : 0;
  const isDown = hasSell && net < 0;
  /** أرقام الكميات: بدون كسور لو صحيحة */
  const qty = (n: number) => format(n, Number.isInteger(n) ? 0 : 2);
  const weightText =
    pieceWeight > 0 ? `${qty(pieceWeight)}${pieceWeightUnit ? ` ${pieceWeightUnit}` : ''}` : '—';

  const tone=!hasSell?'key':isDown?'deepRed':'deep';
  return <section className="production-pricing-unified" aria-label="تسعير الطلبية">
    <FormCard title="البيع والتسعير" subtitle="سعر بيع القطعة لمحاكاة الإيراد والربح" icon={Banknote}>
      <Field label="سعر بيع القطعة" htmlFor={sellPriceId}>
        <div className="lab-box pps-lab-box production-pricing-input"><MeasureField id={sellPriceId} badge="currency" value={sellPrice} onChange={onSellPriceChange}/></div>
      </Field>
    </FormCard>
    <FormCard accent={isDown?'var(--c-red-600)':hasSell?'var(--c-emerald-700)':undefined} title="الربح والنتائج" subtitle="بعد خصم الخامات والعبوات وجميع مصاريف التشغيل" icon={isDown?TrendingDown:TrendingUp}>
      <div className="production-pricing-output-grid">
        <PricingOutput label={isDown?'صافي الخسارة على الطلبية':'صافي الربح على الطلبية'} value={hasSell?<MoneyAmount plain value={Math.abs(net)}/>:'—'} icon={isDown?<TrendingDown size={20}/>:<TrendingUp size={20}/>} tone={tone} big/>
        <PricingOutput label={isDown?'نسبة الخسارة من المبيعات':'نسبة الربح من المبيعات'} value={hasSell?`${format(Math.abs(netPct),1)}%`:'—'} icon={<Percent size={20}/>} tone={tone} big/>
        <PricingOutput label={isDown?'خسارة القطعة':'ربح القطعة'} value={hasSell&&hasPieces?<MoneyAmount plain value={Math.abs(profitPiece)}/>:'—'} icon={<Coins size={20}/>} tone={tone}/>
        <PricingOutput label="قيمة المبيعات للطلبية" value={hasSell?<MoneyAmount plain value={sales}/>:'—'} icon={<ShoppingBag size={20}/>} tone="key"/>
      </div>
    </FormCard>
    <FormCard title="بيانات الإنتاج" subtitle="عدد القطع ووزنها وحجم الخلطة" icon={Package}>
      <div className="production-pricing-output-grid">
        <PricingOutput label="عدد القطع" value={format(count,0)} icon={<Package size={20}/>} tone="key"/>
        <PricingOutput label="وزن / حجم القطعة" value={weightText} icon={<Scale size={20}/>} tone="key"/>
        <PricingOutput label="حجم الخلطة" value={`${qty(batchSize)} ${batchUnit}`} icon={<Layers size={20}/>} tone="key"/>
      </div>
    </FormCard>
    {showCostDetails&&<FormCard title="تكلفة الإنتاج" subtitle="تكلفة القطعة ومكونات تكلفة الطلبية" icon={Calculator}><div className="production-pricing-output-grid">
      <PricingOutput label="تكلفة القطعة" value={hasPieces?<MoneyAmount plain value={costPiece}/>:'—'} tone="key"/>
      <PricingOutput label="الخامات" value={<MoneyAmount plain value={materialCost}/>} tone="key"/>
      <PricingOutput label="التعبئة" value={<MoneyAmount plain value={packagingCost}/>} tone="key"/>
      <PricingOutput label="إجمالي التكلفة" value={<MoneyAmount plain value={totalCost}/>} tone="deepAmber"/>
    </div></FormCard>}
  </section>;
}

/* ------------------------------------------------------------
   حسابات مشتركة: عدد العبوات وإجمالي القطع
   ------------------------------------------------------------ */
export function packagingTotals(lines: ProdLine[]) {
  const packaging = lines.filter((line) => line.kind === 'packaging');
  const pieces = packaging.reduce((sum, line) => sum + (Number(line.requiredQty) || 0), 0);
  return { varieties: packaging.length, pieces };
}

/* ═════════ src/components/production/ProductionOrderPricing.tsx (مدمج) ═════════ */
const unchanged=()=>{};
/** Adapt real manufacturing quantities and costs into the canonical pricing screen. */
export function ProductionOrderPricing({name,lines,pieces,pieceSize,pieceUnit,batchSize,batchUnit,pricingUnitGrams,costs,onCosts,sellPrice,onSellPrice}:{name:string;lines:(ProdLine&{pricingGrams?:string|null})[];pieces:number;pieceSize:string;pieceUnit:string;batchSize:string;batchUnit:string;pricingUnitGrams?:string;costs:OperatingCosts;onCosts:(costs:OperatingCosts)=>void;sellPrice:string;onSellPrice:(price:string)=>void}){
 const [targetProfit,setTargetProfit]=useState(0);
 const raw=lines.filter(line=>line.kind==='raw_material');
 const rawCost=raw.reduce((sum,line)=>sum+Number(line.cost||0),0);
 const packaging=lines.filter(line=>line.kind==='packaging');
 const packagingCost=packaging.reduce((sum,line)=>sum+Number(line.cost||0),0);
 const materials=useMemo(()=>lines.filter(line=>line.kind==='raw_material').map(line=>{
  const grams=Number(line.pricingGrams||0),cost=Number(line.cost||0);
  return {id:line.id,name:line.name,grams,pct:Number(line.percentage||0),pricePerKg:grams>0?cost/grams*1000:0,cost};
 }),[lines]);
 const massUnavailable=raw.some(line=>line.pricingGrams==null);
 const unitGrams=Number(pricingUnitGrams||0);
 const operatingDetails=useMemo(()=>[
  ...lines.filter(line=>line.kind==='packaging').map(line=>({id:`packaging-${line.id}`,name:line.name,category:'packaging',categoryLabel:'التعبئة والتغليف',mode:'amount' as const,value:String(line.cost||0),amount:Number(line.cost||0),kind:'variable' as const,kindLabel:'متغير',color:'var(--sc)',deep:'var(--sc)'})),
  ...OPERATING_COST_FIELDS.map(([key,label])=>({id:key,name:label,category:key==='laborCost'?'labor':key==='electricityCost'?'electricity':key==='waterCost'?'water':key==='transportCost'?'transport':key==='overheadCost'?'overhead':'other',categoryLabel:label,mode:'amount' as const,value:costs[key],amount:Number(costs[key]||0),kind:'variable' as const,kindLabel:'متغير',color:'var(--sc)',deep:'var(--sc)'})),
 ],[lines,costs]);
 return <div className="production-canonical-pricing production-pricing-unified" data-section="formula-lab" style={moduleCssVars('production')}>
  <ProductionCostControls costs={costs} onChange={onCosts} rawCost={rawCost} packagingCost={packagingCost} outputQuantity={pieces} showSummary={false}/>
  {massUnavailable&&<p role="alert">يلزم استكمال وحدات وكثافات الخامات لعرض تفاصيل الأوزان وتسعير الكيلوجرام بدقة.</p>}
  <ProductPricingSection streamlinedSummary showPresentation={false} readOnlyIdentity sectionAccent="var(--production-section-accent)" name={name} onName={unchanged} weight={pieceSize} onWeight={unchanged} weightUnit={pieceUnit} onWeightUnit={unchanged} unitOptions={[{value:pieceUnit,label:pieceUnit}]} unitGrams={unitGrams} pieces={String(pieces)} pcsIssue={pieces>0?null:'value'} materialsIssue={massUnavailable?raw.filter(line=>line.pricingGrams==null).map(line=>line.name):null} onPieces={unchanged} batchSize={batchSize} onBatchSize={unchanged} batchUnit={batchUnit} onBatchUnit={unchanged} autoPieces onToggleAuto={unchanged} sellPrice={sellPrice} onSellPrice={onSellPrice} targetProfit={targetProfit} onTargetProfit={setTargetProfit} materials={materials} operatingDetails={operatingDetails} hideIdentityFields formulaMeta={{name}}/>
 </div>;
}

/* ═════════ src/components/production/ProductionShortageDocument.tsx (مدمج) ═════════ */
/**
 * ============================================================
 *  تقرير نواقص التصنيع — مستند مطبوع (فاتورة)
 *  ------------------------------------------------------------
 *  نفس هوية مستند أمر الشراء: ورقة A4، شريط علوي، جدول بنود،
 *  شريط إجماليات، ومساحة توقيعات — ليعمل كـ«فاتورة نواقص» تُرسل
 *  للمورد أو للمخزن لصرف النواقص.
 *
 *  يُستخدم في: /print/production-shortage/[id]
 * ============================================================
 */



export interface ShortageRow {
  kind: 'raw_material' | 'packaging';
  name: string;
  code: string | null;
  requiredQty: string;
  availableQty: string;
  shortageQty: string;
  surplusQty: string;
  unit: string;
  unitPrice: string;
  estimatedCost: string;
  supplierName?: string | null;
}

export interface ProductionShortageDocumentData {
  batchNumber: string;
  productName: string;
  productCode?: string | null;
  productImage?: string | null;
  formulaName: string;
  formulaCode?: string | null;
  plannedQuantity: string;
  batchQuantity: string;
  unit: string;
  /** ملخّص الطلبية — يطابق شريط الملخّص على الشاشة */
  rawCount: number;
  packagingCount: number;
  pieces: string;
  createdAt?: string | null;
  organization?: {
    id?: string;
    name?: { ar?: string | null; en?: string | null; fr?: string | null } | string | null;
    address?: string | null;
    phone?: string | null;
    email?: string | null;
    taxNumber?: string | null;
  } | null;
}

export function ProductionShortageDocument({
  data,
  shortages,
  surpluses,
}: {
  data: ProductionShortageDocumentData;
  shortages: ShortageRow[];
  surpluses: ShortageRow[];
}) {
  const org = data.organization ?? null;
  const nameObj = typeof org?.name === 'string' ? null : org?.name;
  const orgName = nameObj?.ar || nameObj?.en || (typeof org?.name === 'string' ? org.name : null) || 'BRAVO';
  const orgAddress = org?.address || '';
  const orgPhone = org?.phone || '';
  const orgEmail = org?.email || '';
  const orgTax = org?.taxNumber ? `السجل الضريبي: ${org.taxNumber}` : '';

  const num = (v: string | number | null | undefined) => formatNumber(Number(v ?? 0) || 0, 2);
  const qty = (v: string | number | null | undefined) => formatNumber(Number(v ?? 0) || 0, 4);
  const count = (v: string | number | null | undefined) => formatNumber(Number(v ?? 0) || 0, 0);

  const shortageTotal = shortages.reduce((s, r) => s + Number(r.estimatedCost || 0), 0);

  return (
    <div className="psc-print">
      <style>{`
        .psc-print {
          --sc: var(--pr-teal-600);
          --sc-deep: var(--pr-c-0f766e);
          --sc-light: var(--pr-c-f0fdfa);
          --sc-soft: var(--pr-c-99f6e4);
          --sc-pale: var(--pr-c-ccfbf1);
          --ink: var(--pr-c-0f2942);
          --muted: var(--pr-slate-600);
          --line: var(--pr-slate-200);

          background: linear-gradient(160deg, var(--pr-c-ccfbf1) 0%, var(--pr-c-f0fdfa) 55%, var(--pr-white) 100%);
          min-height: 100vh;
          padding: var(--p-rem-0-85) var(--p-rem-1) var(--p-rem-2);
          font-family: var(--font-ar);
          direction: rtl;
          color: var(--ink);
        }
        .psc-sheet {
          max-width: var(--p-px-780); margin: 0 auto;
          border: var(--p-px-2) solid transparent;
          border-radius: var(--p-px-16);
          background:
            linear-gradient(var(--pr-white), var(--pr-white)) padding-box,
            linear-gradient(135deg, var(--sc), color-mix(in srgb, var(--sc) 42%, var(--pr-white)) 38%, var(--sc) 68%, color-mix(in srgb, var(--sc) 76%, var(--pr-black))) border-box;
          box-shadow: 0 var(--p-px-20) var(--p-px-46) -22px color-mix(in srgb, var(--sc) 55%, transparent), 0 var(--p-px-2) var(--p-px-6) var(--pr-slate-900-06);
          padding: var(--p-px-13) var(--p-px-14) var(--p-px-11);
          font-size: var(--p-px-12-5);
        }
        .psc-company-row { display: flex; justify-content: space-between; align-items: flex-start; gap: var(--p-rem-1); }
        .psc-company-brand { display: flex; align-items: center; gap: var(--p-rem-0-5); }
        .psc-company-mark {
          width: var(--p-rem-2-4); height: var(--p-rem-2-4); border-radius: var(--p-rem-0-7);
          background: linear-gradient(135deg, var(--sc), var(--sc-deep));
          color: var(--pr-white); display: flex; align-items: center; justify-content: center;
          font-weight: 900; font-size: var(--p-rem-1);
        }
        .psc-company-name { font-size: var(--p-rem-1-05); font-weight: 900; color: var(--sc-deep); margin: 0; }
        .psc-company-meta { font-size: var(--p-rem-0-66); color: var(--muted); font-weight: 600; line-height: 1.6; margin: 0; }
        .psc-band {
          margin-top: var(--p-px-10); padding: var(--p-px-8) var(--p-px-11); border-radius: var(--p-rem-0-8);
          background: linear-gradient(135deg, var(--sc), var(--sc-deep));
          color: var(--pr-white); display: flex; justify-content: space-between; align-items: center; gap: var(--p-rem-0-75); flex-wrap: wrap;
        }
        .psc-band-title { font-size: var(--p-rem-1); font-weight: 900; margin: 0; }
        .psc-band-side { display: flex; flex-direction: column; align-items: flex-start; gap: var(--p-px-2); }
        .psc-band-chip {
          font-size: var(--p-rem-0-66); font-weight: 800; background: var(--pr-white-20);
          border: var(--p-px-1) solid var(--pr-white-40); border-radius: var(--p-px-999); padding: var(--p-px-2) var(--p-px-8);
        }
        .psc-meta { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--p-px-6); margin-top: var(--p-px-9); }
        .psc-meta-cell { border: var(--p-px-1-2) solid var(--sc-soft); border-radius: var(--p-rem-0-6); padding: var(--p-px-5) var(--p-px-7); background: var(--sc-light); }
        /* آخر خلية (قطع التعبئة) تمتد بعرض الصف بدل ما تسيب 3/2 فراغ */
        .psc-meta-cell:last-child { grid-column: 1 / -1; }
        .psc-meta-cell span { display: block; font-size: var(--p-rem-0-6); font-weight: 700; color: var(--muted); }
        .psc-meta-cell strong { font-size: var(--p-rem-0-82); font-weight: 900; color: var(--sc-deep); }
        .psc-section-title {
          margin: var(--p-px-11) 0 var(--p-px-5); font-size: var(--p-rem-0-76); font-weight: 900; color: var(--sc-deep);
          display: flex; align-items: center; gap: var(--p-rem-0-4);
        }
        .psc-section-title::after { content: ''; flex: 1; height: var(--p-px-1); background: var(--sc-soft); }
        .psc-table { width: 100%; border-collapse: collapse; font-size: var(--p-rem-0-74); }
        .psc-table th {
          background: var(--sc-light); color: var(--sc-deep); font-weight: 900; font-size: var(--p-rem-0-7);
          padding: var(--p-px-6) var(--p-px-5); border: var(--p-px-1) solid var(--sc-soft); text-align: right; white-space: nowrap;
        }
        .psc-table td { padding: var(--p-px-5); border: var(--p-px-1) solid var(--line); text-align: right; }
        .psc-table td.psc-center { text-align: center; }
        .psc-table tbody tr:nth-child(even) { background: var(--pr-c-fafafa); }
        .psc-badge {
          display: inline-block; border-radius: var(--p-px-999); padding: var(--p-px-1) var(--p-px-7); font-size: var(--p-rem-0-62); font-weight: 900;
          background: var(--sc-pale); color: var(--sc-deep); white-space: nowrap;
        }
        .psc-badge-short { background: var(--pr-red-100); color: var(--pr-red-700); }
        .psc-badge-extra { background: var(--pr-green-100); color: var(--pr-green-700); }
        .psc-badge-pack { background: var(--pr-purple-100); color: var(--pr-c-7e22ce); }
        .psc-empty { padding: var(--p-px-12); text-align: center; font-weight: 800; color: var(--muted); background: var(--sc-light); border-radius: var(--p-rem-0-7); }
        .psc-totals { display: flex; justify-content: flex-start; gap: var(--p-px-10); margin-top: var(--p-px-9); flex-wrap: wrap; }
        .psc-total {
          border: var(--p-px-1-4) solid var(--sc-soft); border-radius: var(--p-rem-0-7); padding: var(--p-px-6) var(--p-px-10);
          background: var(--sc-light); min-width: var(--p-rem-8);
        }
        .psc-total span { display: block; font-size: var(--p-rem-0-62); font-weight: 700; color: var(--muted); }
        .psc-total strong { font-size: var(--p-rem-0-95); font-weight: 900; color: var(--sc-deep); }
        .psc-total.hero { background: linear-gradient(135deg, var(--sc), var(--sc-deep)); border-color: transparent; }
        .psc-total.hero span, .psc-total.hero strong { color: var(--pr-white); }
        .psc-notes { font-size: var(--p-rem-0-72); line-height: 1.7; color: var(--muted); margin-top: var(--p-px-8); }
        .psc-signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--p-rem-0-5); margin: var(--p-px-9) 0 var(--p-px-4); }
        .psc-sig { border: var(--p-px-1-5) dashed var(--sc-soft); border-radius: var(--p-rem-0-9); padding: var(--p-rem-0-25) var(--p-rem-0-45); height: var(--p-px-44); display: flex; flex-direction: column; justify-content: space-between; background: var(--sc-light); }
        .psc-sig span { font-size: var(--p-rem-0-66); font-weight: 800; color: var(--pr-slate-700); }
        .psc-sig small { font-size: var(--p-rem-0-59); font-weight: 600; color: var(--muted); }
        .psc-foot { margin-top: var(--p-px-7); font-size: var(--p-rem-0-6); color: var(--muted); text-align: center; font-weight: 600; }

        @page { size: A4; margin: 8mm; }
        @media print {
          body:not([data-invoice-open]) #bravo-workspace > *:not(.main-content) { display: none !important; }
          body:not([data-invoice-open]) main.main-content > *:not(.psc-print) { display: none !important; }
          .psc-print {
            background: var(--pr-white) !important; min-height: 0 !important; padding: 0 !important; margin: 0 !important;
          }
          .psc-sheet {
            position: static !important; max-width: none !important; width: 100% !important;
            border: none !important; border-radius: 0 !important; box-shadow: none !important; margin: 0 !important; padding: 0 !important;
          }
          .psc-table thead { display: table-header-group; }
          .psc-table tr { break-inside: avoid; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
        @media (max-width: var(--p-px-640)) {
          .psc-company-row { flex-direction: column; }
          .psc-meta { grid-template-columns: repeat(2, 1fr); }
          .psc-signatures { grid-template-columns: 1fr; }
        }
      `}</style>

      <article className="psc-sheet">
        {/* ترويسة الشركة */}
        <div className="psc-company-row">
          <div className="psc-company-brand">
            <span className="psc-company-mark">B</span>
            <div>
              <p className="psc-company-name">{orgName}</p>
              <p className="psc-company-meta">
                {orgAddress}
                {orgPhone ? ` · ${orgPhone}` : ''}
                {orgEmail ? ` · ${orgEmail}` : ''}
                {orgTax ? ` · ${orgTax}` : ''}
              </p>
            </div>
          </div>
          <div className="si-psd-1">
            <p className="si-psd-2 psc-company-name" >تقرير نواقص التصنيع</p>
            <p className="psc-company-meta">أمر التصنيع: <span dir="ltr">{data.batchNumber}</span></p>
            <p className="psc-company-meta">تاريخ الطباعة: <span dir="ltr">{formatDate(new Date())}</span></p>
          </div>
        </div>

        {/* شريط العنوان */}
        <div className="psc-band">
          <div>
            <p className="psc-band-title">كشف الأصناف الناقصة والفائضة</p>
            <p className="si-psd-3 psc-company-meta" >
              {data.productName} · {data.formulaName}
            </p>
          </div>
          <div className="psc-band-side">
            <span className="psc-band-chip">عدد النواقص: {shortages.length}</span>
            <span className="psc-band-chip">عدد الفائض: {surpluses.length}</span>
          </div>
        </div>

        {/* بيانات الدفعة */}
        <div className="psc-meta">
          <div className="psc-meta-cell">
            <span>المنتج</span>
            <strong>{data.productName}</strong>
          </div>
          <div className="psc-meta-cell">
            <span>التركيبة</span>
            <strong>{data.formulaName}</strong>
          </div>
          <div className="psc-meta-cell">
            <span>الكمية المخططة</span>
            <strong>{qty(data.plannedQuantity)} {data.unit}</strong>
          </div>
          <div className="psc-meta-cell">
            <span>حجم الدفعة</span>
            <strong>{qty(data.batchQuantity)} {data.unit}</strong>
          </div>
          <div className="psc-meta-cell">
            <span>عدد الخامات</span>
            <strong>{count(data.rawCount)}</strong>
          </div>
          <div className="psc-meta-cell">
            <span>أنواع العبوات</span>
            <strong>{count(data.packagingCount)}</strong>
          </div>
          <div className="psc-meta-cell">
            <span>قطع التعبئة</span>
            <strong>{count(data.pieces)} قطعة</strong>
          </div>
        </div>

        {/* جدول النواقص */}
        <p className="psc-section-title">النواقص المطلوبة للصرف</p>
        {shortages.length === 0 ? (
          <div className="psc-empty">لا توجد نواقص — جميع المكوّنات متوفرة في المخزون</div>
        ) : (
          <Table className="psc-table">
            <THead>
              <TR>
                <TH  className="pshd-auto-1">#</TH>
                <TH  className="pshd-auto-2">الصنف</TH>
                <TH  className="pshd-auto-3">النوع</TH>
                <TH  className="pshd-auto-4">المطلوب</TH>
                <TH  className="pshd-auto-4">المتاح</TH>
                <TH  className="pshd-auto-4">الناقص</TH>
                <TH  className="pshd-auto-5">الوحدة</TH>
                <TH  className="pshd-auto-4">سعر الوحدة</TH>
                <TH  className="pshd-auto-3">التكلفة التقديرية</TH>
              </TR>
            </THead>
            <TBody>
              {shortages.map((r, i) => (
                <TR key={`${r.kind}-${r.name}-${i}`}>
                  <TD className="psc-center">{i + 1}</TD>
                  <TD>
                    <strong>{r.name}</strong>
                    {r.code ? <div className="si-psd-4" dir="ltr">{r.code}</div> : null}
                  </TD>
                  <TD className="psc-center">
                    <span className={`psc-badge ${r.kind === 'packaging' ? 'psc-badge-pack' : ''}`}>
                      {r.kind === 'packaging' ? 'تعبئة' : 'خامة'}
                    </span>
                  </TD>
                  <TD>{qty(r.requiredQty)}</TD>
                  <TD>{qty(r.availableQty)}</TD>
                  <TD>
                    <span className="psc-badge psc-badge-short">{qty(r.shortageQty)}</span>
                  </TD>
                  <TD className="psc-center">{r.unit || '—'}</TD>
                  <TD>{num(r.unitPrice)}</TD>
                  <TD>
                    <strong>{num(r.estimatedCost)}</strong>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}

        {/* جدول الفائض */}
        <p className="psc-section-title">الأصناف الفائضة (متوفر أكثر من المطلوب)</p>
        {surpluses.length === 0 ? (
          <div className="psc-empty">لا يوجد فائض</div>
        ) : (
          <Table className="psc-table">
            <THead>
              <TR>
                <TH  className="pshd-auto-1">#</TH>
                <TH  className="pshd-auto-6">الصنف</TH>
                <TH  className="pshd-auto-7">النوع</TH>
                <TH  className="pshd-auto-8">المتاح</TH>
                <TH  className="pshd-auto-8">الفائض</TH>
                <TH  className="pshd-auto-9">الوحدة</TH>
              </TR>
            </THead>
            <TBody>
              {surpluses.map((r, i) => (
                <TR key={`sur-${r.kind}-${r.name}-${i}`}>
                  <TD className="psc-center">{i + 1}</TD>
                  <TD>
                    <strong>{r.name}</strong>
                    {r.code ? <div className="si-psd-4" dir="ltr">{r.code}</div> : null}
                  </TD>
                  <TD className="psc-center">
                    <span className={`psc-badge ${r.kind === 'packaging' ? 'psc-badge-pack' : ''}`}>
                      {r.kind === 'packaging' ? 'تعبئة' : 'خامة'}
                    </span>
                  </TD>
                  <TD>{qty(r.availableQty)}</TD>
                  <TD>
                    <span className="psc-badge psc-badge-extra">{qty(r.surplusQty)}</span>
                  </TD>
                  <TD className="psc-center">{r.unit || '—'}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}

        {/* الإجماليات */}
        <div className="psc-totals">
          <div className="psc-total">
            <span>إجمالي عدد النواقص</span>
            <strong>{shortages.length}</strong>
          </div>
          <div className="psc-total">
            <span>إجمالي نوع النواقص</span>
            <strong>{shortages.filter((r) => r.kind === 'raw_material').length} خامة / {shortages.filter((r) => r.kind === 'packaging').length} عبوة</strong>
          </div>
          <div className="psc-total hero">
            <span>التكلفة التقديرية للصرف</span>
            <strong>{num(shortageTotal)}</strong>
          </div>
        </div>

        <p className="psc-notes">
          يُصرف من المخزن على أساس هذا الكشف بعد اعتماد مخزون المخزن. الأسعار التقديرية بآخر متوسط تكلفة مسجل،
          وقد تختلف عن قيمة الفاتورة النهائية. أي كمية فائضة تُرحَّل للمخزون ولا تُستهلك.
          <br />
          <strong className="si-psd-5">
            يمكن تحويل هذا الكشف إلى أوامر شراء مسودة لكل مورد من زر «طلب شراء مقترح» في صفحة أمر التصنيع.
          </strong>
        </p>

        {/* التوقيعات */}
        <div className="psc-signatures">
          <div className="psc-sig"><span>أمين المخزن</span><small>الاسم والتوقيع</small></div>
          <div className="psc-sig"><span>مسؤول الإنتاج</span><small>الاسم والتوقيع</small></div>
          <div className="psc-sig"><span>المدير</span><small>الاسم والتوقيع</small></div>
        </div>

        <p className="psc-foot">هذا مستند مطبوع من نظام BRAVO ERP — تقرير نواقص أمر التصنيع {data.batchNumber}</p>
      </article>
    </div>
  );
}

/* ═════════ src/components/production/ProductionShortageModal.tsx (مدمج) ═════════ */
export function ProductionShortageModal({open,onClose,lines,title,quantity}:{open:boolean;onClose:()=>void;lines:ProdLine[];title:string;quantity:string}) {
  const format=useFormat();
  const [printError,setPrintError]=useState('');
  const [exporting,setExporting]=useState(false);
  const compactQuantity=(value:string|number|undefined)=>{const n=Number(value??0);const places=Math.min(format.numberFormat.decimals,Math.max(0,(String(Math.round(n*1e6)/1e6).split('.')[1]||'').length));return format.number(n,places);};
  const rows=lines.filter(line=>Number(line.requiredQty)>Number(line.available));
  const values=(line:ProdLine)=>[line.name,line.kind==='packaging'?'تغليف':'خامة',compactQuantity(line.requiredQty),compactQuantity(line.available),compactQuantity(Math.max(0,Number(line.requiredQty)-Number(line.available))),line.unit || '—'];
  const headings=['الصنف','النوع','المطلوب','المتاح','الناقص','الوحدة'];
  const download=(blob:Blob,filename:string)=>{
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');link.href=url;link.download=filename;
    document.body.appendChild(link);link.click();link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),60_000);
  };
  const run=async(action:'print'|'pdf'|'excel')=>{
    if(exporting)return;
    // Open synchronously from the click so popup blockers do not reject an async open.
    const printWindow=action==='print'?window.open('','_blank'):null;
    if(action==='print'&&!printWindow){setPrintError('المتصفح منع نافذة الطباعة. اسمح بالنوافذ المنبثقة لهذا الموقع ثم أعد المحاولة.');return;}
    setPrintError('');setExporting(true);
    try{
      if(printWindow){printWindow.opener=null;printWindow.document.body.textContent='جارٍ تجهيز الطباعة…';}
      if(action==='excel'){
        const {Workbook}=await import('exceljs');
        const workbook=new Workbook();
        const sheet=workbook.addWorksheet('النواقص',{views:[{rightToLeft:true}]});
        sheet.addRow([title]);
        sheet.addRow([`الكمية المطلوبة للطلبية: ${compactQuantity(quantity)} — ${format.date(new Date())}`]);
        sheet.addRow(headings);
        rows.forEach(line=>sheet.addRow([line.name,line.kind==='packaging'?'تغليف':'خامة',Number(line.requiredQty),Number(line.available),Math.max(0,Number(line.requiredQty)-Number(line.available)),line.unit||'—']));
        sheet.columns.forEach((column,index)=>{column.width=index===0?42:18;});
        sheet.eachRow(row=>{row.font={bold:true};row.alignment={horizontal:'center',vertical:'middle',wrapText:true};});
        sheet.getRow(3).eachCell(cell=>{cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFDC2626'}};cell.font={bold:true,color:{argb:'FFFFFFFF'}};});
        sheet.pageSetup={orientation:'landscape',paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0};
        const buffer=await workbook.xlsx.writeBuffer();
        download(new Blob([buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'production-shortages.xlsx');
      }else{
        const source=document.querySelector('.production-shortage-modal');
        const result=await createShortagePdf({title,subtitle:`الكمية المطلوبة للطلبية: ${compactQuantity(quantity)} — ${format.date(new Date())}`,headings,rows:rows.map(values),fontStack:getComputedStyle(source||document.body).fontFamily});
        if(action==='pdf')download(result.blob,'production-shortages.pdf');
        else if(printWindow){
          const doc=printWindow.document;
          doc.title=title;
          doc.documentElement.lang='ar';doc.documentElement.dir='rtl';
          doc.body.replaceChildren();
          const style=doc.createElement('style');
          style.textContent='@page{size:A4 landscape;margin:0}body{margin:0}img{display:block;width:100%;height:auto;break-after:page;page-break-after:always}img:last-child{break-after:auto;page-break-after:auto}';
          doc.head.appendChild(style);
          await Promise.all(result.previews.map(async(src,index)=>{
            const image=doc.createElement('img');image.alt=`صفحة ${index+1}`;image.src=src;doc.body.appendChild(image);await image.decode();
          }));
          if(printWindow.closed)throw new Error('تم إغلاق نافذة الطباعة قبل اكتمال تجهيز البيان.');
          printWindow.focus();printWindow.print();
        }
      }
    }catch(error){printWindow?.close();setPrintError(error instanceof Error?error.message:'تعذر تجهيز البيان. أعد المحاولة.');}
    finally{setExporting(false);}
  };
  return <Modal isOpen={open} onClose={onClose} title={title} icon={AlertTriangle} size="full" className="production-shortage-modal" accent={{main:'var(--c-red-600)',light:'var(--c-red-400)',soft:'var(--c-red-50)'}}>
    <div className="production-shortage-summary"><strong>الكمية المطلوبة للطلبية: {compactQuantity(quantity)}</strong><p>لا يمكن بدء التصنيع قبل توفير النواقص التالية. «الناقص» هو الفرق بين المطلوب والمتاح في المخزن.</p></div>
    <ProdTable minWidth={650} label={title}><THead><TR>{headings.map(label=><TH scope="col" key={label}>{label}</TH>)}</TR></THead><TBody>{rows.map(line=><TR key={`${line.kind}-${line.id}`}>{values(line).map((value,index)=><TD key={index}><span className={index===4?'production-shortage-value':undefined} dir={index>1&&index<5?'ltr':undefined}>{value}</span></TD>)}</TR>)}</TBody></ProdTable>
    {printError&&<p role="alert">{printError}</p>}
    <div className="production-shortage-actions" aria-busy={exporting}>
      <Button type="button" variant="primary" disabled={exporting} onClick={()=>void run('print')}><Printer size={16}/>طباعة</Button>
      <Button type="button" variant="outline" disabled={exporting} onClick={()=>void run('pdf')}><Download size={16}/>حفظ PDF</Button>
      <Button type="button" variant="outline" disabled={exporting} onClick={()=>void run('excel')}><FileSpreadsheet size={16}/>حفظ Excel</Button>
    </div>
    {exporting&&<p role="status">جارٍ تجهيز البيان…</p>}
  </Modal>;
}
