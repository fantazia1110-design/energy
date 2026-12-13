'use client';
import React,{useState} from 'react';
import {ChevronDown,Info} from 'lucide-react';
import {Button} from '@/design/primitives/Button';
import {Img} from '@/design/primitives/Image';
import type {ProductionFormulaChoice} from './ProductionFormulaPicker';
function text(v:unknown):string {if(v==null)return '';if(typeof v==='object')return String((v as {ar?:string;en?:string}).ar||(v as {en?:string}).en||'');return String(v);}
const labels:Record<string,string>={description:'الوصف',categoryName:'الفئة',targetPh:'درجة الحموضة',targetViscosity:'اللزوجة',notes:'ملاحظات',safetyInstructions:'تعليمات السلامة',storageInstructions:'تعليمات التخزين',packagingInstructions:'تعليمات التعبئة',currentVersion:'الإصدار',};
export default function ProductionFormulaDetails({formula}:{formula:ProductionFormulaChoice}){
 const [open,setOpen]=useState(false),[data,setData]=useState<Record<string,unknown>|null>(formula.snapshot||null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const toggle=async()=>{setOpen(!open);if(open||data||busy)return;setBusy(true);setError('');try{const response=await fetch(`/api/formulas/${encodeURIComponent(formula.id)}`,{cache:'no-store'});const json=await response.json();if(!response.ok||!json.success)throw new Error(json.error||'تعذر تحميل التفاصيل');setData(json.data);}catch(e){setError(e instanceof Error?e.message:'تعذر تحميل التفاصيل');}finally{setBusy(false);}};
 const images=[...new Set([formula.image,...(Array.isArray(data?.images)?data.images:[])].filter((v):v is string=>typeof v==='string'&&!!v))];
 return <div className="production-choice-details"><Button bare type="button" ariaExpanded={open} onClick={()=>void toggle()}><Info size={17}/>{open?'إخفاء التفاصيل':'الصور وبيانات التركيبة'}<ChevronDown size={17}/></Button>{open&&<div className="production-choice-detail-body">
 {busy?<p role="status">جارٍ تحميل التفاصيل…</p>:error?<div role="alert"><p>{error}</p><Button onClick={()=>void toggle()}>إغلاق وإعادة المحاولة</Button></div>:<>
 {images.length>0&&<div className="production-choice-gallery">{images.map(src=><Img key={src} src={src} alt={formula.name} loading="lazy"/>)}</div>}
 {!images.length&&<p>لا توجد صورة محفوظة لهذه التركيبة.</p>}
 <dl className="production-formula-stat-grid">{Object.entries(labels).map(([key,label])=>text(key==='categoryName'?(data?.categoryName||data?.category):data?.[key])?<div key={key}><dt>{label}</dt><dd>{text(key==='categoryName'?(data?.categoryName||data?.category):data?.[key])}</dd></div>:null)}</dl>

 </>}
 </div>}</div>;
}
