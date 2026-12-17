/** Control-plane seat allocation. Not connected to user creation or authorization yet. */
export class SeatAllocationError extends Error {
  constructor(code) {
    super(code);
    this.name = 'SeatAllocationError';
    this.code = code;
  }
}

/**
 * Serialize allocations and releases for each subscription using its row lock.
 * The caller must use the same lock protocol for subscription changes.
 */
export async function allocateSeat(pool, tenantId, userId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const subscription = await client.query(`
      SELECT s.id, s.seat_limit
      FROM central_subscriptions s JOIN central_tenants t ON t.id = s.tenant_id
      WHERE s.tenant_id = $1 AND s.status = 'active' AND t.status = 'active'
        AND s.starts_at <= now() AND (s.ends_at IS NULL OR s.ends_at > now())
      FOR UPDATE OF s, t`, [tenantId]);
    if (subscription.rowCount !== 1) throw new SeatAllocationError('NO_ACTIVE_SUBSCRIPTION');
    const already = await client.query('SELECT 1 FROM central_licensed_seats WHERE tenant_id = $1 AND user_id = $2', [tenantId, userId]);
    if (already.rowCount) {
      await client.query('COMMIT');
      return { allocated: false };
    }
    const count = await client.query('SELECT count(*)::int AS count FROM central_licensed_seats WHERE tenant_id = $1', [tenantId]);
    if (count.rows[0].count >= subscription.rows[0].seat_limit) throw new SeatAllocationError('SEAT_LIMIT_REACHED');
    await client.query('INSERT INTO central_licensed_seats (tenant_id, user_id) VALUES ($1, $2)', [tenantId, userId]);
    await client.query('COMMIT');
    return { allocated: true };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/** Releasing a seat also requires coordinating user deactivation separately. */
export async function releaseSeat(pool, tenantId, userId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Match allocation's lock order even if the subscription is inactive.
    await client.query(`SELECT s.id FROM central_subscriptions s
      JOIN central_tenants t ON t.id = s.tenant_id
      WHERE s.tenant_id = $1 AND s.status IN ('pending','active','suspended')
      FOR UPDATE OF s, t`, [tenantId]);
    const result = await client.query('DELETE FROM central_licensed_seats WHERE tenant_id = $1 AND user_id = $2', [tenantId, userId]);
    await client.query('COMMIT');
    return { released: result.rowCount === 1 };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/** Internal primitive: caller must authorize platform operator and handle billing separately. */
export async function changeSeatLimit(pool, tenantId, limit, actorId) {
  if (!Number.isSafeInteger(limit) || limit < 1 || typeof actorId !== 'string' || !actorId.trim()) throw new SeatAllocationError('INVALID_INPUT');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const found = await client.query(`SELECT s.id,s.seat_limit FROM central_subscriptions s
      JOIN central_tenants t ON t.id=s.tenant_id
      WHERE s.tenant_id=$1 AND s.status='active' AND t.status='active'
        AND s.starts_at <= now() AND (s.ends_at IS NULL OR s.ends_at > now())
      FOR UPDATE OF s,t`, [tenantId]);
    if (found.rowCount !== 1) throw new SeatAllocationError('NO_ACTIVE_SUBSCRIPTION');
    const count = await client.query('SELECT count(*)::int AS count FROM central_licensed_seats WHERE tenant_id=$1', [tenantId]);
    if (count.rows[0].count > limit) throw new SeatAllocationError('SEAT_LIMIT_BELOW_USAGE');
    const oldLimit = found.rows[0].seat_limit;
    await client.query('UPDATE central_subscriptions SET seat_limit=$1 WHERE id=$2', [limit, found.rows[0].id]);
    if (oldLimit !== limit) await client.query(`INSERT INTO central_audit_events(id,tenant_id,actor_id,action,details)
      VALUES (gen_random_uuid(),$1,$2,'SEAT_LIMIT_CHANGED',jsonb_build_object('oldLimit',$3::int,'newLimit',$4::int))`, [tenantId, actorId, oldLimit, limit]);
    await client.query('COMMIT');
    return { seatLimit: limit, used: count.rows[0].count };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}
