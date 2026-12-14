'use client';
import React,{useEffect,useState} from 'react';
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
 return <div className="production-cost-controls"><div className="production-operating-fields grid">{OPERATING_COST_FIELDS.map(([key,label])=><Field label={label} htmlFor={`production-${key}`} key={key}><MeasureField id={`production-${key}`} badge="currency" value={costs[key]} onChange={value=>onChange({...costs,[key]:value})} readOnly={readOnly}/></Field>)}</div>
 <dl className="production-cost-summary">{[['الخامات',rawCost],['التعبئة والتغليف',packagingCost],['التشغيل',operating],['إجمالي تكلفة الطلبية',total],['تكلفة وحدة المنتج',outputQuantity>0?total/outputQuantity:0],...(batchQuantity && batchQuantity>0 && batchUnit ? [[`تكلفة ${batchUnit} من الخلطة`,total/batchQuantity]] : [])].map(([label,value])=><div key={String(label)}><dt>{label}</dt><dd><MoneyAmount value={Number(value)}/></dd></div>)}</dl>
 <p className="execution-field-hint">تكاليف التشغيل مبالغ إجمالية لهذا الأمر، تُضاف مرة واحدة للخامات والتغليف. تكلفة الوحدة تُحسب على عدد وحدات المنتج المكافئة، وليست لكل لتر أو كجم.</p></div>;
}
