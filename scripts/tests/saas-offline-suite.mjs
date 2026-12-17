#!/usr/bin/env node
// Safe, non-destructive checks; does not exercise live HTTP or PostgreSQL integration.
import { spawnSync } from 'node:child_process';

const tests = [
  'section-dashboard-loader-test.mjs',
  'section-dashboard-mapping-test.mjs',
  'section-trade-loader-test.mjs',
  'section-insights-loader-test.mjs',
  'section-learning-loader-test.mjs',
  'section-report-display-test.mjs',
  'section-inventory-estimate-test.mjs',
  'section-lab-estimate-test.mjs',
  'customer-create-test.mjs',
  'raw-material-list-test.mjs',
  'raw-material-update-policy-test.mjs',
  'product-list-test.mjs',
  'inventory-list-test.mjs',
  'expense-import-batch-test.mjs',
  'expense-import-validation-test.mjs',
  'static-demo-test.mjs',
  'local-license-test.mjs',
  'local-license-api-unit-test.mjs',
  'local-client-policy-test.mjs',
  'preview-autologin-test.mjs',
  'install-manifest-test.mjs',
  'public-icon-cache-test.mjs',
  'central-migrations-test.mjs',
  'tenant-boundary-guard-test.mjs',
  'tenant-object-store-test.mjs',
  'backup-local-test.mjs',
  'verify-local-backup-test.mjs',
  'backup-seal-test.mjs',
  'preview-gateway-test.mjs',
  'ui-idempotency-test.mjs',
  'domain-golden.mjs',
  'costing-golden.mjs',
  'pricing-golden.mjs',
  'pricing-unit-weight.mjs',
  'pricing-unit-pcs.mjs',
];
let failures = 0;
for (const test of tests) {
  console.log(`\n--- ${test} ---`);
  const result = spawnSync(process.execPath, [`scripts/tests/${test}`], { stdio: 'inherit', env: process.env });
  if (result.error || result.status !== 0) {
    failures++;
    console.error(`FAILED: ${test}${result.error ? ` (${result.error.message})` : ''}`);
  }
}
console.log(`\nOffline checks: ${tests.length - failures}/${tests.length} passed. These do not replace database, HTTP, browser, or production security tests.`);
if (failures) process.exitCode = 1;
