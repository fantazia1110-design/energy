import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { loadSectionDashboard } from '../../src/lib/section-dashboard-loader.mjs';
import { loadSectionInsightsSources, loadProductList, loadRawMaterialList } from '../../src/lib/section-insights-loader.mjs';
import { loadInventoryList } from '../../src/lib/inventory-list.mjs';
const storage={getItem:()=>null,setItem:()=>{}};
const context={Response,URL,URLSearchParams,Date,Math,JSON,Number,String,Array,Object,Promise,location:{origin:'https://example.github.io'},localStorage:storage,sessionStorage:storage,console};
context.window={fetch:()=>{throw Error('unexpected network request')},sessionStorage:storage,localStorage:storage};
vm.runInNewContext(await readFile('public/demo-mock.js','utf8'),context);
const fetcher=(...args)=>context.window.fetch(...args);
for(const section of ['detergents','cosmetics','perfumes']) {
  const dashboard=await loadSectionDashboard(section,{fetcher});
  assert.equal(dashboard.ok,true,JSON.stringify(dashboard));
  for(const key of ['rawMaterials','formulas','products','suppliers','production']) assert(dashboard.data[key].length > 0,`${section} ${key}`);
  await loadSectionInsightsSources(section,{fetcher});
  assert((await loadRawMaterialList(section,{fetcher})).length>0);
  assert((await loadProductList(section,{fetcher})).length>0);
  assert((await loadInventoryList(section,{fetcher})).length>0);
  const response=await fetcher('/api/products',{method:'POST',body:'{}'});assert.equal(response.status,503);assert.equal((await response.json()).success,false);
  console.log(`${section}: demo dashboard, totals, products, inventory and write rejection passed`);
}

// Static and server views must share the responsive scale; never ship a static-only override.
const layout=await readFile('src/app/layout.tsx','utf8');
assert(!layout.includes('--rs-zoom:'),'Static layout must not override the common responsive zoom');
assert(layout.includes('demo-mock.js'),'Static build must still be identified as the mock');
console.log('Static preview uses the shared responsive zoom definition');
