import 'server-only';
import { Pool } from 'pg';
import { resolvePlatformTarget } from '@/lib/platform-targets';
import { localClientMode } from '@/saas/local-client-policy.mjs';

const state = globalThis as typeof globalThis & { __bravoPilotCentralPool?: Pool };

/** Experimental, explicitly enabled API only; unrelated to platform admin login. */
export function pilotDependencies() {
  if (localClientMode() || process.env.BRAVO_SAAS_MODE !== '1' || process.env.BRAVO_TENANT_PILOT_API !== '1') throw new Error('Pilot disabled');
  const url = process.env.CENTRAL_DATABASE_URL;
  if (!url) throw new Error('Central database not configured');
  if (!state.__bravoPilotCentralPool) {
    const pool = new Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 5000 });
    // Idle connections can fail asynchronously; avoid uncaught errors or logging secrets.
    pool.on('error', () => {});
    state.__bravoPilotCentralPool = pool;
  }
  return { centralPool: state.__bravoPilotCentralPool, resolveSecret: resolvePlatformTarget };
}
