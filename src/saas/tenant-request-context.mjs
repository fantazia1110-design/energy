import { withTenantSession } from './tenant-auth.mjs';

/**
 * Explicit, server-only request scope for migrating individual services.
 * The session and tenant database identity are verified before callback runs.
 * Callers must still enforce application permissions and CSRF on every route.
 * No fallback to the legacy global database is provided. Do not return or cache
 * the scope; calls attempted after the callback finishes fail closed.
 *
 * This intentionally exposes only parameterized pg queries, not the underlying
 * client, pool, or an ambient context. Use only trusted, fixed SQL in services.
 * Multi-statement transactions are not supported by this initial interface.
 */
export async function withTenantRequest(dependencies, token, callback) {
  if (typeof callback !== 'function') throw new TypeError('A request callback is required');
  return withTenantSession(dependencies, token, async (client, identity) => {
    let open = true;
    const pending = new Set();
    const scope = Object.freeze({
      identity: Object.freeze({ ...identity }),
      query(text, values = []) {
        if (!open) throw new Error('TENANT_REQUEST_CLOSED');
        if (typeof text !== 'string' || !Array.isArray(values)) throw new TypeError('Expected SQL text and parameter array');
        const promise = client.query(text, values);
        pending.add(promise);
        // Attach both handlers to avoid creating an unhandled rejected promise.
        promise.then(() => pending.delete(promise), () => pending.delete(promise));
        return promise;
      },
    });
    try {
      return await callback(scope);
    } finally {
      open = false;
      // Never release the database client while work started by this scope is in flight.
      await Promise.allSettled([...pending]);
    }
  });
}
