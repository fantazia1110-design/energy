#!/usr/bin/env node
// One-time operator action. Supply secrets through the process environment, not arguments.
import pg from 'pg';
import { bootstrapPlatformAdmin } from '../src/saas/platform-auth.mjs';
const { CENTRAL_DATABASE_URL, PLATFORM_ADMIN_EMAIL, PLATFORM_ADMIN_PASSWORD, CONFIRM_PLATFORM_BOOTSTRAP } = process.env;
if (!CENTRAL_DATABASE_URL || !PLATFORM_ADMIN_EMAIL || !PLATFORM_ADMIN_PASSWORD || CONFIRM_PLATFORM_BOOTSTRAP !== '1') {
  console.error('CENTRAL_DATABASE_URL, PLATFORM_ADMIN_EMAIL, PLATFORM_ADMIN_PASSWORD and explicit CONFIRM_PLATFORM_BOOTSTRAP=1 are required.');
  process.exit(1);
}
const pool = new pg.Pool({ connectionString: CENTRAL_DATABASE_URL, connectionTimeoutMillis: 5000 });
try {
  const result = await bootstrapPlatformAdmin(pool, PLATFORM_ADMIN_EMAIL, PLATFORM_ADMIN_PASSWORD);
  console.log(`Platform administrator created: ${result.id}`);
} catch (error) {
  // Connection errors can contain credentials; expose only expected validation errors.
  console.error(['INVALID_ADMIN_INPUT', 'PLATFORM_ALREADY_INITIALIZED'].includes(error.message) ? error.message : 'Platform administrator setup failed');
  process.exitCode = 1;
} finally { await pool.end(); }
