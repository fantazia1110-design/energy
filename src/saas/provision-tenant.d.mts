import type { Pool } from 'pg';
export class ProvisionTenantError extends Error { code: string; }
export function prepareTenant(options: { centralPool: Pool; tenantId: string; slug: string; name: string; secretRef: string; resolveSecret: (ref: string) => Promise<string>; actorId?: string }): Promise<{ tenantId: string; status: string }>;
