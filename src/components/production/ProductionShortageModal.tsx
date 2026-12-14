'use client';
import React,{useState} from 'react';
import { Printer, AlertTriangle } from 'lucide-react';
import Modal from '@/design/primitives/overlay/Modal';
import { Button } from '@/design/primitives/Button';
import { THead, TBody, TR, TH, TD } from '@/design/primitives/Table';
import { ProdTable } from './production-ui';
import type { ProdLine } from './production-ui';
import {downloadShortagePdf} from '@/lib/shortage-pdf';
import {useFormat} from '@/lib/use-format';

export default function ProductionShortageModal({open,onClose,lines,title,quantity}:{open:boolean;onClose:()=>void;lines:ProdLine[];title:string;quantity:string}) {
  const format=useFormat();
  const [printError,setPrintError]=useState('');
  const [exporting,setExporting]=useState(false);
  const [exported,setExported]=useState(false);
  const compactQuantity=(value:string|number|undefined)=>{const n=Number(value??0);const places=Math.min(format.numberFormat.decimals,Math.max(0,(String(Math.round(n*1e6)/1e6).split('.')[1]||'').length));return format.number(n,places);};
  const rows=lines.filter(line=>Number(line.requiredQty)>Number(line.available));
  const values=(line:ProdLine)=>[line.name,line.kind==='packaging'?'تغليف':'خامة',compactQuantity(line.requiredQty),compactQuantity(line.available),compactQuantity(Math.max(0,Number(line.requiredQty)-Number(line.available))),line.unit || '—'];
  const headings=['الصنف','النوع','المطلوب','المتاح','الناقص','الوحدة'];
  const print=async()=>{
    if(exporting)return;
    setPrintError('');setExported(false);setExporting(true);
    try{
      const source=document.querySelector('.production-shortage-modal');
      await downloadShortagePdf({title,subtitle:`الكمية المطلوبة للطلبية: ${compactQuantity(quantity)} — ${format.date(new Date())}`,headings,rows:rows.map(values),fontFamily:getComputedStyle(source||document.body).fontFamily});
      setExported(true);
    }catch(error){setPrintError(error instanceof Error?error.message:'تعذر تجهيز البيان. أعد المحاولة.');}
    finally{setExporting(false);}
  };
  return <Modal isOpen={open} onClose={onClose} title={title} icon={AlertTriangle} size="full" className="production-shortage-modal" accent={{main:'var(--c-red-600)',light:'var(--c-red-400)',soft:'var(--c-red-50)'}}>
    <div className="production-shortage-summary"><strong>الكمية المطلوبة للطلبية: {compactQuantity(quantity)}</strong><p>لا يمكن بدء التصنيع قبل توفير النواقص التالية. «الناقص» هو الفرق بين المطلوب والمتاح في المخزن.</p></div>
    <ProdTable minWidth={650} label={title}><THead><TR>{headings.map(label=><TH scope="col" key={label}>{label}</TH>)}</TR></THead><TBody>{rows.map(line=><TR key={`${line.kind}-${line.id}`}>{values(line).map((value,index)=><TD key={index}><span className={index===4?'production-shortage-value':undefined} dir={index>1&&index<5?'ltr':undefined}>{value}</span></TD>)}</TR>)}</TBody></ProdTable>
    {printError&&<p role="alert">{printError}</p>}
    {exported&&<p role="status">تم تجهيز ملف production-shortages.pdf للتنزيل. افتحه واختر «طباعة» من قارئ PDF.</p>}
    <Button type="button" variant="primary" className="production-shortage-print" disabled={exporting} onClick={()=>void print()}><Printer size={16}/>{exporting?'جارٍ تجهيز البيان…':'تحميل بيان النواقص PDF للطباعة'}</Button>
  </Modal>;
}
