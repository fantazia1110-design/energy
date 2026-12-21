/**
 * Golden tests — production WIP/bulk stage, actual consumption variance,
 * quality check / COA gate. Pure, no DB.
 * Run: node scripts/tests/production-wip-golden.mjs
 */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

const SRC = path.join(process.cwd(), 'src', 'lib');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'bravo-prod-wip-'));
for (const f of ['decimal.ts', 'production-wip.ts']) {
  const code = fs.readFileSync(path.join(SRC, f), 'utf8');
  const js = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText.replace(/(from\s+['"])(\.[^'"]*?)(['"])/g, (m, a, s, b) => a + s + (s.endsWith('.js') ? '' : '.js') + b);
  fs.writeFileSync(path.join(OUT, f.replace(/\.ts$/, '.js')), js, 'utf8');
}
const D = await import(pathToFileURL(path.join(OUT, 'decimal.js')).href);
const W = await import(pathToFileURL(path.join(OUT, 'production-wip.js')).href);
const { dec, toFixed } = D;

let pass = 0, fail = 0;
const check = (name, fn) => {
  try { fn(); pass++; console.log('PASS', name); }
  catch (e) { fail++; console.log('FAIL', name, '-', e.message); }
};
const eq = (actual, expected) => {
  const a = typeof actual === 'bigint' ? toFixed(actual, 4) : String(actual);
  const e = typeof expected === 'bigint' ? toFixed(expected, 4) : String(expected);
  if (a !== e) throw new Error(`expected ${e}, got ${a}`);
};
const throws = (fn) => { try { fn(); } catch { return; } throw new Error('expected throw'); };

// 1) WIP stage transitions: one step forward/back, never manual 'finished'.
check('wip stage transitions', () => {
  eq(W.canAdvanceWipStage('bulk', 'filling'), true);
  eq(W.canAdvanceWipStage('filling', 'quality_check'), true);
  eq(W.canAdvanceWipStage('quality_check', 'filling'), true); // rework
  eq(W.canAdvanceWipStage('bulk', 'quality_check'), false); // no skipping
  eq(W.canAdvanceWipStage('quality_check', 'bulk'), false);
  eq(W.canAdvanceWipStage('quality_check', 'finished'), false); // complete only
  eq(W.canAdvanceWipStage('bulk', 'bulk'), false);
  eq(W.isWipStage('bulk'), true);
  eq(W.isWipStage('done'), false);
  eq(W.wipStageForStatus('completed'), 'finished');
  eq(W.wipStageForStatus('quality_check'), 'quality_check');
  eq(W.wipStageForStatus('in_progress'), 'bulk');
  eq(W.wipStageForStatus(null), 'bulk');
});

// 2) Consumption variance: over-use, saving, zero planned.
check('consumption variance line', () => {
  const over = W.consumptionVariance('10', '11', '50');
  eq(over.varianceQty, dec('1'));
  eq(over.variancePercent, dec('10'));
  eq(over.plannedCost, dec('500'));
  eq(over.actualCost, dec('550'));
  eq(over.varianceCost, dec('50'));
  const saved = W.consumptionVariance('2.5', '2', '40');
  eq(saved.varianceQty, dec('-0.5'));
  eq(saved.variancePercent, dec('-20'));
  eq(saved.varianceCost, dec('-20'));
  const exact = W.consumptionVariance('3', '3', '7');
  eq(exact.varianceQty, dec('0'));
  eq(exact.varianceCost, dec('0'));
  const zeroPlanned = W.consumptionVariance('0', '1', '10');
  eq(zeroPlanned.variancePercent, null);
  eq(zeroPlanned.varianceCost, dec('10'));
});

// 3) Variance summary across raw + packaging lines.
check('variance summary', () => {
  const summary = W.summarizeVariance([
    W.consumptionVariance('10', '11', '50'), // +50
    W.consumptionVariance('100', '98', '2'), // -4
    W.consumptionVariance('5', '5', '10'), // 0
  ]);
  eq(summary.plannedCost, dec('750'));
  eq(summary.actualCost, dec('796'));
  eq(summary.varianceCost, dec('46'));
  eq(summary.deviatingLines, 2);
  eq(toFixed(summary.variancePercent, 2), '6.13');
  eq(W.summarizeVariance([]).variancePercent, null);
  eq(W.summarizeVariance([]).varianceCost, dec('0'));
});

// 4) Quality gate: failed always blocks; conditional needs notes;
//    requireQc needs result or legacy notes; QC off passes without result.
check('quality gate', () => {
  eq(W.qualityGate({ requireQc: false, qualityResult: 'failed', qualityNotes: 'ok' }).allowed, false);
  eq(W.qualityGate({ requireQc: true, qualityResult: 'failed' }).allowed, false);
  eq(W.qualityGate({ requireQc: true, qualityResult: 'conditional' }).allowed, false);
  eq(W.qualityGate({ requireQc: true, qualityResult: 'conditional', qualityNotes: 'يُباع خلال شهر' }).allowed, true);
  eq(W.qualityGate({ requireQc: true, qualityResult: 'passed' }).allowed, true);
  eq(W.qualityGate({ requireQc: true, qualityNotes: 'اعتماد الجودة' }).allowed, true); // legacy
  eq(W.qualityGate({ requireQc: true }).allowed, false);
  eq(W.qualityGate({ requireQc: false }).allowed, true);
  eq(W.normalizeQualityResult('passed'), 'passed');
  eq(W.normalizeQualityResult('ok'), null);
  eq(W.normalizeQualityResult(null), null);
});

// 5) Actual consumption parsing: duplicates/negative/bad kind rejected, zero ok.
check('actual consumption parsing', () => {
  const map = W.parseActualConsumption([
    { kind: 'raw_material', id: 'a', actualQuantity: '1.5' },
    { kind: 'packaging', id: 'a', actualQuantity: 0 },
  ]);
  eq(map.get('raw_material:a'), dec('1.5'));
  eq(map.get('packaging:a'), dec('0'));
  eq(W.parseActualConsumption(undefined).size, 0);
  eq(W.parseActualConsumption(null).size, 0);
  throws(() => W.parseActualConsumption([
    { kind: 'raw_material', id: 'a', actualQuantity: '1' },
    { kind: 'raw_material', id: 'a', actualQuantity: '2' },
  ]));
  throws(() => W.parseActualConsumption([{ kind: 'raw_material', id: 'a', actualQuantity: '-1' }]));
  throws(() => W.parseActualConsumption([{ kind: 'product', id: 'a', actualQuantity: '1' }]));
  throws(() => W.parseActualConsumption([{ kind: 'raw_material', id: '', actualQuantity: '1' }]));
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
