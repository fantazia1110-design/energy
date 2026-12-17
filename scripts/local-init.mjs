#!/usr/bin/env node
// One-time local initialization. Never adopt, empty, or reset an existing database.
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { bootstrapTenant } from '../src/saas/bootstrap-tenant.mjs';

export function localDatabaseUrl(value) {
  let parsed;
  try { parsed = new URL(value); } catch { throw new Error('DATABASE_URL must be a local PostgreSQL URL'); }
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol) || !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) || !parsed.pathname || parsed.pathname === '/' || parsed.search || parsed.hash) {
    throw new Error('DATABASE_URL must point directly to a local PostgreSQL database without query parameters');
  }
  return value;
}

async function main() {
  if (!process.argv.includes('--confirm-empty')) throw new Error('Pass --confirm-empty only for a new empty database');
  const require = createRequire(import.meta.url);
  require('@next/env').loadEnvConfig(process.cwd());
  const connectionString = localDatabaseUrl(process.env.DATABASE_URL);
  const client = new pg.Client({ connectionString, connectionTimeoutMillis: 5000 });
  try {
    await client.connect();
    const encoding = await client.query('SHOW server_encoding');
    if (encoding.rows[0].server_encoding !== 'UTF8') throw new Error('The new database must use UTF8 encoding');
    await bootstrapTenant(client, randomUUID());
    console.log('Local schema initialized. Start the app on localhost and create the first administrator.');
  } finally { await client.end().catch(() => {}); }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    // Connection errors can include credentials or connection strings: do not print them.
    const safe = /^(Pass --confirm-empty|DATABASE_URL must|The new database must|Refusing to initialize a non-empty database|Tenant database identity mismatch|Missing or modified tenant migration|Tenant migration history)/.test(error.message);
    console.error(safe ? error.message : 'Initialization failed. Verify PostgreSQL is running and the local empty database is accessible; no reset was attempted.');
    process.exitCode = 1;
  });
}
