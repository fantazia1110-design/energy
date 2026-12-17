// Shared, versioned offline license contract. No signing key is present here.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const ID = /^[a-zA-Z0-9_-]{1,64}$/;
const KEYS = ['contract','installationId','issuedAt','keyId','licenseId','plan','seats','startsAt','subscriptionEndsAt','supportEndsAt','version'];
export function validDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00.000Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s && s >= '2000-01-01' && s <= '9999-12-31';
}
export function validateLicense(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p) || Object.keys(p).sort().join('|') !== KEYS.slice().sort().join('|')) throw new Error('Invalid license fields');
  if (p.contract !== 'bravo-local-license' || p.version !== 1 || typeof p.installationId !== 'string' || !UUID.test(p.installationId) || typeof p.licenseId !== 'string' || !UUID.test(p.licenseId) || typeof p.keyId !== 'string' || !ID.test(p.keyId)) throw new Error('Invalid license identity');
  if (!['monthly','annual','perpetual'].includes(p.plan) || !Number.isSafeInteger(p.seats) || p.seats < 1 || p.seats > 100000) throw new Error('Invalid plan or seat count');
  if (!validDate(p.issuedAt) || !validDate(p.startsAt) || !validDate(p.supportEndsAt) || (p.subscriptionEndsAt !== null && !validDate(p.subscriptionEndsAt))) throw new Error('Invalid license date');
  if (p.supportEndsAt < p.startsAt || (p.plan === 'perpetual' ? p.subscriptionEndsAt !== null : (!p.subscriptionEndsAt || p.subscriptionEndsAt < p.startsAt))) throw new Error('Invalid license date range');
  return p;
}
export function canonicalLicense(p) {
  validateLicense(p);
  return Buffer.from(JSON.stringify(Object.fromEntries(KEYS.map(key => [key, p[key]]))), 'utf8');
}
// End dates include the whole UTC date. This alone does not enforce read-only access.
export function licenseStatus(p, today) {
  validateLicense(p);
  if (!validDate(today)) throw new Error('Invalid current date');
  if (today < p.startsAt) return 'not_started';
  if (p.subscriptionEndsAt && today > p.subscriptionEndsAt) return 'expired';
  return 'active';
}
