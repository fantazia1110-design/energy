'use client';
import React,{useEffect,useState} from 'react';
import {Beaker} from 'lucide-react';
import Modal from '@/design/primitives/overlay/Modal';
import {Button} from '@/design/primitives/Button';
import {TextField} from '@/design/primitives/Field';
import {getLocalizedName} from '@/lib/localization';
import type {SectionId} from '@/config/sections';
export interface ProductionFormulaChoice {id:string;name:string;code:string;source:'formulas'|'pricing'}
export default function ProductionFormulaPicker({open,onClose,onSelect,sectionId}:{open:boolean;onClose:()=>void;onSelect:(formula:ProductionFormulaChoice)=>void;sectionId?:SectionId}) {
 const [source,setSource]=useState<'formulas'|'pricing'>('formulas');
 const [items,setItems]=useState<ProductionFormulaChoice[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[query,setQuery]=useState(''),[revision,setRevision]=useState(0);
 useEffect(()=>{
  if(!open)return;const controller=new AbortController();
  void (async()=>{setBusy(true);setError('');setItems([]);try {
   const params=new URLSearchParams();if(sectionId)params.set('section',sectionId);if(source==='formulas')params.set('limit','500');
   const response=await fetch(`${source==='formulas'?'/api/formulas':'/api/formula-pricing'}?${params}`,{cache:'no-store',signal:controller.signal});const json=await response.json();
   if(!response.ok||!json.success)throw new Error(json.error||'تعذر تحميل التركيبات');
   if(!controller.signal.aborted)setItems((json.data||[]).map((f:{id:string;name:string|{ar:string};code?:string})=>({id:f.id,name:typeof f.name==='string'?f.name:getLocalizedName(f.name),code:f.code||'',source})));
  }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:'تعذر التحميل');}finally{if(!controller.signal.aborted)setBusy(false);}})();
  return()=>controller.abort();
 },[open,source,sectionId,revision]);
 const visible=items.filter(f=>`${f.name} ${f.code}`.includes(query.trim()));
 return <Modal isOpen={open} onClose={onClose} title="اختيار تركيبة لبدء التصنيع" subtitle="اختر مصدر التركيبة؛ حجم الطلبية ووزن القطعة تحددهما في الخطوة التالية." icon={Beaker} size="full" accent={{main:'var(--c-teal-600)'}}>
  <div className="production-formula-picker">
   <div className="production-source-tabs" role="tablist" aria-label="مصدر تركيبة التصنيع">
    <Button bare role="tab" ariaSelected={source==='formulas'} onClick={()=>setSource('formulas')}>من قسم التركيبات</Button>
    <Button bare role="tab" ariaSelected={source==='pricing'} onClick={()=>setSource('pricing')}>من التكلفة والتسعير — بالتشغيل</Button>
   </div>
   <TextField value={query} onChange={e=>setQuery(e.target.value)} placeholder="ابحث باسم التركيبة أو الكود" aria-label="بحث التركيبات الجاهزة"/>
   {busy?<p role="status">جارٍ تحميل التركيبات المسجلة…</p>:error?<div role="alert"><p>{error}</p><Button onClick={()=>setRevision(v=>v+1)}>إعادة المحاولة</Button></div>:!visible.length?<p>لا توجد تركيبات محفوظة مطابقة في هذا المصدر.</p>:<div className="production-formula-options">{visible.map(f=><button type="button" key={f.id} onClick={()=>onSelect(f)}><span className="production-choice-icon"><Beaker/></span><span><strong>{f.name}</strong><small>{f.code || 'الكود غير مسجل'} · {source==='pricing'?'محفوظة بالتشغيل والتسعير':'نسب وخامات التركيبة'}</small></span><span>اختيار</span></button>)}</div>}
  </div>
 </Modal>;
}
