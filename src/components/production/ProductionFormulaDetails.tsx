'use client';
import React,{useState} from 'react';
import {ChevronDown,Info,Hash,Layers,CheckCircle,Tags,GitBranch} from 'lucide-react';
import {Button} from '@/design/primitives/Button';
import {StatCard} from '@/design/primitives/Card';
import {useFormat} from '@/lib/use-format';
import {Img} from '@/design/primitives/Image';
import type {ProductionFormulaChoice} from './ProductionFormulaPicker';
function text(v:unknown):string {if(v==null)return '';if(typeof v==='object')return String((v as {ar?:string;en?:string}).ar||(v as {en?:string}).en||'');return String(v);}
export default function ProductionFormulaDetails({formula}:{formula:ProductionFormulaChoice}){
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
  {label:'الإصدار',value:data?.currentVersion!=null?format.number(Number(data.currentVersion),0):'—',icon:<GitBranch size={20}/>},
 ].map((stat,index)=><StatCard key={stat.label} label={stat.label} value={stat.value} icon={stat.icon} index={index}/>)}
 </div>

 </>}
 </div>}</div>;
}
