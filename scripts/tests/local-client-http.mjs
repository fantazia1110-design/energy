// Destructive: only run against the explicitly named disposable DB and server.
import assert from 'node:assert/strict';
import http from 'node:http';
import pg from 'pg';
import { hashPassword } from '../../src/lib/password-core.mjs';
const dbUrl=process.env.LOCAL_CLIENT_TEST_DATABASE_URL;
if(process.env.ALLOW_LOCAL_CLIENT_HTTP_TEST_WRITES!=='1'||dbUrl!=='postgresql://user@127.0.0.1:55448/bravo_client_guard_test') throw new Error('Disposable local test database opt-in required');
const base={host:'127.0.0.1',port:5114};
function request(path,{method='GET',body,cookie,csrf,origin='http://localhost:5114'}={}) {return new Promise((resolve,reject)=>{const data=body===undefined?null:JSON.stringify(body);const r=http.request({...base,path,method,headers:{host:'localhost:5114',origin,...(cookie?{cookie}:{}),...(csrf?{'x-csrf-token':csrf}:{}),...(data?{'content-type':'application/json','content-length':Buffer.byteLength(data)}:{})}},res=>{let text='';res.on('data',c=>text+=c);res.on('end',()=>resolve({status:res.statusCode,body:text,cookies:res.headers['set-cookie']||[]}));});r.on('error',reject);if(data)r.write(data);r.end()})}
for(const path of ['/platform','/platform/login','/api/platform/login','/api/platform/tenants','/api/tenant-pilot/products']) assert.equal((await request(path)).status,404,path);
assert.equal((await request('/api/customers?section=perfumes')).status,401,'anonymous');
let admin=await request('/api/auth/setup',{method:'POST',body:{name:'Test Admin',email:'local-admin@example.invalid',password:'test-only-credential-123',organizationName:'Test'}});assert.equal(admin.status,200,'setup');
let adminCookie=admin.cookies.map(x=>x.split(';')[0]).join('; ');
let tokenResponse=await request('/api/auth/csrf',{cookie:adminCookie});assert.equal(tokenResponse.status,200);let csrf=JSON.parse(tokenResponse.body).data.csrfToken;
for(const section of ['detergents','cosmetics','perfumes']) {
 const body={name:{ar:`test-${section}`},section};
 assert.equal((await request('/api/customers',{method:'POST',body,cookie:adminCookie})).status,403,'missing csrf');
 assert.equal((await request('/api/customers',{method:'POST',body,cookie:adminCookie,csrf,origin:'http://unauthorized.invalid'})).status,403,'bad origin');
 assert.equal((await request('/api/customers',{method:'POST',body,cookie:adminCookie,csrf})).status,200,'admin write');
}
assert.equal((await request('/api/not-a-real-route',{cookie:adminCookie})).status,403,'unknown family');
const client=new pg.Client({connectionString:dbUrl});await client.connect();try {
 const org=(await client.query('SELECT organization_id FROM users WHERE email=$1',['local-admin@example.invalid'])).rows[0].organization_id;
 await client.query('INSERT INTO users(organization_id,email,password_hash,name,role,permissions,is_active) VALUES($1,$2,$3,$4,$5,$6,true)',[org,'local-user@example.invalid',await hashPassword('another-test-credential-123'),{ar:'Test user'},'user',JSON.stringify([])]);
} finally {await client.end()}
const login=await request('/api/auth/login',{method:'POST',body:{email:'local-user@example.invalid',password:'another-test-credential-123'}});assert.equal(login.status,200,'employee login');let userCookie=login.cookies.map(x=>x.split(';')[0]).join('; ');let userCsrf=JSON.parse((await request('/api/auth/csrf',{cookie:userCookie})).body).data.csrfToken;
assert.equal((await request('/api/customers?section=perfumes',{cookie:userCookie})).status,200,'user may view customers');
assert.equal((await request('/api/customers',{method:'POST',body:{name:{ar:'blocked'},section:'perfumes'},cookie:userCookie,csrf:userCsrf})).status,403,'user cannot create');
console.log('Disposable HTTP: owner blocked, session required, CSRF/origin and role guards enforced in three sections');
