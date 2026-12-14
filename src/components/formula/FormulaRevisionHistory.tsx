'use client';
import {readLocalFormulaRevisions} from '@/lib/formula-revisions';
import {getFormula} from '@/lib/formula-store';
import React,{useEffect,useState} from 'react';
import {History} from 'lucide-react';
import Modal from '@/design/primitives/overlay/Modal';
import {Button} from '@/design/primitives/Button';
import {StatCard} from '@/design/primitives/Card';
import {useFormat} from '@/lib/use-format';
import {MODULE_COLORS} from '@/config/sections';
interface Revision {id?:string;version:number;createdAt?:string;changeReason?:string;totalCost?:string;pricing?:Record<string,unknown>}
export default function FormulaRevisionHistory({id,pricing=false}:{id?:string;pricing?:boolean}){
 const [open,setOpen]=useState(false),[rows,setRows]=useState<Revision[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState('');const format=useFormat();
 useEffect(()=>{if(!open||!id)return;const controller=new AbortController();
 void(async()=>{setBusy(true);setError('');
 const local:Revision[]=pricing?[]:readLocalFormulaRevisions(id).map(row=>({id:`local-${row.id}`,version:row.version,createdAt:row.savedAt,changeReason:`نسخة محلية — ${row.note}`}));
 const current=pricing?undefined:getFormula(id);
 if(current)local.unshift({id:'local-current',version:current.currentVersion,createdAt:current.updatedAt,changeReason:'النسخة الحالية في المتصفح'});
 if(!/^[0-9a-f-]{36}$/i.test(id)){setRows(local);setBusy(false);return;}
 try{const response=await fetch(pricing?`/api/formula-pricing?history=1&formulaId=${encodeURIComponent(id)}`:`/api/formulas/${encodeURIComponent(id)}`,{signal:controller.signal});const json=await response.json();if(!response.ok||!json.success)throw new Error(json.error||'تعذر تحميل النسخ');if(!controller.signal.aborted)setRows(pricing?json.data.map((f:{currentVersion:number;updatedAt?:string;pricing?:Record<string,unknown>})=>({version:f.currentVersion,createdAt:f.updatedAt,pricing:f.pricing})):[...local,...(json.data.versions||[])]);}catch(e){if(!controller.signal.aborted){if(local.length)setRows(local);else setError(e instanceof Error?e.message:'تعذر التحميل');}}finally{if(!controller.signal.aborted)setBusy(false);}})();return()=>controller.abort();},[id,open,pricing]);
 const accent=MODULE_COLORS[pricing?'formula-lab':'formulas'];
 return <><Button type="button" variant="primary" disabled={!id} onClick={()=>setOpen(true)}><History size={18}/>نسخ التركيبة</Button>
 <Modal isOpen={open} onClose={()=>setOpen(false)} title={pricing?'نسخ التركيبة والتسعير':'نسخ التركيبة'} subtitle="كل حفظ جديد يحتفظ بنسخة؛ طلبيات التصنيع السابقة تظل مرتبطة بنسختها." icon={History} size="full" accent={{main:accent.main,light:accent.light,soft:accent.soft}}>
 {busy?<p role="status">جارٍ تحميل النسخ…</p>:error?<p role="alert">{error}</p>:!rows.length?<p>لا توجد نسخ مؤرشفة بعد. تظهر النسخ عند حفظ التركيبة في قاعدة البيانات.</p>:<div className="formula-revision-history">{rows.map((row,index)=><div className="formula-revision-entry" key={row.id||row.version}>
 <StatCard label="نسخة التركيبة" value={format.number(row.version,0)} icon={<History size={20}/>} subtitle={row.createdAt?format.dateTime(row.createdAt):undefined} index={index}/>
 {row.changeReason&&<p>{row.changeReason}</p>}
 {row.totalCost!=null&&<p>تكلفة الخامات المحفوظة: {format.money(Number(row.totalCost))}</p>}
 {row.pricing&&<dl>{Object.entries({labor:'العمالة',electricity:'الكهرباء',water:'المياه',transport:'النقل',overhead:'المصروفات العامة',other:'أخرى',packaging:'التعبئة',sellPrice:'سعر البيع'}).map(([key,label])=>row.pricing?.[key]!=null&&<div key={key}><dt>{label}</dt><dd>{format.money(Number(row.pricing[key]))}</dd></div>)}</dl>}
 </div>)}</div>}
 </Modal></>;
}
