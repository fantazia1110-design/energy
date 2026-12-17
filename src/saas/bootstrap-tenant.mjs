/** Explicit tenant database bootstrap. Never called automatically on startup. */
import { readFile, readdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const sha = (sql) => createHash('sha256').update(sql).digest('hex');

export async function bootstrapTenant(client, tenantId) {
  if (!UUID.test(tenantId)) throw new Error('A valid tenant UUID is required');
  const baseSql = await readFile(resolve(process.cwd(), 'desktop-resources/db/schema.sql'), 'utf8');
  const files = (await readdir(resolve(process.cwd(), 'scripts/migrations'))).filter((f) => /^\d+_[a-z0-9_]+\.sql$/.test(f) && !f.endsWith('.down.sql')).sort();
  if (!files.length) throw new Error('Tenant migrations not found');
  const scripts = [{ name: 'base/schema.sql', sql: baseSql }];
  for (const file of files) scripts.push({ name: `migrations/${file}`, sql: await readFile(join(process.cwd(), 'scripts/migrations', file), 'utf8') });

  await client.query("SELECT pg_advisory_lock(hashtext('bravo-tenant-bootstrap'))");
  try {
    const marker = await client.query("SELECT to_regclass('public.bravo_tenant_identity') AS identity");
    if (!marker.rows[0].identity) {
      // Never adopt a database just because it lacks our marker.
      const occupied = await client.query(`SELECT
        EXISTS (SELECT 1 FROM pg_namespace WHERE nspname NOT IN ('pg_catalog','information_schema','public') AND nspname NOT LIKE 'pg\\_%' ESCAPE '\\') OR
        EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public') OR
        EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public') OR
        EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace WHERE n.nspname='public' AND t.typtype IN ('e','d','c','r')) AS occupied`);
      if (occupied.rows[0].occupied) throw new Error('Refusing to initialize a non-empty database');
      await client.query('BEGIN');
      try {
        await client.query(baseSql);
        // The pg_dump schema sets search_path to empty for safety.
        await client.query('SET search_path TO public');
        await client.query(`CREATE TABLE public.bravo_tenant_identity (
          singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton), tenant_id uuid NOT NULL UNIQUE,
          created_at timestamptz NOT NULL DEFAULT now()
        )`);
        await client.query('INSERT INTO public.bravo_tenant_identity (tenant_id) VALUES ($1)', [tenantId]);
        await client.query(`CREATE TABLE public.bravo_tenant_migrations (
          name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now()
        )`);
        await client.query('INSERT INTO public.bravo_tenant_migrations (name,checksum) VALUES ($1,$2)', [scripts[0].name, sha(baseSql)]);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
    await client.query('SET search_path TO public');
    const identity = await client.query('SELECT tenant_id FROM public.bravo_tenant_identity WHERE singleton = true');
    if (identity.rowCount !== 1 || identity.rows[0].tenant_id !== tenantId.toLowerCase()) throw new Error('Tenant database identity mismatch');
    const result = await client.query('SELECT name,checksum FROM public.bravo_tenant_migrations');
    const applied = new Map(result.rows.map((r) => [r.name, r.checksum]));
    // Check the complete history before applying anything.
    for (const [name, checksum] of applied) {
      const entry = scripts.find((s) => s.name === name);
      if (!entry || sha(entry.sql) !== checksum) throw new Error(`Missing or modified tenant migration: ${name}`);
    }
    if (!applied.has(scripts[0].name)) throw new Error('Base schema migration record missing');
    let missingSeen = false;
    for (const entry of scripts) {
      if (!applied.has(entry.name)) missingSeen = true;
      else if (missingSeen) throw new Error('Tenant migration history is out of order');
    }
    for (const entry of scripts.slice(1)) {
      if (applied.has(entry.name)) continue;
      await client.query('BEGIN');
      try {
        await client.query(entry.sql);
        await client.query('INSERT INTO public.bravo_tenant_migrations (name,checksum) VALUES ($1,$2)', [entry.name, sha(entry.sql)]);
        await client.query('COMMIT');
        console.log(`Applied ${entry.name}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
  } finally {
    await client.query("SELECT pg_advisory_unlock(hashtext('bravo-tenant-bootstrap'))");
  }
}
