import { validateLicense } from './contract.mjs';
// Conservative V1 anti-rollback policy. Issuance has only day precision, so
// same-day replacement and scheduled future renewals require a later protocol.
export function validateRenewal(previous, incoming) {
  const a = validateLicense(previous), b = validateLicense(incoming);
  if (a.installationId !== b.installationId) throw new Error('Wrong installation');
  if (a.licenseId === b.licenseId) throw new Error('License already imported');
  if (b.issuedAt <= a.issuedAt || b.startsAt < a.startsAt || b.supportEndsAt < a.supportEndsAt ||
      (a.plan === 'perpetual' && b.plan !== 'perpetual') ||
      (a.subscriptionEndsAt && b.subscriptionEndsAt && b.subscriptionEndsAt < a.subscriptionEndsAt)) {
    throw new Error('License renewal would move backwards');
  }
}
