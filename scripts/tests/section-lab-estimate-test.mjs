import assert from 'node:assert/strict';
import { calculateLabEstimate, parseLabNumber } from '../../src/lib/section-lab-estimate.mjs';
const input={batchSize:100,unit:'كجم',ingredients:[{percent:60,unit:'كجم',price:10},{percent:40,unit:'كجم',price:5}],costs:{packaging:10,labor:20,electricity:0,overhead:0,lossPct:10,marginPct:25}};
const valid=calculateLabEstimate(input);assert.equal(valid.ok,true);assert.equal(valid.raw,800);assert.equal(valid.loss,80);assert.equal(valid.total,910);assert.equal(valid.unitCost,9.1);assert.equal(valid.price,11.375);assert.equal(valid.profit,227.5);
const fail=(delta, reason)=>assert.deepEqual(calculateLabEstimate({...input,...delta}),{ok:false,reason});
fail({batchSize:0},'batch');fail({batchSize:Infinity},'batch');fail({ingredients:[]},'ingredients');
fail({ingredients:[{percent:-1,unit:'كجم',price:1}]},'percent');fail({ingredients:[{percent:20,unit:'كجم',price:1}]},'total');
fail({ingredients:[{percent:100,unit:'لتر',price:1}]},'unit');fail({ingredients:[{percent:100,unit:'',price:1}]},'unit');
fail({ingredients:[{percent:100,unit:'كجم',price:null}]},'price');fail({ingredients:[{percent:100,unit:'كجم',price:-2}]},'price');
fail({costs:{...input.costs,lossPct:-1}},'costs');fail({costs:{...input.costs,marginPct:NaN}},'costs');
fail({batchSize:Number.MAX_VALUE,ingredients:[{percent:100,unit:'كجم',price:Number.MAX_VALUE}]},'overflow');
assert.equal(calculateLabEstimate({...input,ingredients:[{percent:100,unit:'كجم',price:0}]}).ok,true);
console.log('Lab calculation checks totals, units, prices, invalid inputs and overflow');

for (const [value, expected] of [['0.',0],['.5',0.5],['١٢٫٥',12.5],['۱۲,۵',12.5],['-3',-3]]) assert.equal(parseLabNumber(value),expected);
for (const value of ['', 'abc', '1,200,000', '1..2', 'Infinity', '١٬٠٠٠']) assert(Number.isNaN(parseLabNumber(value)));

const units=[{id:'kg',symbol:'كجم',type:'weight',conversionFactor:'1'},{id:'g',symbol:'جم',type:'weight',conversionFactor:'0.001'},{id:'l',symbol:'لتر',type:'volume',conversionFactor:'1'},{id:'ml',symbol:'مل',type:'volume',conversionFactor:'0.001'}];
const mixed=calculateLabEstimate({...input,unit:'kg',units,ingredients:[{percent:50,unit:'g',price:0.02},{percent:50,unit:'kg',price:10}]});assert.equal(mixed.ok,true);assert.equal(mixed.raw,1500);
assert.equal(calculateLabEstimate({...input,unit:'l',units,ingredients:[{percent:100,unit:'ml',price:0.01}]}).raw,1000);
assert.deepEqual(calculateLabEstimate({...input,unit:'kg',units,ingredients:[{percent:100,unit:'l',price:1}]}),{ok:false,reason:'unit'});
assert.deepEqual(calculateLabEstimate({...input,unit:'kg',units:[{...units[0],conversionFactor:'0'},units[1]],ingredients:[{percent:100,unit:'g',price:1}]}),{ok:false,reason:'unit'});

assert.deepEqual(calculateLabEstimate({...input,unit:'kg',units:units.map(u=>u.id==='g'?{...u,conversionFactor:'1'}:u),ingredients:[{percent:100,unit:'g',price:1}]}),{ok:false,reason:'unit'});
