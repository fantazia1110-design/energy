/** Requires two distinct disposable databases: one empty, one already populated. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { bootstrapTenant } from '../bootstrap-tenant.mjs';

const a = process.env.TENANT_TEST_EMPTY_URL;
const b = process.env.TENANT_TEST_NONEMPTY_URL;
if (!a || !b || a === b || process.env.ALLOW_TENANT_TEST_WRITES !== '1') throw new Error('Supply distinct disposable test databases and ALLOW_TENANT_TEST_WRITES=1');
const tenant = randomUUID();
const first = new pg.Client({ connectionString: a });
const nonempty = new pg.Client({ connectionString: b });
try {
  await first.connect();
  await nonempty.connect();
  await bootstrapTenant(first, tenant);
  const before = await first.query('SELECT name,checksum FROM public.bravo_tenant_migrations ORDER BY name');
  assert(before.rowCount > 1);
  await bootstrapTenant(first, tenant);
  const after = await first.query('SELECT name,checksum FROM public.bravo_tenant_migrations ORDER BY name');
  assert.deepEqual(after.rows, before.rows);
  await assert.rejects(bootstrapTenant(first, randomUUID()), /identity mismatch/);
  await first.query("UPDATE public.bravo_tenant_migrations SET checksum='invalid' WHERE name=$1", [before.rows[0].name]);
  try {
    await assert.rejects(bootstrapTenant(first, tenant), /Missing or modified tenant migration/);
  } finally {
    await first.query('UPDATE public.bravo_tenant_migrations SET checksum=$2 WHERE name=$1', [before.rows[0].name, before.rows[0].checksum]);
  }
  await assert.rejects(bootstrapTenant(nonempty, randomUUID()), /non-empty database/);
  assert.equal((await first.query("SELECT to_regclass('public.raw_materials') AS table_name")).rows[0].table_name, 'raw_materials');
  console.log('Tenant bootstrap, repeat, identity and non-empty guards passed');
} finally {
  await first.end();
  await nonempty.end();
}
