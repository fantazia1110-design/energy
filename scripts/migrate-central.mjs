#!/usr/bin/env node
/** Explicit, separate control-plane migrations. Never runs on application startup. */
import { readdir, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

export async function migrateCentral(client, directory) {
  const files = (await readdir(directory)).filter((f) => /^\d+_[a-z0-9_]+\.sql$/.test(f)).sort();
  if (!files.length) throw new Error('No central migrations found');
  await client.query('BEGIN');
  try {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('bravo-central-migrations'))");
    await client.query(`CREATE TABLE IF NOT EXISTS central_schema_migrations (
      name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now()
    )`);
    const applied = await client.query('SELECT name, checksum FROM central_schema_migrations');
    const recorded = new Map(applied.rows.map((row) => [row.name, row.checksum]));
    for (const name of recorded.keys()) if (!files.includes(name)) throw new Error(`Missing applied migration: ${name}`);
    for (const file of files) {
      const sql = await readFile(new URL(file, directory), 'utf8');
      const checksum = createHash('sha256').update(sql).digest('hex');
      if (recorded.has(file)) {
        if (recorded.get(file) !== checksum) throw new Error(`Modified applied migration: ${file}`);
        continue;
      }
      await client.query(sql);
      await client.query('INSERT INTO central_schema_migrations (name, checksum) VALUES ($1, $2)', [file, checksum]);
      console.log(`Applied ${file}`);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}

async function main() {
  const url = process.env.CENTRAL_DATABASE_URL;
  if (!url) throw new Error('CENTRAL_DATABASE_URL is required; no default is used');
  const central = new URL(url);
  if (!['postgres:', 'postgresql:'].includes(central.protocol) || !central.hostname || central.pathname === '/') {
    throw new Error('CENTRAL_DATABASE_URL must identify a PostgreSQL database');
  }
  // A best-effort guard, not a substitute for separate database credentials/permissions.
  if (process.env.DATABASE_URL) {
    const tenant = new URL(process.env.DATABASE_URL);
    const port = (u) => u.port || '5432';
    if (central.hostname.toLowerCase() === tenant.hostname.toLowerCase() && port(central) === port(tenant) && central.pathname === tenant.pathname) {
      throw new Error('Central and existing ERP database must be different');
    }
  }
  const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5000 });
  try {
    await client.connect();
    await migrateCentral(client, new URL('./central-migrations/', import.meta.url));
  } finally {
    await client.end();
  }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => { console.error(`Central migration failed: ${error.message}`); process.exitCode = 1; });
}
