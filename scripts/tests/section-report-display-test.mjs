import assert from 'node:assert/strict';
import {productionCompletion} from '../../src/lib/section-report-display.mjs';
assert.equal(productionCompletion({total:0,completed:0}), null);
assert.equal(productionCompletion({total:10,completed:0}), 0);
assert.equal(productionCompletion({total:5,completed:3}), 60);
assert.equal(productionCompletion({total:3,completed:3}), 100);
for (const production of [{total:-1,completed:0},{total:1,completed:2},{total:1,completed:-1},{total:1.5,completed:1},{total:NaN,completed:0}]) assert.throws(()=>productionCompletion(production),/INVALID_PRODUCTION_COUNTS/);
console.log('Report completion uses all batches and distinguishes an empty list from zero completion');
