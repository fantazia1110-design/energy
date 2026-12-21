'use client';
import React,{useEffect,useState} from 'react';
import PageHeader from '@/components/shell/PageHeader';
import {Factory} from 'lucide-react';
import {type Formula} from '@/lib/formula-store';
import {MoneyAmount} from '@/design/primitives/Text';
import {sectionHref} from '@/lib/section-api';
import {Button,ButtonLink} from '@/design/primitives/Button';
import {THead,TBody,TR,TH,TD} from '@/design/primitives/Table';
import {ProdTable} from '@/components/production/production-ui';
import type {SectionId} from '@/config/sections';

export default function SavedOperatingFormulasView({sectionId,navigation,onOpen}:{sectionId?:SectionId;navigation:React.ReactNode;onOpen:(formula:Formula)=>void}) {
 const [formulas,setFormulas]=useState<Formula[]>([]);
 const [error,setError]=useState('');
 useEffect(()=>{let alive=true;const refresh=()=>{void fetch(`/api/formula-pricing${sectionId?`?section=${sectionId}`:''}`,{cache:'no-store'}).then(r=>r.json()).then(json=>{if(!alive)return;if(!json.success)throw new Error(json.error);setFormulas(json.data);setError('');}).catch(e=>{if(alive)setError(e instanceof Error?e.message:'تعذر التحميل');});};refresh();window.addEventListener('bravo:formulas-changed',refresh);return()=>{alive=false;window.removeEventListener('bravo:formulas-changed',refresh);};},[sectionId]);
 return <div className="prod-shell"><PageHeader title="التركيبات المحفوظة بالتشغيل" subtitle="نسب الخامات وإعدادات التشغيل والتسعير المحفوظة" icon={<Factory/>}/>{navigation}
 <p role="note" className="saved-op-note">هذه التركيبات وإعدادات تشغيلها محفوظة في قاعدة البيانات، وليست أوامر تصنيع أو أرصدة مخزون. عند فتح تركيبة، حدّد حجم طلبية جديدًا؛ مبالغ التشغيل المحفوظة تحتاج مراجعتك حسب الطلبية.</p>
 {error && <p role="alert" className="saved-op-error">{error}</p>}
 {formulas.length ? <ProdTable label="التركيبات المحفوظة بالتشغيل" minWidth={760}><THead><TR><TH>التركيبة</TH><TH>الخامات</TH><TH>العمالة</TH><TH>الكهرباء</TH><TH>المياه</TH><TH>النقل</TH><TH>المصاريف العامة</TH><TH>أخرى</TH><TH>التعديل</TH></TR></THead><TBody>{formulas.map(f=><TR key={f.id}><TD>{f.name}</TD><TD>{f.ingredients.length}</TD>{(['labor','electricity','water','transport','overhead','other'] as const).map(key=><TD key={key}>{f.pricing?.[key] == null ? 'غير مسجل' : <MoneyAmount value={Number(f.pricing[key])}/>}</TD>)}<TD><span className="saved-op-actions"><Button onClick={()=>onOpen(f)}>فتح ومراجعة</Button><ButtonLink variant="outline" href={`${sectionId?sectionHref(sectionId,''):''}/production/new?formulaId=${encodeURIComponent(f.id)}`}>تجهيز طلبية تصنيع</ButtonLink></span></TD></TR>)}</TBody></ProdTable> : <p className="saved-op-empty">لا توجد تركيبات محفوظة بالتشغيل لهذا القسم.</p>}
 </div>;
}
