/** Integration only: dedicated central plus two distinct, empty disposable tenant databases. */
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';
import { prepareTenant } from '../../src/saas/provision-tenant.mjs';
import { stageTenantAdmin } from '../../src/saas/tenant-onboarding.mjs';
import { loginTenant, withTenantSession, revokeTenantSession } from '../../src/saas/tenant-auth.mjs';
import { withTenantRequest } from '../../src/saas/tenant-request-context.mjs';
import { withTenantDrizzle } from '../../src/saas/tenant-drizzle.mjs';
import { sql } from 'drizzle-orm';
const urls = [process.env.CENTRAL_TEST_DATABASE_URL, process.env.TENANT_TEST_A_URL, process.env.TENANT_TEST_B_URL];
if (urls.some((x) => !x) || new Set(urls).size !== 3 || process.env.ALLOW_TENANT_TEST_WRITES !== '1') throw new Error('Provide three distinct disposable databases and explicit write consent');
const [centralUrl, ...tenantUrls] = urls;
const centralPool = new pg.Pool({ connectionString: centralUrl });
const planId = randomUUID();
const tenants = [0,1].map((i) => { const id=randomUUID(); return { id, slug:`test-${id}`, secretRef:`test/${id}`, url:tenantUrls[i], password:`Test-Password-Company-${i}-123` }; });
const secrets = new Map(tenants.map((t) => [t.secretRef,t.url]));
const resolveSecret = async (ref) => secrets.get(ref);
const args = { centralPool, resolveSecret, rateLimitSecret: randomBytes(32) };
const auth = (tenant, password=tenant.password) => loginTenant(args, { slug:tenant.slug, email:'same@example.test', password, ip:'127.0.0.1' });
try {
  await centralPool.query("INSERT INTO central_plans(id,code,name,billing_interval,seat_limit,price,currency) VALUES($1,$2,'Test','monthly',2,0,'USD')", [planId,`test-${planId}`]);
  for (const tenant of tenants) {
    await prepareTenant({ centralPool, tenantId:tenant.id, slug:tenant.slug, name:`Tenant ${tenant.id}`, secretRef:tenant.secretRef, resolveSecret });
    tenant.admin = await stageTenantAdmin({ centralPool, tenantId:tenant.id, planId, email:'same@example.test', password:tenant.password, adminName:'Test Admin', resolveSecret });
    // Test-only activation; a production activation workflow is deliberately not implemented.
    await centralPool.query("UPDATE central_tenants SET status='active' WHERE id=$1", [tenant.id]);
    await centralPool.query("UPDATE central_subscriptions SET status='active' WHERE tenant_id=$1", [tenant.id]);
  }
  const [a,b] = tenants;
  assert.equal(await auth(a,b.password), null);
  const sa = await auth(a), sb = await auth(b); assert(sa && sb);
  const stored = await centralPool.query('SELECT token_hash FROM central_tenant_sessions WHERE id=$1',[sa.sessionId]);
  assert.notEqual(stored.rows[0].token_hash,sa.token);
  const inspect = (token) => withTenantSession(args, token, async (client, context) => ({ context, row:(await client.query('SELECT tenant_id FROM bravo_tenant_identity')).rows[0].tenant_id }));
  const concurrent = await Promise.all(Array.from({length:12},(_,i) => inspect(i%2 ? sb.token : sa.token)));
  for (let i=0;i<concurrent.length;i++) {
    assert.equal(concurrent[i].context.tenantId, i%2 ? b.id : a.id);
    assert.equal(concurrent[i].row, i%2 ? b.id : a.id);
  }
  // Explicit request scopes cannot fall back to the default database, and concurrent
  // requests with the same email must still see their own tenant identity.
  let retained;
  const scoped = await Promise.all(Array.from({length:12}, (_,i) => withTenantRequest(args, i%2 ? sb.token : sa.token, async (scope) => {
    await new Promise((resolve) => setTimeout(resolve, i%3));
    const row = await scope.query('SELECT tenant_id FROM public.bravo_tenant_identity WHERE singleton=$1', [true]);
    if (!i) retained = scope;
    return { identity:scope.identity.tenantId, database:row.rows[0].tenant_id };
  })));
  for (let i=0;i<scoped.length;i++) {
    assert.deepEqual(scoped[i], { identity:i%2 ? b.id : a.id, database:i%2 ? b.id : a.id });
  }
  assert.throws(() => retained.query('SELECT 1'), /TENANT_REQUEST_CLOSED/);
  let scopedCalled = false;
  assert.equal(await withTenantRequest(args, 'invalid', async () => { scopedCalled = true; }), null);
  assert.equal(scopedCalled, false);
  // An unawaited query is drained before the scope releases its checked-out client.
  let completed = false;
  await withTenantRequest(args, sa.token, async (scope) => {
    scope.query('SELECT pg_sleep($1)', [0.05]).then(() => { completed = true; });
  });
  assert.equal(completed, true);
  let failedScope;
  await assert.rejects(withTenantRequest(args, sa.token, async (scope) => {
    failedScope = scope;
    throw new Error('callback failure');
  }), /callback failure/);
  assert.throws(() => failedScope.query('SELECT 1'), /TENANT_REQUEST_CLOSED/);
  // The explicit adapter supports the same Drizzle service style and transactions,
  // but never exposes the real client or falls back to DATABASE_URL.
  let retainedDb;
  const drizzleResults = await Promise.all(Array.from({length:8}, (_,i) => withTenantDrizzle(args,i%2 ? sb.token : sa.token,async (db, identity) => {
    const result = await db.execute(sql`SELECT tenant_id FROM public.bravo_tenant_identity WHERE singleton=true`);
    if (!i) retainedDb = db;
    return { identity:identity.tenantId, database:result.rows[0].tenant_id };
  })));
  for (let i=0;i<drizzleResults.length;i++) assert.deepEqual(drizzleResults[i],{ identity:i%2 ? b.id : a.id, database:i%2 ? b.id : a.id });
  await assert.rejects(retainedDb.execute(sql`SELECT 1`), (error) => error.cause?.message === 'TENANT_REQUEST_CLOSED');
  const sections = ['detergents','cosmetics','perfumes'];
  const sharedIds = sections.map(() => randomUUID());
  const companyOnlyIds = [randomUUID(),randomUUID()];
  for (const [i, session] of [sa,sb].entries()) {
    await withTenantDrizzle(args,session.token,async (db) => {
      for (const [j, section] of sections.entries()) {
        await db.execute(sql`INSERT INTO raw_materials (id,section,code,name) VALUES (${sharedIds[j]},${section},${`TEST-${i}-${j}`},${JSON.stringify({ar:`company-${i}-${section}`})}::jsonb)`);
      }
      await db.execute(sql`INSERT INTO raw_materials (id,section,code,name) VALUES (${companyOnlyIds[i]},'detergents',${`ONLY-${i}`},${JSON.stringify({ar:`only-${i}`})}::jsonb)`);
    });
  }
  const dataChecks = await Promise.all(Array.from({length:12},(_,i) => withTenantDrizzle(args,i%2 ? sb.token : sa.token,async (db) => {
    const section=sections[i%3];
    const rows=await db.execute(sql`SELECT name->>'ar' AS name FROM raw_materials WHERE id=${sharedIds[i%3]} AND section=${section}`);
    const other=await db.execute(sql`SELECT id FROM raw_materials WHERE id=${companyOnlyIds[(i%2)^1]}`);
    return {name:rows.rows[0]?.name, otherCount:other.rowCount};
  })));
  for (let i=0;i<dataChecks.length;i++) assert.deepEqual(dataChecks[i],{name:`company-${i%2}-${sections[i%3]}`,otherCount:0});
  await withTenantDrizzle(args,sa.token,async (db) => {
    await db.execute(sql`CREATE TEMP TABLE scope_transaction_test (value integer)`);
    await db.transaction(async (tx) => { await tx.execute(sql`INSERT INTO scope_transaction_test VALUES (1)`); });
    await assert.rejects(db.transaction(async (tx) => { await tx.execute(sql`INSERT INTO scope_transaction_test VALUES (2)`); throw new Error('rollback test'); }), /rollback test/);
    const rows = await db.execute(sql`SELECT value FROM scope_transaction_test ORDER BY value`);
    assert.deepEqual(rows.rows.map((r) => r.value),[1]);
  });
  secrets.set(a.secretRef,b.url);
  assert.equal(await withTenantDrizzle(args,sa.token,async()=>{scopedCalled=true;}),null);
  assert.equal(await withTenantRequest(args,sa.token,async()=>{scopedCalled=true;}),null);
  assert.equal(scopedCalled,false);
  let called = false;
  assert.equal(await withTenantSession(args,sa.token,async()=>{called=true;}),null);
  assert.equal(called,false);
  secrets.set(a.secretRef,a.url);
  await centralPool.query("UPDATE central_tenants SET status='suspended' WHERE id=$1",[a.id]);
  assert.equal(await inspect(sa.token),null);
  await centralPool.query("UPDATE central_tenants SET status='active' WHERE id=$1",[a.id]);
  const tenantClient = new pg.Client({ connectionString:a.url });
  try { await tenantClient.connect(); await tenantClient.query('UPDATE users SET is_active=false WHERE id=$1',[sa.userId]); }
  finally { await tenantClient.end(); }
  assert.equal(await inspect(sa.token),null);
  await centralPool.query("UPDATE central_subscriptions SET ends_at=now()-interval '1 second',starts_at=now()-interval '1 day' WHERE tenant_id=$1", [b.id]);
  assert.equal(await inspect(sb.token),null);
  assert.equal(await auth(b),null);
  await centralPool.query('UPDATE central_subscriptions SET ends_at=NULL WHERE tenant_id=$1',[b.id]);
  assert.equal(await revokeTenantSession(centralPool,sb.token),true);
  assert.equal(await inspect(sb.token),null);
  await centralPool.query('DELETE FROM central_licensed_seats WHERE tenant_id=$1 AND user_id=$2',[b.id,sb.userId]);
  assert.equal(await auth(b),null);
  await centralPool.query('DELETE FROM central_licensed_seats WHERE tenant_id=$1 AND user_id=$2',[a.id,sa.userId]);
  assert.equal((await centralPool.query('SELECT count(*)::int n FROM central_tenant_sessions WHERE id=$1',[sa.sessionId])).rows[0].n,0);
  console.log('Tenant login, identity, isolation, suspension and session tests passed');
} finally {
  for (const t of tenants) {
    await centralPool.query('DELETE FROM central_audit_events WHERE tenant_id=$1',[t.id]);
    await centralPool.query('DELETE FROM central_tenant_onboarding WHERE tenant_id=$1',[t.id]);
    await centralPool.query('DELETE FROM central_tenant_sessions WHERE tenant_id=$1',[t.id]);
    await centralPool.query('DELETE FROM central_licensed_seats WHERE tenant_id=$1',[t.id]);
    await centralPool.query('DELETE FROM central_subscriptions WHERE tenant_id=$1',[t.id]);
    await centralPool.query('DELETE FROM central_tenants WHERE id=$1',[t.id]);
  }
  await centralPool.query('DELETE FROM central_plans WHERE id=$1',[planId]);
  await centralPool.end();
}
