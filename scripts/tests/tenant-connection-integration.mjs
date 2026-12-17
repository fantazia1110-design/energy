/** Only use explicitly supplied, disposable databases. Inserts temporary central records. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { withVerifiedTenant } from '../../src/saas/tenant-connection.mjs';

const [centralUrl, aUrl, bUrl] = [process.env.CENTRAL_TEST_DATABASE_URL, process.env.TENANT_TEST_A_URL, process.env.TENANT_TEST_B_URL];
if (!centralUrl || !aUrl || !bUrl || new Set([centralUrl, aUrl, bUrl]).size !== 3 || process.env.ALLOW_TENANT_TEST_WRITES !== '1') {
  throw new Error('Three separate disposable databases and ALLOW_TENANT_TEST_WRITES=1 are required');
}
const centralPool = new pg.Pool({ connectionString: centralUrl });
const readIdentity = async (url) => {
  const client = new pg.Client({ connectionString: url });
  try { await client.connect(); return (await client.query('SELECT tenant_id FROM public.bravo_tenant_identity')).rows[0].tenant_id; }
  finally { await client.end(); }
};
let a, b;
const prefix = randomUUID();
try {
  [a, b] = await Promise.all([readIdentity(aUrl), readIdentity(bUrl)]);
  assert.notEqual(a, b);
  await centralPool.query(`INSERT INTO central_tenants(id,slug,name,status,database_secret_ref)
    VALUES ($1,$2,'Test A','active',$3),($4,$5,'Test B','active',$6)`,
    [a, `test-${a}`, `${prefix}/a`, b, `test-${b}`, `${prefix}/b`]);
  const refs = new Map([[`${prefix}/a`, aUrl], [`${prefix}/b`, bUrl]]);
  const resolveSecret = async (ref) => refs.get(ref);
  const run = (tenantId) => withVerifiedTenant({ centralPool, tenantId, resolveSecret }, async (client) => {
    const result = await client.query('SELECT tenant_id,current_database() AS db FROM public.bravo_tenant_identity');
    return result.rows[0];
  });
  const outcomes = await Promise.all(Array.from({ length: 8 }, (_, i) => run(i % 2 ? b : a)));
  for (let i = 0; i < outcomes.length; i++) assert.equal(outcomes[i].tenant_id, i % 2 ? b : a);
  assert.notEqual(outcomes[0].db, outcomes[1].db);
  refs.set(`${prefix}/a`, bUrl);
  let callbackCalled = false;
  await assert.rejects(withVerifiedTenant({ centralPool, tenantId: a, resolveSecret }, async () => { callbackCalled = true; }), (err) => err.code === 'TENANT_IDENTITY_MISMATCH');
  assert.equal(callbackCalled, false);
  await centralPool.query("UPDATE central_tenants SET status='suspended' WHERE id=$1", [b]);
  await assert.rejects(run(b), (err) => err.code === 'TENANT_UNAVAILABLE');
  await assert.rejects(run('not-a-uuid'), (err) => err.code === 'INVALID_TENANT');
  await assert.rejects(run(randomUUID()), (err) => err.code === 'TENANT_UNAVAILABLE');
  refs.set(`${prefix}/a`, 'postgresql://bad:secret@127.0.0.1:1/unavailable');
  await assert.rejects(run(a), (err) => err.code === 'TENANT_CONNECTION_UNAVAILABLE' && !err.message.includes('secret'));
  console.log('Verified tenant connection integration tests passed');
} finally {
  if (a && b) await centralPool.query('DELETE FROM central_tenants WHERE id=ANY($1::uuid[]) AND database_secret_ref LIKE $2', [[a, b], `${prefix}/%`]);
  await centralPool.end();
}
