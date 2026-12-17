import assert from 'node:assert/strict';
import {validExpenseDate,validExpenseAmount,prepareExpenseImport} from '../../src/lib/expense-import-validate.mjs';
for(const date of ['2024-02-29','2026-12-14T15:30','2026-12-14T15:30:00.000Z','2026-12-14T15:30:00+02:00']) assert.equal(validExpenseDate(date),true,date);
for(const date of ['2025-02-29','2026-02-30','2026-13-01','not-a-date','2026-01-01T25:00:00Z',null,5]) assert.equal(validExpenseDate(date),false,String(date));
for(const amount of [0.01,42,'0.10','999999999999.99']) assert.equal(validExpenseAmount(amount),true,String(amount));
for(const amount of [0,0.001,-1,'1.234','1e2',Infinity,{},true]) assert.equal(validExpenseAmount(amount),false,String(amount));
const labels={cash:'نقدي',bank_transfer:'تحويل بنكي'};let n=0;
const input=[{description:'أ',amount:10,date:'2026-01-01',paymentMethod:'نقدي',category:'غير مصنف'}, {description:'ب',amount:'3.50',date:'2026-02-01',paymentMethod:'تحويل بنكي',category:'مكتب'}];
for (const section of ['detergents','cosmetics','perfumes']) {
 const rows=prepareExpenseImport(input,section,[{id:'x',name:'مكتب'}],labels,()=>String(++n));
 const first=JSON.parse(rows[0].body),second=JSON.parse(rows[1].body);
 assert.equal(first.section,section);assert.equal(first.paymentMethod,'cash');assert.equal(first.category,'');
 assert.equal(second.paymentMethod,'bank_transfer');assert.equal(second.category,'مكتب');assert.notEqual(rows[0].key,rows[1].key);
}
for(const wrong of [{amount:0},{date:'2026-02-30'},{paymentMethod:'unknown'},{paymentMethod:'غير محدد'},{paymentMethod:null},{description:''},{reference:'x'.repeat(101)}]) {
 const before=n; assert.throws(()=>prepareExpenseImport([input[0],{...input[1],...wrong}],'detergents',[],labels,()=>String(++n)),/المصروف 2/); assert.equal(n,before);
}
assert.throws(()=>prepareExpenseImport([],'detergents',[],labels,()=>''),/200/);
assert.throws(()=>prepareExpenseImport(input,'invalid',[],labels,()=>''),/القسم/);
console.log('Expense imports prevalidate all rows, dates, amounts and payment methods across three sections');
