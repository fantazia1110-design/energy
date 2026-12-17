import assert from 'node:assert/strict';
import { hasDirectRawStockUpdate } from '../../src/lib/raw-material-update-policy.mjs';
for (const field of ['currentQuantity','reservedQuantity','warehouseId','unitId']) for (const value of [null,'0','1','']) assert.equal(hasDirectRawStockUpdate({[field]:value}),true);
assert.equal(hasDirectRawStockUpdate({name:{ar:'x'},currentPrice:'4'}),false);
assert.equal(hasDirectRawStockUpdate({currentQuantity:undefined}),false);
assert.equal(hasDirectRawStockUpdate(null),false);
console.log('Raw material updates reject direct stock and storage unit fields independently of tenant mode');
