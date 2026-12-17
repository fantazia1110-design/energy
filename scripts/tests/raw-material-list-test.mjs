import assert from 'node:assert/strict';
import {loadRawMaterialList} from '../../src/lib/section-insights-loader.mjs';
const source = ({invalid = false, duplicate = false, total = 205} = {}) => async (url, options) => {
  const u = new URL(url, 'http://test'); assert.equal(u.pathname, '/api/raw-materials'); assert.equal(options.cache, 'no-store');
  const page=Number(u.searchParams.get('page')); const start=(page-1)*100;
  const data=Array.from({length:Math.max(0,Math.min(100,total-start))},(_,i)=>({id:`${start+i}`,currentPrice:'5',currentQuantity:'10',reservedQuantity:'0',minStock:'2'}));
  if(invalid && page===1) data[0].currentPrice=null;
  if(duplicate && page===2) data[0].id='0';
  return {ok:true,json:async()=>({success:true,data,pagination:{total,page,limit:100}})};
};
let rows=await loadRawMaterialList('detergents',{fetcher:source()});assert.equal(rows.length,205);assert.equal(rows[204].id,'204');
rows=await loadRawMaterialList(undefined,{fetcher:source({total:0})});assert.equal(rows.length,0);
await assert.rejects(loadRawMaterialList('bad',{fetcher:source()}),/INVALID_SECTION/);
await assert.rejects(loadRawMaterialList('detergents',{fetcher:source({invalid:true})}),/INSIGHTS_INVALID/);
await assert.rejects(loadRawMaterialList('detergents',{fetcher:source({duplicate:true})}),/INSIGHTS_INCOMPLETE/);
await assert.rejects(loadRawMaterialList('detergents',{fetcher:source({total:5001})}),/INSIGHTS_INCOMPLETE/);
const signal=new AbortController();signal.abort();await assert.rejects(loadRawMaterialList('detergents',{signal:signal.signal,fetcher:async(_url,opts)=>{assert(opts.signal.aborted);throw Error('aborted')}}),/aborted/);
console.log('Raw materials load full bounded pages, reject incomplete and malformed lists, and support cancellation');
