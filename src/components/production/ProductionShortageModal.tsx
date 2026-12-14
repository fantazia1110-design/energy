'use client';
import React,{useState} from 'react';
import { Printer, AlertTriangle } from 'lucide-react';
import Modal from '@/design/primitives/overlay/Modal';
import { Button } from '@/design/primitives/Button';
import { THead, TBody, TR, TH, TD } from '@/design/primitives/Table';
import { ProdTable } from './production-ui';
import type { ProdLine } from './production-ui';
import {useFormat} from '@/lib/use-format';

export default function ProductionShortageModal({open,onClose,lines,title,quantity}:{open:boolean;onClose:()=>void;lines:ProdLine[];title:string;quantity:string}) {
  const format=useFormat();
  const [printError,setPrintError]=useState('');
  const compactQuantity=(value:string|number|undefined)=>{const n=Number(value??0);const places=Math.min(format.numberFormat.decimals,Math.max(0,(String(Math.round(n*1e6)/1e6).split('.')[1]||'').length));return format.number(n,places);};
  const rows=lines.filter(line=>Number(line.requiredQty)>Number(line.available));
  const values=(line:ProdLine)=>[line.name,line.kind==='packaging'?'تغليف':'خامة',compactQuantity(line.requiredQty),compactQuantity(line.available),compactQuantity(Math.max(0,Number(line.requiredQty)-Number(line.available))),line.unit || '—'];
  const headings=['الصنف','النوع','المطلوب','المتاح','الناقص','الوحدة'];
  const print=()=>{
    setPrintError('');
    const source=document.querySelector('.production-shortage-modal');
    const typography=getComputedStyle(source||document.body);
    const sourceHead=source?.querySelector('th');
    const headingStyle=getComputedStyle(sourceHead||document.body);
    // A same-origin print frame avoids popup blockers in embedded previews.
    document.querySelector('iframe[data-production-shortage-print]')?.remove();
    const frame=document.createElement('iframe');
    frame.setAttribute('data-production-shortage-print','true');
    frame.setAttribute('title','طباعة بيان نواقص التصنيع');
    frame.setAttribute('aria-hidden','true');
    Object.assign(frame.style,{position:'fixed',insetInlineStart:'-10000px',top:'0',width:'1100px',height:'800px',border:'0',pointerEvents:'none'});
    document.body.append(frame);
    const popup=frame.contentWindow;
    const doc=frame.contentDocument;
    if(!popup||!doc){frame.remove();setPrintError('تعذر تجهيز البيان للطباعة. أعد المحاولة.');return;}
    doc.open();doc.write('<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>');doc.close();
    doc.title=title;
    const base=doc.createElement('base');base.href=document.baseURI;doc.head.append(base);
    doc.documentElement.dir='rtl';doc.documentElement.lang='ar';
    const style=doc.createElement('style');style.textContent='body{font-family:inherit;padding:24px;color:black}table{border-collapse:collapse;width:100%}td,th{border:1px solid silver;padding:12px;text-align:right}th{background:firebrick;color:white;font-weight:800;text-align:center;height:44px}h1{font-size:inherit;color:firebrick}td:nth-child(5){color:firebrick;background:mistyrose;font-weight:bold}td:not(:first-child){text-align:center;font-variant-numeric:tabular-nums}body{font-weight:800}button{font:inherit;cursor:pointer;padding:12px 20px;border:0;border-radius:8px;color:white;background:firebrick;margin-bottom:20px}@media print{.print-tools{display:none!important}thead{display:table-header-group}tr{break-inside:avoid}body{padding:0;print-color-adjust:exact;-webkit-print-color-adjust:exact}}@page{size:A4 landscape;margin:12mm}';doc.head.append(style);
    doc.documentElement.style.fontFamily=typography.fontFamily;
    doc.body.style.fontSize=getComputedStyle(source?.querySelector('td')||source||document.body).fontSize;
    const printType=doc.createElement('style');printType.textContent=`th{font-size:${headingStyle.fontSize};font-weight:${headingStyle.fontWeight}}`;doc.head.append(printType);
    // Keep the program's locally hosted fonts in the separate print document.
    for(const sheet of document.styleSheets){try{const fontRules=[...sheet.cssRules].filter(rule=>rule.type===CSSRule.FONT_FACE_RULE).map(rule=>rule.cssText);if(fontRules.length){const fonts=doc.createElement('style');fonts.textContent=fontRules.join('\n');doc.head.append(fonts);}}catch{/* Cross-origin styles cannot be inspected. */}}
    const heading=doc.createElement('h1');heading.textContent=title;doc.body.append(heading);
    const subtitle=doc.createElement('p');subtitle.textContent=`الكمية المطلوبة للطلبية: ${compactQuantity(quantity)} — ${format.date(new Date())}`;doc.body.append(subtitle);
    const table=doc.createElement('table');const header=table.createTHead().insertRow();headings.forEach(label=>{const cell=doc.createElement('th');cell.textContent=label;header.append(cell);});
    const body=table.createTBody();rows.forEach(line=>{const row=body.insertRow();values(line).forEach(value=>{row.insertCell().textContent=value;});});doc.body.append(table);
    void (async()=>{
      try{
        await doc.fonts.load(`${typography.fontSize} ${typography.fontFamily}`);
        await doc.fonts.ready;
        await new Promise<void>(resolve=>popup.requestAnimationFrame(()=>popup.requestAnimationFrame(()=>resolve())));
        const previousTitle=document.title;
        document.title=title;
        popup.addEventListener('afterprint',()=>{document.title=previousTitle;frame.remove();},{once:true});
        popup.focus();popup.print();
        document.title=previousTitle;
      }catch{frame.remove();setPrintError('تعذر فتح حوار الطباعة. جرّب فتح التطبيق مباشرة خارج المعاينة المضمّنة ثم أعد المحاولة.');}
    })();
  };
  return <Modal isOpen={open} onClose={onClose} title={title} icon={AlertTriangle} size="full" className="production-shortage-modal" accent={{main:'var(--c-red-600)',light:'var(--c-red-400)',soft:'var(--c-red-50)'}}>
    <div className="production-shortage-summary"><strong>الكمية المطلوبة للطلبية: {compactQuantity(quantity)}</strong><p>لا يمكن بدء التصنيع قبل توفير النواقص التالية. «الناقص» هو الفرق بين المطلوب والمتاح في المخزن.</p></div>
    <ProdTable minWidth={650} label={title}><THead><TR>{headings.map(label=><TH scope="col" key={label}>{label}</TH>)}</TR></THead><TBody>{rows.map(line=><TR key={`${line.kind}-${line.id}`}>{values(line).map((value,index)=><TD key={index}><span className={index===4?'production-shortage-value':undefined} dir={index>1&&index<5?'ltr':undefined}>{value}</span></TD>)}</TR>)}</TBody></ProdTable>
    {printError&&<p role="alert">{printError}</p>}
    <Button type="button" variant="primary" className="production-shortage-print" onClick={print}><Printer size={16}/>طباعة بيان النواقص</Button>
  </Modal>;
}
