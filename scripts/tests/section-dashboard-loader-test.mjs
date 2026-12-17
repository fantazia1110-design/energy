import assert from 'node:assert/strict';
import { loadSectionDashboard } from '../../src/lib/section-dashboard-loader.mjs';

for (const section of ['detergents','cosmetics','perfumes']) {
  const calls=[];
  const result=await loadSectionDashboard(section,{fetcher:async (url,options)=>{
    calls.push({url,options}); return {ok:true,json:async()=>({success:true,data:[{section}],pagination:{total:25}})};
  }});
  assert.equal(result.ok,true); assert.equal(calls.length,5);
  for(const {url,options} of calls){const parsed=new URL(url,'http://example.test');assert.equal(parsed.searchParams.get('section'),section);assert.equal(options.cache,'no-store');}
  for(const rows of Object.values(result.data)) assert.equal(rows[0].section,section);
  for(const total of Object.values(result.totals)) assert.equal(total,25);
}
await assert.rejects(loadSectionDashboard('other'),/INVALID_SECTION/);
const failure=await loadSectionDashboard('detergents',{fetcher:async url=>{
  if(url.startsWith('/api/products?')) return {ok:false};
  if(url.startsWith('/api/formulas?')) return {ok:true,json:async()=>({success:true,data:{}})};
  if(url.startsWith('/api/suppliers?')) throw Error('network error');
  return {ok:true,json:async()=>({success:true,data:[],pagination:{total:0}})};
}});
assert.equal(failure.ok,false);assert.deepEqual(failure.failures,['التركيبات','المنتجات','الموردين']);
const invalid=await loadSectionDashboard('cosmetics',{fetcher:async()=>({ok:true,json:async()=>({success:false,data:[]})})});
assert.equal(invalid.ok,false);assert.equal(invalid.failures.length,5);
const missingTotal=await loadSectionDashboard('detergents',{fetcher:async()=>({ok:true,json:async()=>({success:true,data:[]})})});
assert.equal(missingTotal.ok,false);assert.equal(missingTotal.failures.length,5);
const badTotal=await loadSectionDashboard('detergents',{fetcher:async()=>({ok:true,json:async()=>({success:true,data:[{id:'1'}],pagination:{total:0}})})});
assert.equal(badTotal.ok,false);assert.equal(badTotal.failures.length,5);
const abort=new AbortController();abort.abort();
await assert.rejects(loadSectionDashboard('perfumes',{signal:abort.signal,fetcher:async()=>{throw Error('aborted')}}),/aborted/);
console.log('Section dashboard requests, errors, section parameters and cancellation passed');
