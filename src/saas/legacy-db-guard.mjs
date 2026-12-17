/**
 * A deployment requesting isolated tenant routing must never silently fall back
 * to the single-company DATABASE_URL. Until all entry points are migrated this
 * intentionally makes legacy ERP access unavailable in that mode.
 */
export function assertLegacyDatabaseAllowed() {
  if (process.env.BRAVO_TENANT_ROUTING_REQUIRED === '1') {
    throw new Error('TENANT_CONTEXT_REQUIRED');
  }
}
