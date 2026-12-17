#!/usr/bin/env node
// Explicit operator-only, read-only audit. No URLs or row values are printed.
import pg from 'pg';
import { auditTenantIntegrity } from '../src/saas/tenant-integrity-audit.mjs';

const { TENANT_AUDIT_DATABASE_URL, TENANT_AUDIT_TENANT_ID, TENANT_AUDIT_ORGANIZATION_ID, ALLOW_TENANT_READ_AUDIT } = process.env;
if (!TENANT_AUDIT_DATABASE_URL || !TENANT_AUDIT_TENANT_ID || !TENANT_AUDIT_ORGANIZATION_ID || ALLOW_TENANT_READ_AUDIT !== '1') {
  console.error('Set TENANT_AUDIT_DATABASE_URL, TENANT_AUDIT_TENANT_ID, TENANT_AUDIT_ORGANIZATION_ID and ALLOW_TENANT_READ_AUDIT=1.');
  process.exitCode = 1;
} else {
  const client = new pg.Client({ connectionString: TENANT_AUDIT_DATABASE_URL, connectionTimeoutMillis: 5000 });
  try {
    await client.connect();
    const report = await auditTenantIntegrity(client, TENANT_AUDIT_TENANT_ID, TENANT_AUDIT_ORGANIZATION_ID);
    console.log(JSON.stringify(report, null, 2));
  } catch (error) {
    const allowed = ['INVALID_IDENTITY', 'TENANT_IDENTITY_MISMATCH', 'ORGANIZATION_NOT_FOUND'];
    console.error(`Tenant audit failed: ${allowed.includes(error.message) ? error.message : 'DATABASE_OR_SCHEMA_ERROR'}`);
    process.exitCode = 1;
  } finally { await client.end().catch(() => {}); }
}
