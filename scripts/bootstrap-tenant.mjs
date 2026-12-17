#!/usr/bin/env node
/** Explicit, operator-run bootstrap of a dedicated tenant database. */
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { bootstrapTenant } from '../src/saas/bootstrap-tenant.mjs';
export { bootstrapTenant } from '../src/saas/bootstrap-tenant.mjs';

async function main() {
  const url = process.env.TENANT_BOOTSTRAP_URL;
  const tenantId = process.env.TENANT_ID;
  if (process.env.CONFIRM_EMPTY_TENANT_DATABASE !== '1' || !url || !tenantId) {
    throw new Error('Explicit TENANT_BOOTSTRAP_URL, TENANT_ID and CONFIRM_EMPTY_TENANT_DATABASE=1 are required');
  }
  const parsed = new URL(url);
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol) || !parsed.hostname || parsed.pathname === '/') throw new Error('A PostgreSQL database URL is required');
  const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5000 });
  try { await client.connect(); await bootstrapTenant(client, tenantId); }
  finally { await client.end(); }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => { console.error(`Tenant bootstrap failed: ${error.message}`); process.exitCode = 1; });
}
