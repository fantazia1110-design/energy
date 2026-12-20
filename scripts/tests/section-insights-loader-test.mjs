import assert from 'node:assert/strict';
import { loadSectionInsightsSources, loadSectionLabMaterials } from '../../src/lib/section-insights-loader.mjs';
function fetcher(overrides={}) { return async (url, options) => {
  const u=new URL(url,'http://example.test'); assert.equal(u.searchParams.get('section'),'cosmetics'); assert.equal(options.cache,'no-store');
  const kind=u.pathname.split('/').pop(), page=Number(u.searchParams.get('page')||1);
  if (overrides.network===kind) throw Error('network');
  if (overrides.http===kind) return {ok:false};
  let data=kind==='summary' && u.pathname.includes('/reports/') ? {stats:{netSales:0,grossProfit:0,profitMargin:0,totalInvoices:0,totalUnitsSold:0},salesData:[],topProducts:[]} : [];
  let total=0;
  if (overrides.multi===kind) {
    total=1205; const start=(page-1)*500;
    data=Array.from({length:Math.min(500,total-start)},(_,i)=>({id:`${kind}-${start+i}`}));
    if(overrides.duplicate && page===2) data[0].id=`${kind}-0`;
    if(overrides.short && page===2) data.pop();
    if(overrides.changed && page===2) total=1206;
  }
  if (overrides.invalid===kind) data=null;
  if (overrides.incomplete===kind) total=2;
  if (overrides.tooMany===kind) { total=6001; const start=(page-1)*500; data=Array.from({length:Math.min(500,total-start)},(_,i)=>({id:`${kind}-${start+i}`})); }
  return {ok:true,json:async()=>({success:true,data,summary:{totalAmount:0},pagination:{total,page,limit:500}})};
}; }
let labCalls=0;
const lab=await loadSectionLabMaterials('cosmetics',{fetcher:async(...args)=>{labCalls++; assert(new URL(args[0],'http://example.test').pathname.endsWith('/raw-materials'));return fetcher({multi:'raw-materials'})(...args)}});
assert.equal(lab.length,1205);assert.equal(labCalls,3);
await assert.rejects(loadSectionLabMaterials('other',{fetcher:fetcher()}),/INVALID_SECTION/);
await assert.rejects(loadSectionLabMaterials('cosmetics',{fetcher:fetcher({multi:'raw-materials',duplicate:true})}),/INSIGHTS_INCOMPLETE/);
assert.equal((await loadSectionLabMaterials('cosmetics',{fetcher:fetcher({tooMany:'raw-materials'})})).length,6001);
const labAbort=new AbortController();labAbort.abort();
await assert.rejects(loadSectionLabMaterials('cosmetics',{signal:labAbort.signal,fetcher:async(_url,{signal})=>{assert(signal.aborted);throw Error('aborted')}}),/aborted/);
const result=await loadSectionInsightsSources('cosmetics',{fetcher:fetcher()});
assert.equal(Object.keys(result).length,7);
const multi=await loadSectionInsightsSources('cosmetics',{fetcher:fetcher({multi:'products'})});
assert.equal(multi.products.data.length,1205);assert.equal(multi.products.data[1204].id,'products-1204');
await assert.rejects(loadSectionInsightsSources('cosmetics',{fetcher:fetcher({network:'debts'})}),/network/);
await assert.rejects(loadSectionInsightsSources('cosmetics',{fetcher:fetcher({http:'products'})}),/INSIGHTS_UNAVAILABLE/);
await assert.rejects(loadSectionInsightsSources('cosmetics',{fetcher:fetcher({invalid:'raw-materials'})}),/INSIGHTS_INVALID/);
await assert.rejects(loadSectionInsightsSources('cosmetics',{fetcher:fetcher({incomplete:'products'})}),/INSIGHTS_INCOMPLETE/);
for(const failure of ['duplicate','short','changed']) await assert.rejects(loadSectionInsightsSources('cosmetics',{fetcher:fetcher({multi:'products',[failure]:true})}),/INSIGHTS_INCOMPLETE/);
assert.equal((await loadSectionInsightsSources('cosmetics',{fetcher:fetcher({tooMany:'products'})})).products.data.length,6001);
const badMetric=async (url, options)=>{const response=await fetcher()(url,options);const body=await response.json(); if(url.includes('/reports/summary')) body.data.stats.netSales = null; return {ok:true,json:async()=>body};};
await assert.rejects(loadSectionInsightsSources('cosmetics',{fetcher:badMetric}),/INSIGHTS_INVALID/);
await assert.rejects(loadSectionInsightsSources('invalid',{fetcher:fetcher()}),/INVALID_SECTION/);
console.log('Section metrics pagination, failure, duplicate, changed and incomplete data checks passed');
