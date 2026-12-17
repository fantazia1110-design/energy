import pg from 'pg';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class TenantConnectionError extends Error {
  constructor(code) {
    super(code);
    this.name = 'TenantConnectionError';
    this.code = code;
  }
}

/**
 * Trusted server-side building block, NOT an authentication or authorization check.
 * `tenantId` must come from verified server-side membership, never a request header.
 * `resolveSecret` is an injected, trusted server-side secrets provider.
 * A single checked-out client is passed to the callback, not a global pool.
 * No caching yet: every call opens and closes a small tenant pool.
 */
export async function withVerifiedTenant({ centralPool, tenantId, resolveSecret }, callback) {
  if (typeof tenantId !== 'string' || !UUID.test(tenantId)) throw new TenantConnectionError('INVALID_TENANT');
  if (typeof resolveSecret !== 'function' || typeof callback !== 'function') throw new TypeError('Trusted resolver and callback are required');
  const id = tenantId.toLowerCase();
  const result = await centralPool.query(
    "SELECT database_secret_ref FROM central_tenants WHERE id=$1 AND status='active'", [id],
  );
  if (result.rowCount !== 1) throw new TenantConnectionError('TENANT_UNAVAILABLE');
  let connectionString;
  try {
    connectionString = await resolveSecret(result.rows[0].database_secret_ref);
    const url = new URL(connectionString);
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || url.pathname === '/') throw new Error('Invalid connection');
  } catch {
    throw new TenantConnectionError('TENANT_CONNECTION_UNAVAILABLE');
  }
  const pool = new pg.Pool({ connectionString, max: 1, connectionTimeoutMillis: 5000, idleTimeoutMillis: 1000 });
  let client;
  try {
    try {
      client = await pool.connect();
      const marker = await client.query('SELECT tenant_id FROM public.bravo_tenant_identity WHERE singleton = true');
      if (marker.rowCount !== 1 || marker.rows[0].tenant_id !== id) throw new TenantConnectionError('TENANT_IDENTITY_MISMATCH');
    } catch (error) {
      if (error instanceof TenantConnectionError) throw error;
      // Connection errors can contain credentials; never propagate them.
      throw new TenantConnectionError('TENANT_CONNECTION_UNAVAILABLE');
    }
    return await callback(client);
  } finally {
    if (client) client.release();
    await pool.end();
  }
}
