import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { hashPassword, verifyPassword } from '../lib/password-core.mjs';

const DUMMY_HASH = 'scrypt$N=32768;r=8;p=1$9a75b205e0f98eabf0f47beac18b036e$4647f67cb2cbada88c442956840a50ccadf8912e7a0eeb4465e376752c4613ca';
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const hashToken = (token) => createHash('sha256').update(token).digest('hex');
const normalize = (email) => typeof email === 'string' ? email.trim().toLowerCase() : '';
const validEmail = (email) => email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

/** First operator, one-time setup. The caller must restrict access to this operation. */
export async function bootstrapPlatformAdmin(pool, emailInput, password) {
  const email = normalize(emailInput);
  if (!validEmail(email) || typeof password !== 'string' || password.length < 12 || password.length > 1024) throw new Error('INVALID_ADMIN_INPUT');
  const passwordHash = await hashPassword(password);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT pg_advisory_xact_lock(hashtext('bravo-first-platform-admin'))");
    const existing = await client.query('SELECT 1 FROM central_admins LIMIT 1');
    if (existing.rowCount) throw new Error('PLATFORM_ALREADY_INITIALIZED');
    const id = randomUUID();
    await client.query('INSERT INTO central_admins(id,email,password_hash) VALUES ($1,$2,$3)', [id, email, passwordHash]);
    await client.query("INSERT INTO central_audit_events(id,actor_id,action) VALUES ($1,$2,'PLATFORM_ADMIN_BOOTSTRAPPED')", [randomUUID(), id]);
    await client.query('COMMIT');
    return { id };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}

/** Atomic database-backed fixed window across all app instances. Keys contain only keyed hashes. */
export async function consumeAttempts(pool, ip, email, secret, scope = 'platform') {
  if (!Buffer.isBuffer(secret) || secret.length < 32) throw new Error('RATE_LIMIT_SECRET_REQUIRED');
  if (!isIP(ip)) throw new Error('TRUSTED_CLIENT_IP_REQUIRED');
  const key = (value) => createHmac('sha256', secret).update(value).digest('hex');
  const buckets = [{ key: key(`${scope}:ip:${ip}`), max: 30 }, { key: key(`${scope}:email:${email}`), max: 10 }].sort((a, b) => a.key.localeCompare(b.key));
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    let allowed = true;
    for (const bucket of buckets) {
      const result = await client.query(`INSERT INTO central_auth_attempts(bucket_key,attempts,window_start) VALUES ($1,1,now())
        ON CONFLICT(bucket_key) DO UPDATE SET
          attempts = CASE WHEN central_auth_attempts.window_start <= now() - interval '15 minutes' THEN 1 ELSE central_auth_attempts.attempts + 1 END,
          window_start = CASE WHEN central_auth_attempts.window_start <= now() - interval '15 minutes' THEN now() ELSE central_auth_attempts.window_start END
        RETURNING attempts`, [bucket.key]);
      if (result.rows[0].attempts > bucket.max) allowed = false;
    }
    await client.query('COMMIT');
    return allowed;
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}

/** Caller supplies a trusted, normalized client IP, enforces HTTPS and keeps secret outside source/Git. */
export async function loginPlatformAdmin(pool, { email: input, password, ip, rateLimitSecret }) {
  const email = normalize(input);
  if (!validEmail(email) || typeof password !== 'string' || password.length > 1024) return null;
  if (!(await consumeAttempts(pool, ip, email, rateLimitSecret))) return null;
  const found = await pool.query('SELECT id,password_hash,active FROM central_admins WHERE email=$1', [email]);
  const admin = found.rows[0];
  const valid = await verifyPassword(password, admin?.password_hash ?? DUMMY_HASH);
  if (!admin || !admin.active || !valid) return null;
  const token = randomBytes(32).toString('base64url');
  const session = await pool.query(`INSERT INTO central_admin_sessions(id,admin_id,token_hash,expires_at)
    SELECT $1,id,$2,now() + interval '8 hours' FROM central_admins WHERE id=$3 AND active=true
    RETURNING id,expires_at`, [randomUUID(), hashToken(token), admin.id]);
  if (!session.rowCount) return null;
  return { token, sessionId: session.rows[0].id, adminId: admin.id, expiresAt: session.rows[0].expires_at };
}

export async function verifyPlatformSession(pool, token) {
  if (typeof token !== 'string' || !TOKEN_PATTERN.test(token)) return null;
  const result = await pool.query(`SELECT s.id,s.admin_id,s.expires_at FROM central_admin_sessions s
    JOIN central_admins a ON a.id=s.admin_id
    WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at > now() AND a.active=true`, [hashToken(token)]);
  return result.rows[0] ?? null;
}

export async function revokePlatformSession(pool, token) {
  if (typeof token !== 'string' || !TOKEN_PATTERN.test(token)) return false;
  const result = await pool.query('UPDATE central_admin_sessions SET revoked_at=now() WHERE token_hash=$1 AND revoked_at IS NULL', [hashToken(token)]);
  return result.rowCount === 1;
}
