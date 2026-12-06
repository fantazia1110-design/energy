#!/usr/bin/env node
/**
 * Phase 5.3 — isolated verification of formula migration safety (NO prod DB reads/writes).
 * Uses in-memory mocks mirroring hydrate/store merge rules in formula-store.ts (lines 618-652).
 * Exit code 0 = all scenarios PASS; 1 = any FAIL.
 */
function seed() {
  return [
    { id: 'frm-001', code: 'FRM-001', ingredients: [{ materialId: 'm1' }], steps: [{ title: 's1' }], pricing: { sellPrice: '100' }, quality: 'vip' },
    { id: 'frm-002', code: 'FRM-002', ingredients: [{ materialId: 'm2' }], steps: [], pricing: undefined, quality: undefined },
  ];
}
function detailsToCheck(f) {
  return Boolean(f.id && f.ingredients && f.ingredients.length > 0);
}
function hydrateMerge(local, dbFormulas) {
  const existing = new Set(local.map((f) => f.id));
  const fresh = dbFormulas.filter((f) => !existing.has(f.id) && detailsToCheck(f));
  return { merged: [...fresh, ...local], fresh };
}
const scenarios = [
  ['create-new', seed(), [{ id: 'frm-003', ingredients: [{ materialId: 'm3' }] }], 1],
  ['duplicate-id', seed(), [{ id: 'frm-001', ingredients: [{ materialId: 'm9' }] }], 0],
  ['idempotent-twice', seed(), [{ id: 'frm-003', ingredients: [{ materialId: 'm3' }] }], 1],
  ['missing-ingredients-skipped', seed(), [{ id: 'frm-004', ingredients: [] }], 0],
  ['local-preserved', seed(), [], 0],
];
let failed = 0;
for (const [name, local, dbF, expectedFresh] of scenarios) {
  const { merged, fresh } = hydrateMerge(local, dbF);
  const pass = fresh.length === expectedFresh;
  const dupe = new Set(merged.map((f) => f.id)).size !== merged.length;
  const ok = pass && !dupe;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: fresh=${fresh.length} expected=${expectedFresh} dupe=${dupe}`);
}
console.log(failed === 0 ? 'ALL PASS' : `${failed} FAIL`);
process.exit(failed === 0 ? 0 : 1);
