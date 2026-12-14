'use client';
import React,{useEffect,useState} from 'react';
import {Users,Zap,Droplets,Truck,Building2,Ellipsis,Calculator,Coins} from 'lucide-react';
import Select from '@/design/primitives/field/Select';
import {Field} from '@/design/primitives/field/Field';
import MeasureField from '@/design/primitives/field/MeasureField';
import {MoneyAmount} from '@/design/primitives/Text';
import {OPERATING_COST_FIELDS,type OperatingCosts} from '@/lib/production-costs';

export function ProductionQuantityUnit({value,onChange,requiredSelection=false,label="وحدة كمية التصنيع",error}:{value:string;onChange:(value:string)=>void;requiredSelection?:boolean;label?:string;error?:string}) {
 const [units,setUnits]=useState<Array<{id:string;symbol:string;type:string}>>([]);
 useEffect(()=>{let alive=true;void fetch('/api/units',{cache:'no-store'}).then(res=>res.json()).then(json=>{if(alive&&json.success)setUnits(json.data.filter((unit:{type:string})=>['weight','volume'].includes(unit.type)));}).catch(()=>{});return()=>{alive=false};},[]);
 return <Field label={label} error={error} required={requiredSelection}><Select ariaLabel={label} value={value} onChange={onChange} options={[...(!requiredSelection ? [{value:'',label:'وحدة منتج'}] : []),...units.map(unit=>({value:unit.id,label:unit.symbol}))]} placeholder="اختر الوحدة"/></Field>;
}
export default function ProductionCostControls({costs,onChange,rawCost,packagingCost,outputQuantity,batchQuantity,batchUnit,readOnly=false}:{costs:OperatingCosts;onChange:(costs:OperatingCosts)=>void;rawCost:number;packagingCost:number;outputQuantity:number;batchQuantity?:number;batchUnit?:string;readOnly?:boolean}) {
 const operating=OPERATING_COST_FIELDS.reduce((sum,[key])=>sum+(Number(costs[key])||0),0),total=rawCost+packagingCost+operating;
 const icons={laborCost:Users,electricityCost:Zap,waterCost:Droplets,transportCost:Truck,overheadCost:Building2,otherCosts:Ellipsis};
 return <section className="production-cost-controls" aria-label="تكاليف التشغيل وملخص التكلفة">
 <header className="production-pricing-section-head"><span className="production-pricing-section-icon"><Coins size={22}/></span><div><h3>مصاريف تشغيل الطلبية</h3><p>أدخل إجمالي كل مصروف لهذه الطلبية.</p></div></header>
 <div className="production-operating-fields grid">{OPERATING_COST_FIELDS.map(([key,label])=><Field label={label} icon={icons[key]} htmlFor={`production-${key}`} key={key}><MeasureField id={`production-${key}`} badge="currency" value={costs[key]} onChange={value=>onChange({...costs,[key]:value})} readOnly={readOnly}/></Field>)}</div>
 <header className="production-pricing-section-head"><span className="production-pricing-section-icon"><Calculator size={22}/></span><div><h3>ملخص تكلفة الإنتاج</h3><p>الخامات + العبوات + مصاريف التشغيل</p></div></header>
 <dl className="production-cost-summary">{[['الخامات',rawCost],['التعبئة والتغليف',packagingCost],['إجمالي التشغيل',operating],['إجمالي تكلفة الطلبية',total],['تكلفة القطعة',outputQuantity>0?total/outputQuantity:0],...(batchQuantity && batchQuantity>0 && batchUnit ? [[`تكلفة ${batchUnit} من الخلطة`,total/batchQuantity]] : [])].map(([label,value],index)=><div key={String(label)} data-total={index===3?'true':undefined}><dt>{label}</dt><dd><MoneyAmount plain value={Number(value)}/></dd></div>)}</dl>
 <p className="execution-field-hint production-cost-note">مصاريف التشغيل تُضاف مرة واحدة للطلبية، وتُوزّع على عدد القطع عند حساب تكلفة القطعة.</p></section>;
}
