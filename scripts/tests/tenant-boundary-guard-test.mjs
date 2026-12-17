import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import ts from 'typescript';
import { assertLegacyDatabaseAllowed } from '../../src/saas/legacy-db-guard.mjs';

// Exercise the actual db module with fake drivers, including a pre-existing singleton.
const source = readFileSync('src/db/index.ts','utf8');
const js = ts.transpileModule(source, { compilerOptions: { module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2020, esModuleInterop:true } }).outputText;
let pools = 0;
class FakePool { constructor() { pools++; } on() {} query() {} }
const modules = {
  'drizzle-orm/node-postgres': { drizzle: (pool) => ({ pool, select() {} }) },
  'pg': { Pool:FakePool, Client:class {} },
  '@/lib/encoding': { toDbSafe: (v) => v },
  '@/saas/legacy-db-guard.mjs': { assertLegacyDatabaseAllowed },
};
const context = { exports:{}, require(name) { if (!(name in modules)) throw Error(`Unexpected module ${name}`); return modules[name]; }, process, Promise };
vm.runInNewContext(js,context);
const previousMode=process.env.BRAVO_TENANT_ROUTING_REQUIRED, previousUrl=process.env.DATABASE_URL;
try {
  process.env.DATABASE_URL='postgresql://example.invalid/test';
  delete process.env.BRAVO_TENANT_ROUTING_REQUIRED;
  context.exports.getDb(); assert.equal(pools,1);
  process.env.BRAVO_TENANT_ROUTING_REQUIRED='1';
  assert.throws(() => context.exports.getDb(), /TENANT_CONTEXT_REQUIRED/);
  assert.throws(() => context.exports.getPool(), /TENANT_CONTEXT_REQUIRED/);
  assert.throws(() => context.exports.db.select, /TENANT_CONTEXT_REQUIRED/);
  assert.throws(() => context.exports.pool.query, /TENANT_CONTEXT_REQUIRED/);
  assert.equal(pools,1);
  delete process.env.BRAVO_TENANT_ROUTING_REQUIRED;
  assert.equal(context.exports.getDb().pool,context.exports.getPool());
} finally {
  if (previousMode === undefined) delete process.env.BRAVO_TENANT_ROUTING_REQUIRED; else process.env.BRAVO_TENANT_ROUTING_REQUIRED=previousMode;
  if (previousUrl === undefined) delete process.env.DATABASE_URL; else process.env.DATABASE_URL=previousUrl;
}
const report=JSON.parse(execFileSync(process.execPath,['scripts/audit-tenant-boundaries.mjs','--json'],{encoding:'utf8'}));
for (const entry of ['src/app/api/raw-materials/route.ts','src/app/api/products/route.ts','src/app/print/invoice/[id]/page.tsx']) {
  assert(report.find((r) => r.entry === entry)?.flags.includes('legacy-global-db'), `Inventory missed ${entry}`);
}
console.log('Legacy fallback guard and entrypoint inventory checks passed');
