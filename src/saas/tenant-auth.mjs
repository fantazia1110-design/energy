import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { verifyPassword } from '../lib/password-core.mjs';
import { consumeAttempts } from './platform-auth.mjs';
import { withVerifiedTenant, TenantConnectionError } from './tenant-connection.mjs';

const DUMMY_HASH = 'scrypt$N=32768;r=8;p=1$9a75b205e0f98eabf0f47beac18b036e$4647f67cb2cbada88c442956840a50ccadf8912e7a0eeb4465e376752c4613ca';
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const digest = (token) => createHash('sha256').update(token).digest('hex');

/**
 * Server-side authentication primitive, NOT connected to the legacy login or API.
 * Caller must supply trusted ingress IP, secret provider and HMAC key. Generic login
 * errors do not identify whether a company, account or password exists.
 */
export async function loginTenant({ centralPool, resolveSecret, rateLimitSecret }, { slug, email: input, password, ip }) {
  const email = typeof input === 'string' ? input.trim().toLowerCase() : '';
  if (typeof slug !== 'string' || slug.length > 48 || !SLUG.test(slug) || email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || typeof password !== 'string' || password.length > 1024) return null;
  if (!await consumeAttempts(centralPool, ip, `${slug}:${email}`, rateLimitSecret, 'tenant')) return null;
  const found = await centralPool.query(`SELECT t.id FROM central_tenants t
    JOIN central_subscriptions s ON s.tenant_id=t.id
    WHERE t.slug=$1 AND t.status='active' AND s.status='active'
      AND s.starts_at<=now() AND (s.ends_at IS NULL OR s.ends_at>now())`, [slug]);
  if (found.rowCount !== 1) { await verifyPassword(password, DUMMY_HASH); return null; }
  const tenantId = found.rows[0].id;
  let user;
  try {
    user = await withVerifiedTenant({ centralPool, tenantId, resolveSecret }, async (client) => {
      const result = await client.query('SELECT id,organization_id,password_hash,is_active FROM public.users WHERE email=$1', [email]);
      const u = result.rows[0];
      const valid = await verifyPassword(password, u?.password_hash ?? DUMMY_HASH);
      return u && u.is_active && u.organization_id && valid ? u : null;
    });
  } catch (error) {
    if (error instanceof TenantConnectionError) return null;
    throw error;
  }
  if (!user) return null;
  const token = randomBytes(32).toString('base64url');
  // Recheck subscription, seat and tenant status at INSERT, not only before password verification.
  const session = await centralPool.query(`INSERT INTO central_tenant_sessions(id,tenant_id,user_id,organization_id,token_hash,expires_at)
    SELECT $1,t.id,l.user_id,$3,$4,now()+interval '8 hours'
    FROM central_tenants t JOIN central_subscriptions s ON s.tenant_id=t.id
    JOIN central_licensed_seats l ON l.tenant_id=t.id AND l.user_id=$2
    WHERE t.id=$5 AND t.status='active' AND s.status='active' AND s.starts_at<=now()
      AND (s.ends_at IS NULL OR s.ends_at>now()) RETURNING id,expires_at`,
    [randomUUID(), user.id, user.organization_id, digest(token), tenantId]);
  if (!session.rowCount) return null;
  return { token, sessionId: session.rows[0].id, tenantId, userId: user.id, expiresAt: session.rows[0].expires_at };
}

/**
 * Authenticate from central session + active subscription + active seat, then verify
 * tenant DB identity and active user before executing trusted server-side callback.
 * Callback must use only this client; this does not yet wrap legacy ERP routes.
 */
export async function withTenantSession({ centralPool, resolveSecret }, token, callback) {
  if (typeof token !== 'string' || !TOKEN.test(token) || typeof callback !== 'function') return null;
  const found = await centralPool.query(`SELECT ts.id,ts.tenant_id,ts.user_id,ts.organization_id
    FROM central_tenant_sessions ts JOIN central_tenants t ON t.id=ts.tenant_id
    JOIN central_subscriptions s ON s.tenant_id=t.id
    JOIN central_licensed_seats l ON l.tenant_id=ts.tenant_id AND l.user_id=ts.user_id
    WHERE ts.token_hash=$1 AND ts.revoked_at IS NULL AND ts.expires_at>now()
      AND t.status='active' AND s.status='active' AND s.starts_at<=now() AND (s.ends_at IS NULL OR s.ends_at>now())`, [digest(token)]);
  if (found.rowCount !== 1) return null;
  const session = found.rows[0];
  try {
    return await withVerifiedTenant({ centralPool, tenantId: session.tenant_id, resolveSecret }, async (client) => {
      const user = await client.query(`SELECT 1 FROM public.users u JOIN public.organizations o ON o.id=u.organization_id
        WHERE u.id=$1 AND u.organization_id=$2 AND u.is_active=true`, [session.user_id, session.organization_id]);
      if (user.rowCount !== 1) return null;
      return callback(client, { sessionId: session.id, tenantId: session.tenant_id, userId: session.user_id, organizationId: session.organization_id });
    });
  } catch (error) {
    if (error instanceof TenantConnectionError) return null;
    throw error;
  }
}

export async function revokeTenantSession(centralPool, token) {
  if (typeof token !== 'string' || !TOKEN.test(token)) return false;
  const result = await centralPool.query('UPDATE central_tenant_sessions SET revoked_at=now() WHERE token_hash=$1 AND revoked_at IS NULL', [digest(token)]);
  return result.rowCount === 1;
}
