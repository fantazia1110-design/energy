import assert from 'node:assert/strict';
import {loadRawMaterialList} from '../../src/lib/section-insights-loader.mjs';
const source = ({invalid = false, duplicate = false, total = 1205} = {}) => async (url, options) => {
  const u = new URL(url, 'http://test'); assert.equal(u.pathname, '/api/raw-materials'); assert.equal(options.cache, 'no-store');
  const page=Number(u.searchParams.get('page')); const start=(page-1)*500;
  const data=Array.from({length:Math.max(0,Math.min(500,total-start))},(_,i)=>({id:`${start+i}`,currentPrice:'5',currentQuantity:'10',reservedQuantity:'0',minStock:'2'}));
  if(invalid && page===1) data[0].currentPrice=null;
  if(duplicate && page===2) data[0].id='0';
  return {ok:true,json:async()=>({success:true,data,pagination:{total,page,limit:500}})};
};
let rows=await loadRawMaterialList('detergents',{fetcher:source()});assert.equal(rows.length,1205);assert.equal(rows[1204].id,'1204');
rows=await loadRawMaterialList(undefined,{fetcher:source({total:0})});assert.equal(rows.length,0);
await assert.rejects(loadRawMaterialList('bad',{fetcher:source()}),/INVALID_SECTION/);
await assert.rejects(loadRawMaterialList('detergents',{fetcher:source({invalid:true})}),/INSIGHTS_INVALID/);
await assert.rejects(loadRawMaterialList('detergents',{fetcher:source({duplicate:true})}),/INSIGHTS_INCOMPLETE/);
rows=await loadRawMaterialList('detergents',{fetcher:source({total:12001})});assert.equal(rows.length,12001);
const signal=new AbortController();signal.abort();await assert.rejects(loadRawMaterialList('detergents',{signal:signal.signal,fetcher:async(_url,opts)=>{assert(opts.signal.aborted);throw Error('aborted')}}),/aborted/);
console.log('Raw materials load all pages without a cap, reject incomplete and malformed lists, and support cancellation');
