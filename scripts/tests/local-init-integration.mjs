// DESTRUCTIVE TEST: supply an explicitly disposable empty local database only.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import pg from 'pg';
import { localDatabaseUrl } from '../local-init.mjs';
if (process.env.ALLOW_LOCAL_INIT_TEST !== '1' || !process.env.LOCAL_INIT_TEST_URL) throw new Error('An explicitly disposable local test database and ALLOW_LOCAL_INIT_TEST=1 are required');
const url = localDatabaseUrl(process.env.LOCAL_INIT_TEST_URL);
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  const run = (args) => spawnSync(process.execPath, ['scripts/local-init.mjs', ...args], { env: { ...process.env, DATABASE_URL: url }, encoding: 'utf8' });
  assert.notEqual(run([]).status, 0, 'initialization must require confirmation');
  assert.equal((await client.query("SELECT to_regclass('public.bravo_tenant_identity') AS id")).rows[0].id, null);
  const first = run(['--confirm-empty']);
  assert.equal(first.status, 0, first.stderr);
  const marker = await client.query('SELECT tenant_id FROM public.bravo_tenant_identity');
  assert.equal(marker.rowCount, 1);
  assert.notEqual(run(['--confirm-empty']).status, 0, 'repeat must not reinitialize');
  assert.deepEqual((await client.query('SELECT tenant_id FROM public.bravo_tenant_identity')).rows, marker.rows);
  assert.equal((await client.query("SELECT to_regclass('public.customers') AS id")).rows[0].id, 'customers');
  console.log('Disposable database initialization and no-reset guard passed');
} finally { await client.end(); }
