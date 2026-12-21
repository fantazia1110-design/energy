/**
 * Production WIP/quality wiring tests — bulk stages, actual consumption
 * variance, quality gate/COA are enforced in the service and wired through
 * API routes and views. Pure source assertions, no DB.
 * Run: node scripts/tests/production-wip-wiring-test.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
let pass = 0, fail = 0;
const check = (name, fn) => {
  try { fn(); pass++; console.log('PASS', name); }
  catch (e) { fail++; console.log('FAIL', name, '-', e.message); }
};
const has = (src, needle) => { if (!src.includes(needle)) throw new Error(`missing: ${needle}`); };
const lacks = (src, needle) => { if (src.includes(needle)) throw new Error(`unexpected: ${needle}`); };

const service = read('src/lib/production-service.ts');
const detailRoute = read('src/app/api/production-batches/[id]/route.ts');
const listRoute = read('src/app/api/production-batches/route.ts');
const availability = read('src/app/api/production-batches/[id]/availability/route.ts');
const detailView = read('src/components/sections/views/ProductionDetailView.tsx');
const listView = read('src/components/sections/views/ProductionView.tsx');
const migration = read('scripts/migrations/024_production_wip_quality.sql');

check('completion only from started, unpaused batch', () => {
  has(service, 'if (!canCompleteFromStatus(batch.status))');
  has(service, 'استأنف التصنيع أولًا قبل اعتماد الدفعة وإتمامها');
});

check('quality gate receives normalized COA and duplicate COA is rejected', () => {
  has(service, 'coaNumber = normalizeCoaNumber(params.coaNumber ?? batch.coaNumber)');
  has(service, 'qualityGate({ requireQc, qualityResult, qualityNotes, coaNumber })');
  has(service, 'assertCoaNumberAvailable(tx, batchId, batch.organizationId, coaNumber)');
  has(detailRoute, 'assertCoaNumberAvailable(tx, id, existing.organizationId, coaPatch)');
  lacks(detailRoute, 'coaNumber.slice(0, 80)');
});

check('shortage is judged on actual consumption, not planned', () => {
  has(service, 'const effectiveShortages = plan.requirements.flatMap');
  has(service, 'const effectiveQty = actual ?? line.requiredQty;');
  lacks(service, 'if (plan.shortages.length > 0) {\n    throw new ProductionError(\'لا يمكن إكمال التصنيع');
});

check('variance and bulk yield are recorded on the batch snapshot', () => {
  has(service, 'consumptionVariance: { plannedCost:');
  has(service, 'bulkYield: (() => { const y = bulkYield(');
  has(service, "quality: { result: qualityResult, coaNumber,");
  has(detailRoute, 'bulkYield: result.bulkYield,');
});

check('bulk quantity required before filling; pause overlays stage', () => {
  has(service, "if (from === 'bulk' && stage === 'filling' && dec(bulkQuantity) <= 0n)");
  has(service, 'status: statusForWipStage(stage, batch.status)');
  has(service, "if (!['in_progress', 'quality_check'].includes(batch.status))");
  has(service, 'resumeStatusForWipStage(isWipStage(batch.wipStage)');
});

check('closed batch quality/bulk fields are immutable via update', () => {
  has(detailRoute, 'لا يمكن تعديل بيانات الجودة أو الخلطة لأمر مغلق');
  has(detailRoute, 'qualityResultPatch = body.qualityResult');
  has(detailRoute, '...(qualityTouched && { qualityCheckedAt: now })');
});

check('list API and view expose WIP stage, quality, COA, variance', () => {
  for (const field of ['wipStage', 'bulkQuantity', 'qualityResult', 'coaNumber', 'consumptionVarianceCost']) {
    has(listRoute, `${field}: productionBatches.${field}`);
    has(listView, field);
  }
  has(listRoute, "searchParams.get('wipStage')");
  has(listView, 'WIP_STAGE_LABELS[item.wipStage]');
  has(listView, '(batch.coaNumber || \'\').toLowerCase().includes(query)');
});

check('detail view plans actual consumption on completion basis', () => {
  has(availability, "basis') === 'completion'");
  has(availability, 'buildBatchPlan(tx, id, override ?? undefined, { applyLabWastage: false })');
  has(detailView, 'availability?basis=completion&quantity=');
  has(detailView, '(completionPlan ?? savedPlan)!.requirements.map');
  has(detailView, 'عائد الخلطة:');
  has(detailView, "['in_progress','quality_check'].includes(batch.status) && <Button bare variant=\"outline\" onClick={pauseBatch}");
});

check('migration carries WIP/quality columns, checks and COA index', () => {
  has(migration, 'ADD COLUMN IF NOT EXISTS wip_stage');
  has(migration, 'production_batches_quality_result_chk');
  has(migration, 'idx_production_batches_coa_number');
  has(migration, 'ADD COLUMN IF NOT EXISTS variance_cost');
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
