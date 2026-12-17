import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Pool } from 'pg';

export interface TenantIdentity {
  sessionId: string;
  tenantId: string;
  userId: string;
  organizationId: string;
}
export function withTenantDrizzle<T>(
  dependencies: { centralPool: Pool; resolveSecret: (reference: string) => Promise<string> },
  token: string,
  callback: (db: NodePgDatabase, identity: Readonly<TenantIdentity>) => Promise<T>,
): Promise<T | null>;
