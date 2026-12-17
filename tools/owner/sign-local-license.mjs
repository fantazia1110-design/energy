// Owner-only primitive; never import this module from customer-side application code.
import { createPrivateKey, sign } from 'node:crypto';
import { canonicalLicense } from '../../src/local-license/contract.mjs';
export function signLocalLicense(payload, privateKeyPem) {
  const key = createPrivateKey(privateKeyPem);
  if (key.asymmetricKeyType !== 'ed25519') throw new Error('Ed25519 private key required');
  return { payload: structuredClone(payload), signature: sign(null, canonicalLicense(payload), key).toString('base64url') };
}
