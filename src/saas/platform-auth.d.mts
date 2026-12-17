import type { Pool } from 'pg';
export function bootstrapPlatformAdmin(pool: Pool, email: string, password: string): Promise<{ id: string }>;
export function loginPlatformAdmin(pool: Pool, data: { email: string; password: string; ip: string; rateLimitSecret: Buffer }): Promise<{ token: string; sessionId: string; adminId: string; expiresAt: Date } | null>;
export function verifyPlatformSession(pool: Pool, token: string): Promise<{ id: string; admin_id: string; expires_at: Date } | null>;
export function revokePlatformSession(pool: Pool, token: string): Promise<boolean>;
