/** Only use separate disposable databases; the tenant database must start empty. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { prepareTenant } from '../../src/saas/provision-tenant.mjs';
import { stageTenantAdmin } from '../../src/saas/tenant-onboarding.mjs';
import { verifyPassword } from '../../src/lib/password-core.mjs';

const centralUrl = process.env.CENTRAL_TEST_DATABASE_URL, tenantUrl = process.env.TENANT_TEST_EMPTY_URL;
if (!centralUrl || !tenantUrl || centralUrl === tenantUrl || process.env.ALLOW_TENANT_TEST_WRITES !== '1') throw new Error('Provide separate disposable databases and explicit write consent');
const centralPool = new pg.Pool({ connectionString: centralUrl });
const tenantId = randomUUID(), planId = randomUUID(), slug = `test-${tenantId}`, secretRef = `test/${tenantId}`;
let target = tenantUrl;
const resolver = async () => target;
const config = { centralPool, tenantId, planId, email: 'owner@example.test', password: 'Only-Demo-Password-123', adminName: 'مدير تجريبي', resolveSecret: resolver };
try {
  await centralPool.query("INSERT INTO central_plans(id,code,name,billing_interval,seat_limit,price,currency) VALUES ($1,$2,'Test','monthly',2,0,'USD')", [planId, `test-${planId}`]);
  await prepareTenant({ centralPool, tenantId, slug, name: 'شركة تجريبية', secretRef, resolveSecret: resolver });
  target = 'postgresql://wrong:secret@127.0.0.1:1/unavailable';
  await assert.rejects(stageTenantAdmin(config), (err) => err.code === 'TENANT_DATABASE_UNAVAILABLE' && !err.message.includes('secret'));
  let state = await centralPool.query('SELECT stage FROM central_tenant_onboarding WHERE tenant_id=$1', [tenantId]);
  assert.equal(state.rows[0].stage, 'seat_reserved');
  target = tenantUrl;
  const [first, second] = await Promise.all([stageTenantAdmin(config), stageTenantAdmin(config)]);
  assert.equal(first.adminUserId, second.adminUserId);
  const tenant = new pg.Client({ connectionString: tenantUrl });
  try {
    await tenant.connect();
    const users = await tenant.query('SELECT email,password_hash,role FROM public.users');
    assert.equal(users.rowCount, 1);
    assert.equal(users.rows[0].email, config.email);
    assert.equal(users.rows[0].role, 'admin');
    assert(await verifyPassword(config.password, users.rows[0].password_hash));
    assert.equal((await tenant.query('SELECT count(*)::int n FROM public.system_bootstrap')).rows[0].n, 1);
  } finally { await tenant.end(); }
  // Simulate loss of the central checkpoint after tenant commit; retry is safe.
  await centralPool.query("UPDATE central_tenant_onboarding SET stage='seat_reserved' WHERE tenant_id=$1", [tenantId]);
  await assert.rejects(stageTenantAdmin({ ...config, password: 'Different-Demo-Password-123' }), (err) => err.code === 'ONBOARDING_CONFLICT');
  await stageTenantAdmin(config);
  state = await centralPool.query(`SELECT t.status,s.status AS subscription_status,o.stage,
    (SELECT count(*)::int FROM central_licensed_seats l WHERE l.tenant_id=t.id) AS seats
    FROM central_tenants t JOIN central_tenant_onboarding o ON o.tenant_id=t.id
    JOIN central_subscriptions s ON s.id=o.subscription_id WHERE t.id=$1`, [tenantId]);
  assert.deepEqual(state.rows[0], { status: 'provisioning', subscription_status: 'pending', stage: 'admin_ready', seats: 1 });
  console.log('Tenant admin onboarding, retry, concurrency and recovery tests passed');
} finally {
  await centralPool.query('DELETE FROM central_audit_events WHERE tenant_id=$1', [tenantId]);
  await centralPool.query('DELETE FROM central_tenant_onboarding WHERE tenant_id=$1', [tenantId]);
  await centralPool.query('DELETE FROM central_licensed_seats WHERE tenant_id=$1', [tenantId]);
  await centralPool.query('DELETE FROM central_subscriptions WHERE tenant_id=$1', [tenantId]);
  await centralPool.query('DELETE FROM central_tenants WHERE id=$1', [tenantId]);
  await centralPool.query('DELETE FROM central_plans WHERE id=$1', [planId]);
  await centralPool.end();
}
