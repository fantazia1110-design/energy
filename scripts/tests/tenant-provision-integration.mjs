import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { prepareTenant } from '../../src/saas/provision-tenant.mjs';

const centralUrl = process.env.CENTRAL_TEST_DATABASE_URL;
const tenantUrl = process.env.TENANT_TEST_EMPTY_URL;
if (!centralUrl || !tenantUrl || centralUrl === tenantUrl || process.env.ALLOW_TENANT_TEST_WRITES !== '1') throw new Error('Supply separate disposable databases and ALLOW_TENANT_TEST_WRITES=1');
const centralPool = new pg.Pool({ connectionString: centralUrl });
const id = randomUUID(), slug = `test-${id}`, ref = `test/${id}`;
let target = 'postgresql://bad:secret@127.0.0.1:1/unavailable';
const config = { centralPool, tenantId: id, slug, name: 'Test Company', secretRef: ref, resolveSecret: async () => target };
try {
  await assert.rejects(prepareTenant(config), (error) => error.code === 'PREPARATION_FAILED' && !error.message.includes('secret'));
  assert.equal((await centralPool.query('SELECT status FROM central_tenants WHERE id=$1', [id])).rows[0].status, 'failed');
  target = tenantUrl;
  const results = await Promise.all([prepareTenant(config), prepareTenant(config)]);
  assert.deepEqual(results, [{ tenantId: id, status: 'provisioning' }, { tenantId: id, status: 'provisioning' }]);
  await assert.rejects(prepareTenant({ ...config, slug: 'different' }), (error) => error.code === 'TENANT_CONFLICT');
  const tenant = new pg.Client({ connectionString: tenantUrl });
  try {
    await tenant.connect();
    assert.equal((await tenant.query('SELECT tenant_id FROM bravo_tenant_identity')).rows[0].tenant_id, id);
    assert((await tenant.query('SELECT count(*)::int n FROM bravo_tenant_migrations')).rows[0].n > 1);
  } finally { await tenant.end(); }
  assert.equal((await centralPool.query('SELECT status FROM central_tenants WHERE id=$1', [id])).rows[0].status, 'provisioning');
  console.log('Tenant provisioning failure, recovery and concurrency tests passed');
} finally {
  await centralPool.query('DELETE FROM central_audit_events WHERE tenant_id=$1', [id]);
  await centralPool.query('DELETE FROM central_tenants WHERE id=$1', [id]);
  await centralPool.end();
}
