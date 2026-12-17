import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { hashPassword, verifyPassword } from '../lib/password-core.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export class OnboardingError extends Error {
  constructor(code) { super(code); this.name = 'OnboardingError'; this.code = code; }
}

/**
 * Internal server-only primitive. Caller must authenticate/authorize a platform admin.
 * Crash-recoverable across two DBs: reserve pending subscription/seat centrally, then
 * create or verify the exact tenant admin, finally checkpoint centrally. Never activates.
 * Retry requires the same password; credentials are never stored in the central database.
 */
export async function stageTenantAdmin({ centralPool, tenantId, planId, email: input, password, adminName, resolveSecret, actorId = null }) {
  const email = typeof input === 'string' ? input.trim().toLowerCase() : '';
  if (typeof tenantId !== 'string' || !UUID.test(tenantId) || typeof planId !== 'string' || !UUID.test(planId) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      typeof password !== 'string' || password.length < 12 || password.length > 1024 ||
      typeof adminName !== 'string' || !adminName.trim() || adminName.length > 200 || typeof resolveSecret !== 'function' || (actorId !== null && (typeof actorId !== 'string' || !UUID.test(actorId)))) throw new OnboardingError('INVALID_INPUT');
  const id = tenantId.toLowerCase(), plan = planId.toLowerCase();
  const central = await centralPool.connect();
  let locked = false;
  try {
    await central.query("SELECT pg_advisory_lock(hashtextextended($1,0))", [`bravo-provision:${id}`]);
    locked = true;
    let job, tenant;
    await central.query('BEGIN');
    try {
      const tenantResult = await central.query('SELECT status,name,database_secret_ref FROM central_tenants WHERE id=$1 FOR UPDATE', [id]);
      tenant = tenantResult.rows[0];
      if (!tenant || tenant.status !== 'provisioning') throw new OnboardingError('TENANT_NOT_PROVISIONING');
      const existing = await central.query('SELECT * FROM central_tenant_onboarding WHERE tenant_id=$1', [id]);
      if (existing.rowCount) {
        job = existing.rows[0];
        if (job.plan_id !== plan || job.admin_email !== email) throw new OnboardingError('ONBOARDING_CONFLICT');
        const invariant = await central.query(`SELECT 1 FROM central_subscriptions s
          JOIN central_licensed_seats l ON l.tenant_id=s.tenant_id AND l.user_id=$3
          WHERE s.id=$1 AND s.tenant_id=$2 AND s.plan_id=$4 AND s.status='pending'`,
          [job.subscription_id, id, job.admin_user_id, plan]);
        if (invariant.rowCount !== 1) throw new OnboardingError('ONBOARDING_CONFLICT');
      } else {
        const planResult = await central.query('SELECT seat_limit FROM central_plans WHERE id=$1 AND active=true FOR SHARE', [plan]);
        if (!planResult.rowCount) throw new OnboardingError('PLAN_UNAVAILABLE');
        const [subscriptionId, adminId, organizationId] = [randomUUID(), randomUUID(), randomUUID()];
        await central.query(`INSERT INTO central_subscriptions(id,tenant_id,plan_id,status,seat_limit,starts_at)
          VALUES($1,$2,$3,'pending',$4,now())`, [subscriptionId, id, plan, planResult.rows[0].seat_limit]);
        await central.query('INSERT INTO central_licensed_seats(tenant_id,user_id) VALUES($1,$2)', [id, adminId]);
        const result = await central.query(`INSERT INTO central_tenant_onboarding
          (tenant_id,plan_id,subscription_id,admin_user_id,organization_id,admin_email,stage)
          VALUES($1,$2,$3,$4,$5,$6,'seat_reserved') RETURNING *`, [id, plan, subscriptionId, adminId, organizationId, email]);
        job = result.rows[0];
        await central.query("INSERT INTO central_audit_events(id,tenant_id,actor_id,action) VALUES($1,$2,$3,'TENANT_ADMIN_SEAT_RESERVED')", [randomUUID(), id, actorId]);
      }
      await central.query('COMMIT');
    } catch (error) {
      await central.query('ROLLBACK');
      if (error instanceof OnboardingError) throw error;
      throw new OnboardingError(error.code === '23505' ? 'ONBOARDING_CONFLICT' : 'CENTRAL_UNAVAILABLE');
    }

    let tenantDb;
    try {
      const connectionString = await resolveSecret(tenant.database_secret_ref);
      const url = new URL(connectionString);
      if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || url.pathname === '/') throw new Error('Bad URL');
      tenantDb = new pg.Client({ connectionString, connectionTimeoutMillis: 5000 });
      await tenantDb.connect();
      await tenantDb.query('BEGIN');
      const identity = await tenantDb.query('SELECT tenant_id FROM public.bravo_tenant_identity WHERE singleton=true');
      if (identity.rowCount !== 1 || identity.rows[0].tenant_id !== id) throw new OnboardingError('TENANT_IDENTITY_MISMATCH');
      const existingUser = await tenantDb.query('SELECT id,organization_id,email,password_hash,role,is_active FROM public.users WHERE id=$1', [job.admin_user_id]);
      if (existingUser.rowCount) {
        const u = existingUser.rows[0];
        if (u.organization_id !== job.organization_id || u.email !== email || u.role !== 'admin' || !u.is_active || !u.password_hash || !(await verifyPassword(password, u.password_hash))) throw new OnboardingError('ONBOARDING_CONFLICT');
      } else {
        const counts = await tenantDb.query('SELECT (SELECT count(*) FROM public.users)::int AS users, (SELECT count(*) FROM public.organizations)::int AS orgs');
        if (counts.rows[0].users !== 0 || counts.rows[0].orgs !== 0) throw new OnboardingError('TENANT_NOT_EMPTY');
        const passHash = await hashPassword(password);
        await tenantDb.query('INSERT INTO public.organizations(id,name) VALUES($1,$2::jsonb)', [job.organization_id, JSON.stringify({ ar: tenant.name })]);
        await tenantDb.query(`INSERT INTO public.users(id,organization_id,email,password_hash,name,role,is_active)
          VALUES($1,$2,$3,$4,$5::jsonb,'admin',true)`, [job.admin_user_id, job.organization_id, email, passHash, JSON.stringify({ ar: adminName.trim() })]);
        await tenantDb.query("INSERT INTO public.system_bootstrap(key,organization_id) VALUES('bootstrapped',$1)", [job.organization_id]);
      }
      await tenantDb.query('COMMIT');
    } catch (error) {
      if (tenantDb) await tenantDb.query('ROLLBACK').catch(() => {});
      if (error instanceof OnboardingError) throw error;
      throw new OnboardingError('TENANT_DATABASE_UNAVAILABLE');
    } finally { if (tenantDb) await tenantDb.end().catch(() => {}); }

    await central.query('BEGIN');
    try {
      const changed = await central.query(`UPDATE central_tenant_onboarding SET stage='admin_ready',updated_at=now()
        WHERE tenant_id=$1 AND stage='seat_reserved'
        AND EXISTS (SELECT 1 FROM central_tenants WHERE id=$1 AND status='provisioning')
        AND EXISTS (SELECT 1 FROM central_subscriptions s JOIN central_licensed_seats l
          ON l.tenant_id=s.tenant_id AND l.user_id=central_tenant_onboarding.admin_user_id
          WHERE s.id=central_tenant_onboarding.subscription_id AND s.tenant_id=$1 AND s.status='pending') RETURNING tenant_id`, [id]);
      if (changed.rowCount) await central.query("INSERT INTO central_audit_events(id,tenant_id,actor_id,action) VALUES($1,$2,$3,'TENANT_ADMIN_READY')", [randomUUID(), id, actorId]);
      else {
        const check = await central.query(`SELECT o.stage FROM central_tenant_onboarding o JOIN central_tenants t ON t.id=o.tenant_id
          JOIN central_subscriptions s ON s.id=o.subscription_id AND s.tenant_id=o.tenant_id AND s.status='pending'
          JOIN central_licensed_seats l ON l.tenant_id=o.tenant_id AND l.user_id=o.admin_user_id
          WHERE o.tenant_id=$1 AND t.status='provisioning'`, [id]);
        if (check.rows[0]?.stage !== 'admin_ready') throw new OnboardingError('TENANT_NOT_PROVISIONING');
      }
      await central.query('COMMIT');
    } catch (error) {
      await central.query('ROLLBACK');
      if (error instanceof OnboardingError) throw error;
      throw new OnboardingError('CENTRAL_UNAVAILABLE');
    }
    return { tenantId: id, adminUserId: job.admin_user_id, stage: 'admin_ready', status: 'provisioning' };
  } finally {
    let discard = false;
    if (locked) {
      try { const result = await central.query("SELECT pg_advisory_unlock(hashtextextended($1,0)) AS unlocked", [`bravo-provision:${id}`]); discard = result.rows[0]?.unlocked !== true; }
      catch { discard = true; }
    }
    central.release(discard);
  }
}
