import { createPublicKey, verify } from 'node:crypto';
import { canonicalLicense, licenseStatus } from './contract.mjs';

// Public keys are trusted by configuration, never accepted from the envelope.
export function verifyLicense(envelope, { trustedKeys, installationId, today }) {
  if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope) || Object.keys(envelope).sort().join('|') !== 'payload|signature') throw new Error('Invalid envelope');
  const data = canonicalLicense(envelope.payload);
  const sig = envelope.signature;
  if (typeof sig !== 'string' || !/^[A-Za-z0-9_-]{86}$/.test(sig)) throw new Error('Invalid signature');
  const bytes = Buffer.from(sig, 'base64url');
  if (bytes.length !== 64 || bytes.toString('base64url') !== sig) throw new Error('Invalid signature');
  if (!trustedKeys || !Object.hasOwn(trustedKeys, envelope.payload.keyId)) throw new Error('Untrusted signing key');
  const key = createPublicKey(trustedKeys[envelope.payload.keyId]);
  if (key.asymmetricKeyType !== 'ed25519' || !verify(null, data, key, bytes)) throw new Error('Invalid signature');
  if (envelope.payload.installationId !== installationId) throw new Error('Wrong installation');
  return { payload: envelope.payload, status: licenseStatus(envelope.payload, today), supportActive: today <= envelope.payload.supportEndsAt };
}
