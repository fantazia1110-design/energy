/** Writes to an empty disposable control database migrated through 003. */
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { bootstrapPlatformAdmin, loginPlatformAdmin, verifyPlatformSession, revokePlatformSession } from '../../src/saas/platform-auth.mjs';

if (!process.env.CENTRAL_TEST_DATABASE_URL || process.env.ALLOW_CENTRAL_TEST_WRITES !== '1') throw new Error('Provide disposable CENTRAL_TEST_DATABASE_URL and ALLOW_CENTRAL_TEST_WRITES=1');
const pool = new pg.Pool({ connectionString: process.env.CENTRAL_TEST_DATABASE_URL });
const secret = randomBytes(32), password = 'Demo-Only-Secure-Password-123';
const login = (email, pass = password) => loginPlatformAdmin(pool, { email, password: pass, ip: '127.0.0.1', rateLimitSecret: secret });
try {
  assert.equal((await pool.query('SELECT count(*)::int n FROM central_admins')).rows[0].n, 0, 'Test needs an empty control database');
  const setup = await Promise.allSettled([bootstrapPlatformAdmin(pool, 'ADMIN@example.test', password), bootstrapPlatformAdmin(pool, 'admin2@example.test', password)]);
  assert.equal(setup.filter((r) => r.status === 'fulfilled').length, 1);
  assert.equal(setup.filter((r) => r.status === 'rejected' && r.reason.message === 'PLATFORM_ALREADY_INITIALIZED').length, 1);
  const email = (await pool.query('SELECT email FROM central_admins')).rows[0].email;
  assert.equal(await login(email, 'wrong-password'), null);
  assert.equal(await login('nobody@example.test'), null);
  const session = await login(email);
  assert(session?.token);
  assert.equal((await verifyPlatformSession(pool, session.token)).admin_id, session.adminId);
  const stored = await pool.query('SELECT token_hash FROM central_admin_sessions WHERE id=$1', [session.sessionId]);
  assert.notEqual(stored.rows[0].token_hash, session.token);
  assert.equal(await revokePlatformSession(pool, session.token), true);
  assert.equal(await verifyPlatformSession(pool, session.token), null);
  assert.equal(await revokePlatformSession(pool, session.token), false);
  const second = await login(email);
  await pool.query('UPDATE central_admins SET active=false WHERE id=$1', [second.adminId]);
  assert.equal(await verifyPlatformSession(pool, second.token), null);
  assert.equal(await login(email), null);
  await pool.query('UPDATE central_admins SET active=true WHERE id=$1', [second.adminId]);
  for (let i = 0; i < 11; i++) await login(email, 'incorrect');
  assert.equal(await login(email, password), null, 'A correct password must be blocked after the limit');
  const bucket = await pool.query('SELECT max(attempts)::int n FROM central_auth_attempts');
  assert(bucket.rows[0].n >= 11);
  console.log('Platform admin setup, sessions and database rate limit tests passed');
} finally { await pool.end(); }
