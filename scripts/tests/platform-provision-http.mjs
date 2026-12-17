/** Only for disposable local preview with disposable central and empty tenant databases. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { verifyPassword } from '../../src/lib/password-core.mjs';
const base = new URL(process.env.PLATFORM_TEST_BASE_URL || 'http://localhost:5000');
const { PLATFORM_TEST_EMAIL:email, PLATFORM_TEST_PASSWORD:password, CENTRAL_TEST_DATABASE_URL:centralUrl, TENANT_TEST_DATABASE_URL:tenantUrl, PLATFORM_TEST_TARGET:target } = process.env;
if (!['localhost','127.0.0.1'].includes(base.hostname) || base.protocol!=='http:' || !email || !password || !centralUrl || !tenantUrl || centralUrl===tenantUrl || !target || process.env.ALLOW_PLATFORM_TEST_WRITES!=='1') throw new Error('Disposable local test configuration and explicit consent required');
const request=(path,options={})=>fetch(new URL(path,base),{redirect:'manual',...options});
const central = new pg.Client({connectionString:centralUrl}), tenant = new pg.Client({connectionString:tenantUrl});
try {
  await central.connect(); await tenant.connect();
  assert.equal((await request('/api/platform/database-targets')).status,401);
  const login=await request('/api/platform/login',{method:'POST',headers:{origin:base.origin,'x-real-ip':'127.0.0.1','content-type':'application/json'},body:JSON.stringify({email,password})});
  assert.equal(login.status,200); const cookie=login.headers.get('set-cookie')?.split(';')[0];assert(cookie);
  const headers={cookie,origin:base.origin,'x-bravo-platform-request':'1','content-type':'application/json'};
  const targetResponse=await request('/api/platform/database-targets',{headers:{cookie}});assert.equal(targetResponse.status,200);
  const targetText=await targetResponse.text();assert(!targetText.includes('postgresql://'));assert(JSON.parse(targetText).data.includes(target));
  const planResponse=await request('/api/platform/plans',{method:'POST',headers,body:JSON.stringify({code:`test_${randomUUID().replaceAll('-','')}`,name:'Test plan',billingInterval:'monthly',seatLimit:3,price:'120.0000',currency:'USD'})});
  assert.equal(planResponse.status,201);const plan=(await planResponse.json()).data;
  const tenantId=randomUUID();const payload={tenantId,slug:`test-${tenantId}`,name:'شركة تجريبية',target,planId:plan.id,adminName:'مدير تجريبي',adminEmail:'owner@example.invalid',adminPassword:'Test-Company-Password-123'};
  const send=(body,h=headers)=>request('/api/platform/tenants',{method:'POST',headers:h,body:JSON.stringify(body)});
  assert.equal((await send(payload,{...headers,origin:'http://evil.invalid'})).status,403);
  assert.equal((await send({...payload,target:'not_configured'})).status,503);
  assert.equal((await central.query('SELECT count(*)::int n FROM central_tenants')).rows[0].n,0);
  assert.equal((await send({...payload,planId:randomUUID()})).status,409);
  assert.equal((await central.query('SELECT count(*)::int n FROM central_tenants')).rows[0].n,0);
  const created=await send(payload);const text=await created.text();
  assert.equal(created.status,201,text);assert(!text.includes(payload.adminPassword));assert(!text.includes('postgresql://'));
  assert.deepEqual(JSON.parse(text).data,{tenantId,stage:'admin_ready',status:'provisioning'});
  const retried=await send(payload);assert.equal(retried.status,201);
  assert.equal((await send({...payload,adminPassword:'Different-Password-123'})).status,409);
  const centralState=await central.query(`SELECT t.status,s.status subscription_status,o.stage,
    (SELECT count(*)::int FROM central_licensed_seats l WHERE l.tenant_id=t.id) seats
    FROM central_tenants t JOIN central_tenant_onboarding o ON o.tenant_id=t.id
    JOIN central_subscriptions s ON s.id=o.subscription_id WHERE t.id=$1`,[tenantId]);
  assert.deepEqual(centralState.rows[0],{status:'provisioning',subscription_status:'pending',stage:'admin_ready',seats:1});
  const users=await tenant.query('SELECT email,password_hash,role FROM users');assert.equal(users.rowCount,1);
  assert.equal(users.rows[0].email,payload.adminEmail);assert.equal(users.rows[0].role,'admin');assert(await verifyPassword(payload.adminPassword,users.rows[0].password_hash));
  const audit=await central.query("SELECT actor_id FROM central_audit_events WHERE tenant_id=$1 AND action IN ('TENANT_PREPARATION_STARTED','TENANT_ADMIN_READY')",[tenantId]);
  assert.equal(audit.rowCount,2);assert(audit.rows.every((row)=>row.actor_id));
  console.log('Platform staged provisioning, permissions, retry and secret redaction tests passed');
} finally { await tenant.end();await central.end(); }
