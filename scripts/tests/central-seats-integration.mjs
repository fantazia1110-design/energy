/** Runs only against an explicitly supplied, disposable test database. */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { allocateSeat, releaseSeat, changeSeatLimit } from '../../src/saas/seat-service.mjs';

if (!process.env.CENTRAL_TEST_DATABASE_URL || process.env.ALLOW_CENTRAL_TEST_WRITES !== '1') {
  throw new Error('Set CENTRAL_TEST_DATABASE_URL and ALLOW_CENTRAL_TEST_WRITES=1 for a disposable database');
}
const pool = new pg.Pool({ connectionString: process.env.CENTRAL_TEST_DATABASE_URL, max: 8 });
const tenant = randomUUID(), plan = randomUUID(), subscription = randomUUID();
const user1 = randomUUID(), user2 = randomUUID();
try {
  await pool.query("INSERT INTO central_tenants (id, slug, name, status, database_secret_ref) VALUES ($1,$2,'Integration test','active',$3)", [tenant, `test-${tenant}`, `test/${tenant}`]);
  await pool.query("INSERT INTO central_plans (id,code,name,billing_interval,seat_limit,price,currency) VALUES ($1,$2,'Test','monthly',1,0,'USD')", [plan, `test-${plan}`]);
  await pool.query("INSERT INTO central_subscriptions (id,tenant_id,plan_id,status,seat_limit,starts_at) VALUES ($1,$2,$3,'active',1,now() - interval '1 minute')", [subscription, tenant, plan]);
  const results = await Promise.allSettled([allocateSeat(pool, tenant, user1), allocateSeat(pool, tenant, user2)]);
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
  assert.equal(results.filter((r) => r.status === 'rejected' && r.reason.code === 'SEAT_LIMIT_REACHED').length, 1);
  const seats = await pool.query('SELECT user_id FROM central_licensed_seats WHERE tenant_id=$1', [tenant]);
  assert.equal(seats.rowCount, 1);
  assert.deepEqual(await allocateSeat(pool, tenant, seats.rows[0].user_id), { allocated: false });
  assert.deepEqual(await releaseSeat(pool, tenant, seats.rows[0].user_id), { released: true });
  await allocateSeat(pool, tenant, user2);
  await changeSeatLimit(pool, tenant, 2, 'test-operator');
  const other = randomUUID();
  await allocateSeat(pool, tenant, other);
  await assert.rejects(changeSeatLimit(pool, tenant, 1, 'test-operator'), (err) => err.code === 'SEAT_LIMIT_BELOW_USAGE');
  await releaseSeat(pool, tenant, other);
  assert.deepEqual(await changeSeatLimit(pool, tenant, 1, 'test-operator'), { seatLimit: 1, used: 1 });
  await pool.query("UPDATE central_tenants SET status='suspended' WHERE id=$1", [tenant]);
  await assert.rejects(allocateSeat(pool, tenant, randomUUID()), (err) => err.code === 'NO_ACTIVE_SUBSCRIPTION');
  console.log('Central seat concurrency and subscription tests passed');
} finally {
  await pool.query('DELETE FROM central_audit_events WHERE tenant_id=$1', [tenant]);
  await pool.query('DELETE FROM central_licensed_seats WHERE tenant_id=$1', [tenant]);
  await pool.query('DELETE FROM central_subscriptions WHERE tenant_id=$1', [tenant]);
  await pool.query('DELETE FROM central_tenants WHERE id=$1', [tenant]);
  await pool.query('DELETE FROM central_plans WHERE id=$1', [plan]);
  await pool.end();
}
