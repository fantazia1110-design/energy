// Owner-only primitive: operator must validate the request and select terms independently.
import { randomUUID } from 'node:crypto';
import { validateActivationRequest } from '../../src/local-license/request.mjs';
import { signLocalLicense } from './sign-local-license.mjs';
const TERMS = ['issuedAt','keyId','plan','seats','startsAt','subscriptionEndsAt','supportEndsAt'];
export function issueForActivation(request, terms, ownerPrivateKey) {
  const validRequest = validateActivationRequest(request);
  if (!terms || typeof terms !== 'object' || Array.isArray(terms) || Object.keys(terms).sort().join('|') !== TERMS.slice().sort().join('|')) throw new Error('Invalid owner terms');
  // Terms are passed separately by the owner, never trusted from the activation request.
  return signLocalLicense({ contract:'bravo-local-license', version:1, licenseId:randomUUID(), installationId:validRequest.installationId,
    keyId:terms.keyId, plan:terms.plan, seats:terms.seats, issuedAt:terms.issuedAt, startsAt:terms.startsAt,
    subscriptionEndsAt:terms.subscriptionEndsAt, supportEndsAt:terms.supportEndsAt }, ownerPrivateKey);
}
