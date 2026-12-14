'use client';
import React,{useMemo,useState} from 'react';
import ProductPricingSection from '@/components/formula/ProductPricingSection';
import ProductionCostControls from './ProductionCostControls';
import {OPERATING_COST_FIELDS,type OperatingCosts} from '@/lib/production-costs';
import {moduleCssVars} from '@/config/sections';
import type {ProdLine} from './production-ui';

const unchanged=()=>{};
/** Adapt real manufacturing quantities and costs into the canonical pricing screen. */
export default function ProductionOrderPricing({name,lines,pieces,pieceSize,pieceUnit,batchSize,batchUnit,costs,onCosts,sellPrice,onSellPrice}:{name:string;lines:(ProdLine&{pricingGrams?:string|null})[];pieces:number;pieceSize:string;pieceUnit:string;batchSize:string;batchUnit:string;costs:OperatingCosts;onCosts:(costs:OperatingCosts)=>void;sellPrice:string;onSellPrice:(price:string)=>void}){
 const [targetProfit,setTargetProfit]=useState(0);
 const raw=lines.filter(line=>line.kind==='raw_material');
 const rawCost=raw.reduce((sum,line)=>sum+Number(line.cost||0),0);
 const packaging=lines.filter(line=>line.kind==='packaging');
 const packagingCost=packaging.reduce((sum,line)=>sum+Number(line.cost||0),0);
 const materials=useMemo(()=>lines.filter(line=>line.kind==='raw_material').map(line=>{
  const grams=Number(line.pricingGrams||0),cost=Number(line.cost||0);
  return {id:line.id,name:line.name,grams,pct:Number(line.percentage||0),pricePerKg:grams>0?cost/grams*1000:0,cost};
 }),[lines]);
 const massUnavailable=raw.some(line=>line.pricingGrams==null);
 const totalGrams=materials.reduce((sum,line)=>sum+line.grams,0);
 // The source component reports mass in the same unit as the piece. Derive its exact
 // mass-per-unit from the already converted full production amount, including density.
 const amount=Number(pieceSize)*pieces;
 const unitGrams=!massUnavailable&&amount>0?totalGrams/amount:0;
 const operatingDetails=useMemo(()=>[
  ...lines.filter(line=>line.kind==='packaging').map(line=>({id:`packaging-${line.id}`,name:line.name,category:'packaging',categoryLabel:'التعبئة والتغليف',mode:'amount' as const,value:String(line.cost||0),amount:Number(line.cost||0),kind:'variable' as const,kindLabel:'متغير',color:'var(--sc)',deep:'var(--sc)'})),
  ...OPERATING_COST_FIELDS.map(([key,label])=>({id:key,name:label,category:key==='laborCost'?'labor':key==='electricityCost'?'electricity':key==='waterCost'?'water':key==='transportCost'?'transport':key==='overheadCost'?'overhead':'other',categoryLabel:label,mode:'amount' as const,value:costs[key],amount:Number(costs[key]||0),kind:'variable' as const,kindLabel:'متغير',color:'var(--sc)',deep:'var(--sc)'})),
 ],[lines,costs]);
 return <div className="production-canonical-pricing production-pricing-unified" data-section="formula-lab" style={moduleCssVars('production')}>
  <ProductionCostControls costs={costs} onChange={onCosts} rawCost={rawCost} packagingCost={packagingCost} outputQuantity={pieces} showSummary={false}/>
  {massUnavailable&&<p role="alert">يلزم استكمال وحدات وكثافات الخامات لعرض تفاصيل الأوزان وتسعير الكيلوجرام بدقة.</p>}
  <ProductPricingSection sectionAccent="var(--production-section-accent)" name={name} onName={unchanged} weight={pieceSize} onWeight={unchanged} weightUnit={pieceUnit} onWeightUnit={unchanged} unitOptions={[{value:pieceUnit,label:pieceUnit}]} unitGrams={unitGrams} pieces={String(pieces)} pcsIssue={pieces>0?null:'value'} materialsIssue={massUnavailable?raw.filter(line=>line.pricingGrams==null).map(line=>line.name):null} onPieces={unchanged} batchSize={batchSize} onBatchSize={unchanged} batchUnit={batchUnit} onBatchUnit={unchanged} autoPieces onToggleAuto={unchanged} sellPrice={sellPrice} onSellPrice={onSellPrice} targetProfit={targetProfit} onTargetProfit={setTargetProfit} materials={materials} operatingDetails={operatingDetails} hideIdentityFields formulaMeta={{name}}/>
 </div>;
}
