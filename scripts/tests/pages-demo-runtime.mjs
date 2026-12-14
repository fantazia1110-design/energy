import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const storage = new Map();
function boot() {
 const context = {console, Response, URL, Date, JSON, Number, Math, Object, Array, String, Promise, CustomEvent: class {}, location: {origin:'https://demo.example',pathname:'/energy/perfumes/production/',reload(){}}, localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}, sessionStorage:{getItem:()=>null,setItem(){}},fetch:()=>{throw Error('Unexpected real network request');},dispatchEvent(){}};
 context.window=context;
 vm.createContext(context);
 for (const name of ['demo-mock.js','demo-runtime.js']) vm.runInContext(fs.readFileSync('public/'+name,'utf8'),context);
 return context;
}
let app=boot();
async function request(path,body,method) {
 const response=await app.fetch('/energy/api/'+path,body?{method:method||'POST',body:JSON.stringify(body)}:undefined);
 return {status:response.status,...await response.json()};
}
const formulas=await request('formulas?section=perfumes');
assert.equal(formulas.data.length,8);
assert.equal(formulas.data[0].id,'frm-perfumes-1');
const product=app.__DEMO.products.find(p=>p.section==='perfumes');
const payload={productId:product.id,plannedQuantity:'100',quantityUnitId:app.__DEMO.units[4].id,pieceSize:'100',pieceUnitId:app.__DEMO.units[1].id,selectedPackagingId:'demo-pack-perfumes'};
const preview=await request('production-batches/preview',payload);
assert.equal(preview.success,true);
assert.equal(preview.data.plannedQuantity,'100');
assert.equal(preview.data.batchQuantity,'10');
assert.equal(preview.data.requirements.length,4);
assert.equal(preview.data.packagingCost,'300');
assert.equal(preview.data.requirements.filter(r=>r.kind==='raw_material').reduce((s,r)=>s+Number(r.pricingGrams),0),10000);
const twice=await request('production-batches/preview',{...payload,plannedQuantity:'200'});
assert.equal(Number(twice.data.totalCost),Number(preview.data.totalCost)*2);
assert.equal((await request('production-batches/preview',{...payload,pieceUnitId:app.__DEMO.units[3].id})).success,false);
assert.equal((await request('production-batches/preview',{...payload,plannedQuantity:'-1'})).success,false);
assert.equal((await request('production-batches/preview',{...payload,selectedPackagingId:'demo-pack-cosmetics'})).success,false);
const batches=await request('production-batches?section=perfumes');
assert.equal(batches.data.length,3);
assert.equal(batches.data[0].id,'demo-prod-perfumes-1');
assert.equal((await request('production-batches/demo-prod-perfumes-1/availability')).data.plannedQuantity,'100');
assert.equal((await request('production-batches',payload)).status,501);
assert.equal((await request('unknown-operation',{action:'execute'})).status,501);
assert.equal((await request('unknown-operation')).status,501);
const customer=await request('customers',{section:'perfumes',name:{ar:'عميل اختبار محلي'}});
assert.equal(customer.success,true);
app=boot();
assert.ok((await request('customers?section=perfumes')).data.some(c=>c.id===customer.data.id));
assert.equal((await request('formulas?section=cosmetics')).data.length,8);
console.log('PASS: linked seeds, section isolation, generated IDs, mass/piece calculations, single packaging cost, validation, unsupported writes and reload persistence. No network or database used.');
