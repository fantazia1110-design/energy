'use client';
import React,{useEffect,useState} from 'react';
import {Factory,Calculator,FlaskConical,Search,X,ArrowLeft,RefreshCw,PackageSearch,LoaderCircle} from 'lucide-react';
import {getFormula,loadFormulas} from '@/lib/formula-store';
import ProductionFormulaDetails from './ProductionFormulaDetails';
import {Img} from '@/design/primitives/Image';
import {MODULE_COLORS} from '@/config/sections';
import Modal from '@/design/primitives/overlay/Modal';
import {Button} from '@/design/primitives/Button';
import {TextField} from '@/design/primitives/Field';
import {getLocalizedName} from '@/lib/localization';
import type {SectionId} from '@/config/sections';
import {fetchAllListJson} from '@/lib/section-api';
export interface ProductionFormulaChoice {id:string;name:string;code:string;source:'formulas'|'pricing';image?:string;description?:string;category?:string;status?:string;snapshot?:Record<string,unknown>;emoji?:string}
export default function ProductionFormulaPicker({open,onClose,onSelect,sectionId}:{open:boolean;onClose:()=>void;onSelect:(formula:ProductionFormulaChoice)=>void;sectionId?:SectionId}) {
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
