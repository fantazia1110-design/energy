import { randomUUID } from 'node:crypto';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
// Caller owns persistent, backup-safe installation identity. This module never collects hardware IDs or PII.
export function newInstallationId() { return randomUUID(); }
export function activationRequest(installationId) {
  if (typeof installationId !== 'string' || !UUID.test(installationId)) throw new Error('Invalid installation ID');
  return { contract: 'bravo-local-activation-request', version: 1, installationId };
}
export function validateActivationRequest(request) {
  if (!request || typeof request !== 'object' || Array.isArray(request) || Object.keys(request).sort().join('|') !== 'contract|installationId|version' || request.contract !== 'bravo-local-activation-request' || request.version !== 1) throw new Error('Invalid activation request');
  return activationRequest(request.installationId);
}
