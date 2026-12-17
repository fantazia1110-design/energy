import assert from 'node:assert/strict';
import { customerCreatePayload } from '../../src/lib/customer-create.mjs';
const form={nameAr:'  عميل تجريبي ',code:' ',phone:' 0100 ',email:'',address:'',creditLimit:'١٢٫٥٠',notes:''};
const result=customerCreatePayload(form,'detergents');assert.equal(result.name.ar,'عميل تجريبي');assert.equal(result.section,'detergents');assert.equal(result.creditLimit,'12.5');assert.equal(result.phone,'0100');assert.equal(result.code,undefined);
for (const section of ['detergents','cosmetics','perfumes']) assert.equal(customerCreatePayload(form,section).section,section);
assert.throws(()=>customerCreatePayload(form,''),/القسم/);assert.throws(()=>customerCreatePayload({...form,nameAr:' '},'detergents'),/اسم العميل/);
for(const creditLimit of ['', '-1', 'abc', '1.234', '10000000000', 'Infinity']) assert.throws(()=>customerCreatePayload({...form,creditLimit},'detergents'),/الائتمان/);
assert.equal(customerCreatePayload({...form,creditLimit:'0'},'detergents').creditLimit,'0');
console.log('Customer creation payload validation and section selection passed');
