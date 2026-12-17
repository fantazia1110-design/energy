import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { bootstrapTenant } from './bootstrap-tenant.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class ProvisionTenantError extends Error {
  constructor(code) { super(code); this.name = 'ProvisionTenantError'; this.code = code; }
}

/**
 * Server-side provisioning primitive; caller MUST authorize a platform operator.
 * Creates only a central record and initializes a pre-created isolated database.
 * Does not create a database, user, subscription or login and never marks it active.
 * No URL or credentials are stored centrally. A trusted secret resolver is required.
 */
export async function prepareTenant({ centralPool, tenantId, slug, name, secretRef, resolveSecret, actorId = null }) {
  if (typeof tenantId !== 'string' || !UUID.test(tenantId) || typeof slug !== 'string' || slug.length > 48 || !SLUG.test(slug) ||
      typeof name !== 'string' || !name.trim() || name.length > 200 ||
      typeof secretRef !== 'string' || !secretRef.trim() || secretRef.length > 256 || typeof resolveSecret !== 'function' || (actorId !== null && (typeof actorId !== 'string' || !UUID.test(actorId)))) {
    throw new ProvisionTenantError('INVALID_INPUT');
  }
  const id = tenantId.toLowerCase();
  const central = await centralPool.connect();
  let locked = false;
  try {
    await central.query("SELECT pg_advisory_lock(hashtextextended($1, 0))", [`bravo-provision:${id}`]);
    locked = true;
    await central.query('BEGIN');
    try {
      const found = await central.query('SELECT slug, name, status, database_secret_ref FROM central_tenants WHERE id=$1 FOR UPDATE', [id]);
      if (found.rowCount) {
        const row = found.rows[0];
        if (row.slug !== slug || row.name !== name.trim() || row.database_secret_ref !== secretRef || !['provisioning', 'failed'].includes(row.status)) {
          throw new ProvisionTenantError('TENANT_CONFLICT');
        }
        await central.query("UPDATE central_tenants SET status='provisioning',updated_at=now() WHERE id=$1", [id]);
      } else {
        await central.query("INSERT INTO central_tenants(id,slug,name,status,database_secret_ref) VALUES ($1,$2,$3,'provisioning',$4)", [id, slug, name.trim(), secretRef]);
        await central.query("INSERT INTO central_audit_events(id,tenant_id,actor_id,action) VALUES ($1,$2,$3,'TENANT_PREPARATION_STARTED')", [randomUUID(), id, actorId]);
      }
      await central.query('COMMIT');
    } catch (error) {
      await central.query('ROLLBACK');
      if (error instanceof ProvisionTenantError) throw error;
      // Unique constraint conflicts are a business conflict, no raw DB details.
      if (error.code === '23505') throw new ProvisionTenantError('TENANT_CONFLICT');
      throw new ProvisionTenantError('CENTRAL_UNAVAILABLE');
    }

    let tenantClient;
    try {
      const connectionString = await resolveSecret(secretRef);
      const url = new URL(connectionString);
      if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || url.pathname === '/') throw new Error('Invalid connection');
      tenantClient = new pg.Client({ connectionString, connectionTimeoutMillis: 5000 });
      await tenantClient.connect();
      await bootstrapTenant(tenantClient, id);
    } catch {
      // Never write the connection string, SQL error, or credentials to the audit log.
      await central.query('BEGIN');
      try {
        await central.query("UPDATE central_tenants SET status='failed',updated_at=now() WHERE id=$1 AND status='provisioning'", [id]);
        await central.query("INSERT INTO central_audit_events(id,tenant_id,actor_id,action) VALUES ($1,$2,$3,'TENANT_PREPARATION_FAILED')", [randomUUID(), id, actorId]);
        await central.query('COMMIT');
      } catch {
        await central.query('ROLLBACK');
        throw new ProvisionTenantError('CENTRAL_UNAVAILABLE');
      }
      throw new ProvisionTenantError('PREPARATION_FAILED');
    } finally {
      if (tenantClient) await tenantClient.end().catch(() => {});
    }
    const ready = await central.query(`INSERT INTO central_audit_events(id,tenant_id,actor_id,action)
      SELECT $1,id,$3,'TENANT_DATABASE_READY' FROM central_tenants WHERE id=$2 AND status='provisioning'
      RETURNING id`, [randomUUID(), id, actorId]);
    if (ready.rowCount !== 1) throw new ProvisionTenantError('TENANT_CONFLICT');
    return { tenantId: id, status: 'provisioning' };
  } finally {
    let discard = false;
    if (locked) {
      try {
        const unlocked = await central.query("SELECT pg_advisory_unlock(hashtextextended($1, 0)) AS unlocked", [`bravo-provision:${id}`]);
        discard = unlocked.rows[0]?.unlocked !== true;
      } catch { discard = true; }
    }
    central.release(discard);
  }
}
