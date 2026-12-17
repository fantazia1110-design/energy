import assert from 'node:assert/strict';
import { loadSectionTrade } from '../../src/lib/section-trade-loader.mjs';
for (const section of ['detergents','cosmetics','perfumes']) for (const tab of ['customers','sales','invoices']) {
  let seen;
  const result=await loadSectionTrade(section,tab,{fetcher:async (url,options)=>{
    seen={url,options};return {ok:true,json:async()=>({success:true,data:[{id:`${section}-${tab}`}],pagination:{page:1,limit:20,total:1,totalPages:1}})};
  }});
  const url=new URL(seen.url,'http://example.test');
  assert.equal(url.pathname,tab==='customers'?'/api/customers':'/api/invoices');
  assert.equal(url.searchParams.get('section'),section);assert.equal(url.searchParams.get('limit'),'20');
  assert.equal(url.searchParams.get('page'),'1');assert.equal(seen.options.cache,'no-store');assert.equal(result.rows[0].id,`${section}-${tab}`);assert.equal(result.total,1);
}
const second=await loadSectionTrade('detergents','sales',{page:2,fetcher:async url=>{assert.equal(new URL(url,'http://example.test').searchParams.get('page'),'2');return {ok:true,json:async()=>({success:true,data:[{id:'2'}],pagination:{page:2,limit:20,total:21,totalPages:2}})}}});
assert.equal(second.rows[0].id,'2');
await assert.rejects(loadSectionTrade('detergents','sales',{page:0}),/INVALID_REQUEST/);
await assert.rejects(loadSectionTrade('detergents','sales',{fetcher:async()=>({ok:true,json:async()=>({success:true,data:[],pagination:{total:1,page:2,limit:20,totalPages:1}})})}),/INVALID_RESPONSE/);
await assert.rejects(loadSectionTrade('unknown','sales'),/INVALID_REQUEST/);
await assert.rejects(loadSectionTrade('detergents','other'),/INVALID_REQUEST/);
await assert.rejects(loadSectionTrade('cosmetics','invoices',{fetcher:async()=>({ok:false})}),/REQUEST_FAILED/);
await assert.rejects(loadSectionTrade('perfumes','customers',{fetcher:async()=>({ok:true,json:async()=>({success:true,data:null})})}),/INVALID_RESPONSE/);
await assert.rejects(loadSectionTrade('detergents','sales',{fetcher:async()=>{throw new Error('network')}}),/network/);
console.log('Section trade tab source, isolation, and error handling checks passed');
