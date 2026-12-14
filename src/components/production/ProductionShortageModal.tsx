'use client';
import React,{useState} from 'react';
import { Printer, AlertTriangle, Download, FileSpreadsheet } from 'lucide-react';
import Modal from '@/design/primitives/overlay/Modal';
import { Button } from '@/design/primitives/Button';
import { THead, TBody, TR, TH, TD } from '@/design/primitives/Table';
import { ProdTable } from './production-ui';
import type { ProdLine } from './production-ui';
import {createShortagePdf} from '@/lib/shortage-pdf';
import {useFormat} from '@/lib/use-format';

export default function ProductionShortageModal({open,onClose,lines,title,quantity}:{open:boolean;onClose:()=>void;lines:ProdLine[];title:string;quantity:string}) {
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
