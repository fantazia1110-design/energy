// DESTRUCTIVE INTEGRATION TEST: only the named disposable database and port.
import assert from 'node:assert/strict';
import http from 'node:http';
import { createPrivateKey, randomUUID } from 'node:crypto';
import pg from 'pg';
import { hashPassword } from '../../src/lib/password-core.mjs';
import { issueForActivation } from '../../tools/owner/issue-for-request.mjs';
const url=process.env.LOCAL_LICENSE_API_TEST_DATABASE_URL;
if(process.env.ALLOW_LOCAL_LICENSE_API_TEST_WRITES!=='1'||!/^postgresql:\/\/user@127\.0\.0\.1:55449\/bravo_license_api_test(?:_[a-z0-9]+)?$/.test(url || ''))throw Error('Explicit disposable test database required');
function call(path,{method='GET',body,cookie,csrf,origin='http://localhost:5117',contentType='application/json',key}={}){return new Promise((resolve,reject)=>{const data=body===undefined?null:typeof body==='string'?body:JSON.stringify(body);const req=http.request({host:'127.0.0.1',port:5117,path,method,headers:{host:'localhost:5117',origin,...(cookie?{cookie}:{}),...(csrf?{'x-csrf-token':csrf}:{}),...(key?{'idempotency-key':key}:{}),...(data!==null?{'content-type':contentType,'content-length':Buffer.byteLength(data)}:{})}},res=>{let text='';res.on('data',x=>text+=x);res.on('end',()=>resolve({status:res.statusCode,body:text,headers:res.headers}));});req.on('error',reject);if(data!==null)req.write(data);req.end()})}
const base='/api/local-license';
assert.equal((await call(base)).status,401);
assert.equal((await call(base+'/request',{method:'POST'})).status,401);
const setup=await call('/api/auth/setup',{method:'POST',body:{name:'Local test admin',email:'admin@local-test.invalid',password:'integration-test-password',organizationName:'Test'}});assert.equal(setup.status,200);
const cookie=setup.headers['set-cookie'].map(x=>x.split(';')[0]).join('; ');
const csrf=JSON.parse((await call('/api/auth/csrf',{cookie})).body).data.csrfToken;
let status=await call(base,{cookie});assert.equal(status.status,200);assert.match(status.headers['cache-control'] || '',/no-store/);assert.equal(JSON.parse(status.body).data.installationReady,false);
assert.equal((await call(base+'/request',{method:'POST',cookie})).status,403);
assert.equal((await call(base+'/request',{method:'POST',cookie,csrf,origin:'http://evil.invalid'})).status,403);
const init=await call(base+'/request',{method:'POST',cookie,csrf});assert.equal(init.status,200);const activation=JSON.parse(init.body).data;
const repeat=await call(base+'/request',{method:'POST',cookie,csrf});assert.deepEqual(JSON.parse(repeat.body).data,activation);
assert.equal((await call(base+'/import',{method:'POST',cookie,csrf,body:'x'.repeat(65537)})).status,400);
assert.equal((await call(base+'/import',{method:'POST',cookie,csrf,body:'bad json'})).status,400);
assert.equal((await call(base+'/import',{method:'POST',cookie,csrf,body:'{}',contentType:'text/plain'})).status,400);
// Fixed bytes are test fixtures only; never use this test key for a real customer.
const der=Buffer.concat([Buffer.from('302e020100300506032b657004220420','hex'),Buffer.alloc(32,23)]);
const privatePem=createPrivateKey({key:der,format:'der',type:'pkcs8'}).export({format:'pem',type:'pkcs8'});
const day=(offset)=>new Date(Date.now()+offset*864e5).toISOString().slice(0,10);
const terms={keyId:'test',plan:'monthly',seats:2,issuedAt:day(-1),startsAt:day(-2),subscriptionEndsAt:day(30),supportEndsAt:day(30)};
const signed=issueForActivation(activation,terms,privatePem);
let modified=structuredClone(signed);modified.payload.seats=5;
assert.equal((await call(base+'/import',{method:'POST',cookie,csrf,body:modified})).status,400);
const wrong=issueForActivation({...activation,installationId:randomUUID()},terms,privatePem);
assert.equal((await call(base+'/import',{method:'POST',cookie,csrf,body:wrong})).status,400);
assert.equal((await call(base+'/import',{method:'POST',cookie,csrf,body:signed})).status,200);
assert.equal((await call(base+'/import',{method:'POST',cookie,csrf,body:signed})).status,400);
const renewal=issueForActivation(activation,{...terms,issuedAt:day(0),subscriptionEndsAt:day(60),supportEndsAt:day(60)},privatePem);
const race=await Promise.all([call(base+'/import',{method:'POST',cookie,csrf,body:renewal}),call(base+'/import',{method:'POST',cookie,csrf,body:renewal})]);assert.deepEqual(race.map(x=>x.status).sort(),[200,400]);
status=await call(base,{cookie});assert.equal(status.status,200);assert.equal(JSON.parse(status.body).data.license.payload.licenseId,renewal.payload.licenseId);
const pool=new pg.Pool({connectionString:url});try {const org=(await pool.query('SELECT organization_id FROM users WHERE email=$1',['admin@local-test.invalid'])).rows[0].organization_id;await pool.query('INSERT INTO users (organization_id,email,password_hash,name,role,permissions,is_active) VALUES($1,$2,$3,$4,$5,$6,true)',[org,'manager@local-test.invalid',await hashPassword('another-integration-test-password'),{ar:'Test manager'},'manager',JSON.stringify([])]);assert.equal((await pool.query('SELECT count(*)::int n FROM bravo_local_licenses')).rows[0].n,2)}finally{await pool.end()}
// Known expense edit/delete accounting bug must never touch records in local mode.
const expenseDb=new pg.Pool({connectionString:url});
try {
  for(const section of ['detergents','cosmetics','perfumes']) {
    const body={section,amount:42,description:'unchanged',paymentMethod:'cash',expenseDate:'2026-12-14T15:30'};
    for (const paymentMethod of [null,'other']) { const invalid=await call('/api/expenses',{method:'POST',cookie,csrf,key:randomUUID(),body:{...body,paymentMethod}}); assert.equal(invalid.status,400,`${section} missing or ambiguous payment`); }
    assert.equal((await call('/api/expenses',{method:'POST',cookie,csrf,body})).status,400);
    const key=randomUUID();
    const pair=await Promise.all([call('/api/expenses',{method:'POST',cookie,csrf,key,body}),call('/api/expenses',{method:'POST',cookie,csrf,key,body})]);
    assert.deepEqual(pair.map(x=>x.status),[200,200]);
    assert.equal(JSON.parse(pair[0].body).data.id,JSON.parse(pair[1].body).data.id);
    assert.deepEqual(pair.map(x=>JSON.parse(x.body).duplicated).sort(),[false,true]);
    assert.equal((await call('/api/expenses',{method:'POST',cookie,csrf,key,body:{...body,amount:43}})).status,409);
    const created=pair[0];
    assert.equal(created.status,200,`${section} create expense`);
    const id=JSON.parse(created.body).data.id;
    const ledger=await expenseDb.query("SELECT total_debit,total_credit FROM journal_entries WHERE source_type='expense' AND source_id=$1",[id]);
    assert.equal(ledger.rowCount,1);assert.equal(ledger.rows[0].total_debit,'42.00');assert.equal(ledger.rows[0].total_credit,'42.00');
    const cash=await expenseDb.query("SELECT a.system_key,l.credit FROM journal_lines l JOIN accounts a ON a.id=l.account_id JOIN journal_entries e ON e.id=l.entry_id WHERE e.source_type='expense' AND e.source_id=$1 AND l.credit > 0",[id]);assert.equal(cash.rowCount,1);assert.equal(cash.rows[0].system_key,'cash');assert.equal(cash.rows[0].credit,'42.00');
    for(const [paymentMethod,account] of [['bank_transfer','bank'],['instapay','bank'],['vodafone_cash','wallet']]) {
      const response=await call('/api/expenses',{method:'POST',cookie,csrf,key:randomUUID(),body:{...body,paymentMethod}});
      assert.equal(response.status,200,`${section} ${paymentMethod}`);
      const entry=await expenseDb.query("SELECT a.system_key,l.credit FROM journal_lines l JOIN accounts a ON a.id=l.account_id JOIN journal_entries e ON e.id=l.entry_id WHERE e.source_type='expense' AND e.source_id=$1 AND l.credit > 0",[JSON.parse(response.body).data.id]);
      assert.equal(entry.rowCount,1);assert.equal(entry.rows[0].system_key,account);assert.equal(entry.rows[0].credit,'42.00');
    }
    const before=await expenseDb.query('SELECT row_to_json(e) AS value FROM expenses e WHERE id=$1',[id]);
    for(const method of ['PUT','DELETE']) {
      const result=await call('/api/expenses/'+id,{method,cookie,csrf,body:method==='PUT'?{amount:90}:undefined});
      assert.equal(result.status,503,`${section} ${method}`);
      assert.match(JSON.parse(result.body).error,/القيود المحاسبية/);
    }
    assert.deepEqual((await expenseDb.query('SELECT row_to_json(e) AS value FROM expenses e WHERE id=$1',[id])).rows,before.rows);
  }
  // Two different logical operations using a new category in one section must not create two categories.
  const category='local category concurrency';
  const creations=await Promise.all([1,2].map(i=>call('/api/expenses',{method:'POST',cookie,csrf,key:randomUUID(),body:{section:'cosmetics',amount:13,category,description:'category '+i,paymentMethod:'cash'}})));
  assert.deepEqual(creations.map(r=>r.status),[200,200]);
  assert.equal((await expenseDb.query("SELECT count(*)::int n FROM categories WHERE type='expense' AND section='cosmetics' AND name->>'ar'=$1",[category])).rows[0].n,1);
  const failedKey=randomUUID();
  const invalidDate=await call('/api/expenses',{method:'POST',cookie,csrf,key:randomUUID(),body:{section:'perfumes',amount:11,expenseDate:'2026-02-30',paymentMethod:'cash'}});
  assert.equal(invalidDate.status,400);
  const failed=await call('/api/expenses',{method:'POST',cookie,csrf,key:failedKey,body:{section:'perfumes',amount:11,category:'rollback-only-category',description:'bad\u0000data',paymentMethod:'cash'}});
  assert.equal(failed.status,500);
  assert.equal((await expenseDb.query("SELECT count(*)::int n FROM categories WHERE name->>'ar'='rollback-only-category'")).rows[0].n,0);
  assert.equal((await expenseDb.query("SELECT count(*)::int n FROM idempotency_keys WHERE scope='local.expense.create' AND key=$1",[failedKey])).rows[0].n,0);
  assert.equal((await call('/api/expenses',{method:'POST',cookie,csrf,key:randomUUID(),body:{section:'perfumes',amount:'0.001'}})).status,400);
} finally {await expenseDb.end()}
const manager=await call('/api/auth/login',{method:'POST',body:{email:'manager@local-test.invalid',password:'another-integration-test-password'}});assert.equal(manager.status,200);const managerCookie=manager.headers['set-cookie'].map(x=>x.split(';')[0]).join('; ');assert.equal((await call(base,{cookie:managerCookie})).status,403);
const check=new pg.Pool({connectionString:url});try { await check.query('UPDATE users SET is_active=false WHERE email=$1',['admin@local-test.invalid']); assert.equal((await call(base,{cookie})).status,401); for (const path of ['/api/notifications','/api/settings','/detergents','/cosmetics','/perfumes']) { const r=await call('/api/auth/can?path='+encodeURIComponent(path)+'&method=GET',{cookie}); assert.equal(JSON.parse(r.body).status,401, path); } } finally {await check.end()}
console.log('Disposable HTTP: license, session guards, expense concurrency, category rollback and three sections passed');
