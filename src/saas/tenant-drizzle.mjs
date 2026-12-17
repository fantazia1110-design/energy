import { drizzle } from 'drizzle-orm/node-postgres';
import { withTenantSession } from './tenant-auth.mjs';

/**
 * Experimental explicit Drizzle adapter for existing services. Authentication,
 * subscription, seat, tenant DB identity, and active user are checked by
 * withTenantSession. The caller still MUST enforce route/module authorization,
 * CSRF, and request origin. Nothing is installed as the legacy global db.
 *
 * The callback must await every operation, especially transactions, before it
 * returns. Do not retain db, pass it to background jobs, or cache query results
 * across tenants. No implicit transaction or cancellation on suspension is added.
 */
export async function withTenantDrizzle(dependencies, token, callback) {
  if (typeof callback !== 'function') throw new TypeError('A request callback is required');
  return withTenantSession(dependencies, token, async (client, identity) => {
    let open = true;
    const pending = new Set();
    // Expose query only: never expose the checked-out client or pool.
    // Drizzle sends query config objects and a parameter array through this facade.
    const facade = Object.freeze({
      query(...args) {
        if (!open) throw new Error('TENANT_REQUEST_CLOSED');
        if (args.some((arg) => typeof arg === 'function')) throw new TypeError('Callback queries are not supported');
        const promise = client.query(...args);
        pending.add(promise);
        promise.then(() => pending.delete(promise), () => pending.delete(promise));
        return promise;
      },
    });
    const db = drizzle(facade);
    try {
      return await callback(db, Object.freeze({ ...identity }));
    } finally {
      open = false;
      await Promise.allSettled([...pending]);
    }
  });
}
