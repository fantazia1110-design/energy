import type { Pool } from 'pg';
export class OnboardingError extends Error { code: string; }
export function stageTenantAdmin(options: { centralPool: Pool; tenantId: string; planId: string; email: string; password: string; adminName: string; resolveSecret: (ref: string) => Promise<string>; actorId?: string }): Promise<{ tenantId: string; adminUserId: string; stage: string; status: string }>;
