import type { Pool } from 'pg';
export class SeatAllocationError extends Error { code: string; }
export function changeSeatLimit(pool: Pool, tenantId: string, limit: number, actorId: string): Promise<{ seatLimit: number; used: number }>;
