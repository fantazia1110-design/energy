import assert from 'node:assert/strict';
import { loadSectionLearning } from '../../src/lib/section-learning-loader.mjs';
for (const [tab, path] of [['books','/api/books'],['academy','/api/academy/lessons']]) {
  let seen;
  const data=await loadSectionLearning(tab,{fetcher:async (url,options)=>{seen={url,options};return {ok:true,json:async()=>({success:true,data:[{id:tab}]})}}});
  assert.equal(seen.url,path);assert.equal(seen.options.cache,'no-store');assert.equal(data[0].id,tab);
}
await assert.rejects(loadSectionLearning('invalid'),/INVALID_REQUEST/);
await assert.rejects(loadSectionLearning('books',{fetcher:async()=>({ok:false})}),/REQUEST_FAILED/);
await assert.rejects(loadSectionLearning('academy',{fetcher:async()=>({ok:true,json:async()=>({success:true,data:{}})})}),/INVALID_RESPONSE/);
await assert.rejects(loadSectionLearning('books',{fetcher:async()=>{throw Error('network')}}),/network/);
const controller=new AbortController();controller.abort();
await assert.rejects(loadSectionLearning('books',{signal:controller.signal,fetcher:async(_url,{signal})=>{assert(signal.aborted);throw Error('aborted')}}),/aborted/);
console.log('Section learning tabs load shared published content and expose failures');
