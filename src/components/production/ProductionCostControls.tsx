'use client';
import React,{useEffect,useState} from 'react';
import {Users,Zap,Droplets,Truck,Building2,Ellipsis,Calculator,Coins} from 'lucide-react';
import {FormCard} from '@/design/primitives/Card';
import {PricingOutput} from '@/components/formula/PricingOutput';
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
 return <div className="production-pricing-unified">
 <FormCard accent="var(--c-amber-600)" title="مصاريف تشغيل الطلبية" subtitle="إجمالي كل مصروف لهذه الطلبية" icon={Coins}>
 <div className="production-pricing-fields">{OPERATING_COST_FIELDS.map(([key,label])=><Field label={label} icon={icons[key]} htmlFor={`production-${key}`} key={key}><div className="lab-box pps-lab-box production-pricing-input"><MeasureField id={`production-${key}`} badge="currency" value={costs[key]} onChange={value=>onChange({...costs,[key]:value})} readOnly={readOnly}/></div></Field>)}</div>
 <p className="execution-field-hint">مصاريف التشغيل تُضاف مرة واحدة للطلبية، وتُوزّع على عدد القطع.</p>
 </FormCard>
 <FormCard accent="var(--c-amber-600)" title="ملخص تكلفة الإنتاج" subtitle="الخامات والعبوات والتشغيل" icon={Calculator}>
 <div className="production-pricing-output-grid">{[['الخامات',rawCost],['التعبئة والتغليف',packagingCost],['إجمالي التشغيل',operating],['إجمالي تكلفة الطلبية',total],['تكلفة القطعة',outputQuantity>0?total/outputQuantity:0],...(batchQuantity && batchQuantity>0 && batchUnit ? [[`تكلفة ${batchUnit} من الخلطة`,total/batchQuantity]] : [])].map(([label,value],index)=><PricingOutput key={String(label)} label={String(label)} value={<MoneyAmount plain value={Number(value)}/>} icon={index===3?<Calculator size={20}/>:<Coins size={20}/>} tone={index===3?'deepAmber':'key'} big={index===3}/>)}</div>
 </FormCard></div>;
}
