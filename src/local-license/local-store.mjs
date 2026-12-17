// Server-side primitives; callers must enforce authorization and license policy.
import { randomUUID } from 'node:crypto';
import { activationRequest } from './request.mjs';
import { verifyLicense } from './verify.mjs';
import { validateRenewal } from './renewal.mjs';

async function transaction(pool, fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally { client.release(); }
}

// Explicit initial setup only. A deleted or lost identity cannot be safely reconstructed.
export async function ensureLocalInstallation(pool) {
  return transaction(pool, async client => {
    await client.query('INSERT INTO public.bravo_local_installation(singleton, installation_id) VALUES (true,$1) ON CONFLICT (singleton) DO NOTHING', [randomUUID()]);
    const row = await client.query('SELECT installation_id FROM public.bravo_local_installation WHERE singleton=true FOR UPDATE');
    if (row.rowCount !== 1) throw new Error('Local installation identity unavailable');
    return activationRequest(row.rows[0].installation_id);
  });
}

// Read without creating an installation or changing stored state.
export async function readLocalInstallation(pool) {
  const result = await pool.query('SELECT installation_id FROM public.bravo_local_installation WHERE singleton=true');
  if (!result.rowCount) return null;
  return activationRequest(result.rows[0].installation_id);
}

// Caller must authenticate/authorize import and supply trusted public keys and server UTC date.
// Never accept keys or the current date from an untrusted license file or request body.
export async function importLocalLicense(pool, envelope, { trustedKeys, today }) {
  const json = JSON.stringify(envelope);
  if (typeof json !== 'string' || Buffer.byteLength(json, 'utf8') > 65536) throw new Error('Invalid license file');
  const copy = JSON.parse(json);
  return transaction(pool, async client => {
    const install = await client.query('SELECT installation_id FROM public.bravo_local_installation WHERE singleton=true FOR UPDATE');
    if (install.rowCount !== 1) throw new Error('Local installation identity unavailable');
    const installationId = install.rows[0].installation_id;
    const incoming = verifyLicense(copy, { trustedKeys, installationId, today });
    if (incoming.status !== 'active' || incoming.payload.issuedAt > today) throw new Error('License must be active and already issued on import');
    const current = await client.query(`SELECT l.payload,l.signature FROM public.bravo_local_license_current c
      JOIN public.bravo_local_licenses l ON l.license_id=c.license_id WHERE c.singleton=true`);
    if (current.rowCount) {
      // Re-validate existing state rather than trusting mutable DB fields.
      const previous = verifyLicense(current.rows[0], { trustedKeys, installationId, today });
      validateRenewal(previous.payload, incoming.payload);
    }
    await client.query('INSERT INTO public.bravo_local_licenses(license_id,installation_id,payload,signature) VALUES($1,$2,$3,$4)',
      [copy.payload.licenseId, installationId, JSON.stringify(copy.payload), copy.signature]);
    await client.query('INSERT INTO public.bravo_local_license_current(singleton,license_id) VALUES(true,$1) ON CONFLICT(singleton) DO UPDATE SET license_id=EXCLUDED.license_id', [copy.payload.licenseId]);
    return { licenseId: copy.payload.licenseId, status: incoming.status, supportActive: incoming.supportActive };
  });
}

// Re-verify stored signature, trusted key and identity whenever state is read.
export async function readLocalLicense(pool, { trustedKeys, today }) {
  return transaction(pool, async client => {
    const row = await client.query(`SELECT i.installation_id,l.payload,l.signature FROM public.bravo_local_installation i
      LEFT JOIN public.bravo_local_license_current c ON c.singleton=i.singleton
      LEFT JOIN public.bravo_local_licenses l ON l.license_id=c.license_id WHERE i.singleton=true`);
    if (row.rowCount !== 1) throw new Error('Local installation identity unavailable');
    if (!row.rows[0].payload) return null;
    return verifyLicense({ payload: row.rows[0].payload, signature: row.rows[0].signature }, { trustedKeys, installationId: row.rows[0].installation_id, today });
  });
}
