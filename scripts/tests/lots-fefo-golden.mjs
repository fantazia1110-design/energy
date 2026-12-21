/**
 * Golden tests — Phase 1 lots / expiry / FEFO, pure, no DB.
 * Run: node scripts/tests/lots-fefo-golden.mjs
 */
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

const SRC = path.join(process.cwd(), 'src', 'lib');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'bravo-lots-'));
for (const f of ['decimal.ts', 'lot-fefo.ts', 'permission-routes.ts', 'permissions.ts']) {
  const code = fs.readFileSync(path.join(SRC, f), 'utf8');
  const js = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText.replace(/(from\s+['"])(\.[^'"]*?)(['"])/g, (m, a, s, b) => a + s + (s.endsWith('.js') ? '' : '.js') + b);
  fs.writeFileSync(path.join(OUT, f.replace(/\.ts$/, '.js')), js, 'utf8');
}
const D = await import(pathToFileURL(path.join(OUT, 'decimal.js')).href);
const L = await import(pathToFileURL(path.join(OUT, 'lot-fefo.js')).href);
const PR = await import(pathToFileURL(path.join(OUT, 'permission-routes.js')).href);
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

const at = new Date('2026-12-21T12:00:00Z');
const lots = [
  { id: 'no-expiry', quantity: '50', expiryDate: null, receivedAt: '2026-01-01' },
  { id: 'far', quantity: '40', expiryDate: '2027-06-01', receivedAt: '2026-06-01' },
  { id: 'near', quantity: '30', expiryDate: '2027-01-15', receivedAt: '2026-11-01' },
  { id: 'expired', quantity: '20', expiryDate: '2026-12-01', receivedAt: '2026-01-01' },
  { id: 'today', quantity: '10', expiryDate: '2026-12-21', receivedAt: '2026-12-01' },
];

// 1) Expiry day itself is still usable; expired from the next day.
check('expiry date inclusive semantics', () => {
  eq(L.daysUntilExpiry({ id: 'x', quantity: '1', expiryDate: '2026-12-21' }, at), '0');
  eq(L.isLotExpired({ id: 'x', quantity: '1', expiryDate: '2026-12-21' }, at), 'false');
  eq(L.isLotExpired({ id: 'x', quantity: '1', expiryDate: '2026-12-20' }, at), 'true');
  eq(L.daysUntilExpiry({ id: 'x', quantity: '1', expiryDate: null }, at), 'null');
  eq(L.toDateOnly('2027-01-15T00:00:00.000Z'), '2027-01-15');
});

// 2) FEFO order: earliest expiry first, no-expiry last, FIFO inside a date.
check('fefo ordering', () => {
  eq(L.sortFefo(lots).map((l) => l.id).join(','), 'expired,today,near,far,no-expiry');
  const sameDay = [
    { id: 'b', quantity: '5', expiryDate: '2027-02-01', receivedAt: '2026-12-02' },
    { id: 'a', quantity: '5', expiryDate: '2027-02-01', receivedAt: '2026-12-01' },
  ];
  eq(L.sortFefo(sameDay).map((l) => l.id).join(','), 'a,b');
});

// 3) Allocation skips expired by default and reports them, never hides them.
check('fefo allocation skips expired, reports shortage', () => {
  const r = L.allocateFefo(lots, dec('45'), { at });
  eq(r.allocations.map((a) => `${a.lotId}:${toFixed(a.take, 4)}`).join(','), 'today:10.0000,near:30.0000,far:5.0000');
  eq(r.allocated, dec('45'));
  eq(r.shortage, dec('0'));
  eq(r.totalAvailable, dec('130'));
  eq(r.expiredAvailable, dec('20'));
  const short = L.allocateFefo(lots, dec('200'), { at });
  eq(short.allocated, dec('130'));
  eq(short.shortage, dec('70'));
});

// 4) allowExpired (damage/expiry write-off) drains expired first.
check('allowExpired allocation', () => {
  const r = L.allocateFefo(lots, dec('25'), { at, allowExpired: true });
  eq(r.allocations.map((a) => a.lotId).join(','), 'expired,today');
  eq(r.allocations[0].expired, 'true');
  eq(r.expiredAvailable, dec('0'));
});

// 5) Reserved quantity is not available unless consuming the reservation.
check('reserved handling', () => {
  const reserved = [
    { id: 'r1', quantity: '30', reservedQuantity: '25', expiryDate: '2027-01-01' },
    { id: 'r2', quantity: '30', reservedQuantity: '0', expiryDate: '2027-02-01' },
  ];
  const normal = L.allocateFefo(reserved, dec('20'), { at });
  eq(normal.allocations.map((a) => `${a.lotId}:${toFixed(a.take, 4)}`).join(','), 'r1:5.0000,r2:15.0000');
  const consume = L.allocateFefo(reserved, dec('20'), { at, ignoreReserved: true });
  eq(consume.allocations.map((a) => `${a.lotId}:${toFixed(a.take, 4)}`).join(','), 'r1:20.0000');
  eq(L.lotAvailable({ id: 'q', quantity: '10', reservedQuantity: '12' }), dec('0'));
});

// 6) Quarantined/disposed/depleted lots never allocate; warehouse scoping.
check('status and warehouse filters', () => {
  const mixed = [
    { id: 'quarantined', quantity: '100', expiryDate: '2027-01-01', status: 'quarantined' },
    { id: 'disposed', quantity: '100', expiryDate: '2027-01-01', status: 'disposed' },
    { id: 'wh1', quantity: '10', expiryDate: '2027-03-01', warehouseId: 'w1' },
    { id: 'wh2', quantity: '10', expiryDate: '2027-02-01', warehouseId: 'w2' },
    { id: 'nowh', quantity: '10', expiryDate: '2027-04-01', warehouseId: null },
  ];
  const r = L.allocateFefo(mixed, dec('25'), { at, warehouseId: 'w1' });
  eq(r.allocations.map((a) => a.lotId).join(','), 'wh1,nowh');
  eq(r.shortage, dec('5'));
});

// 7) Fractional quantities stay exact (Dec, no float drift).
check('fractional exactness', () => {
  const frac = [
    { id: 'f1', quantity: '0.1', expiryDate: '2027-01-01' },
    { id: 'f2', quantity: '0.2', expiryDate: '2027-02-01' },
  ];
  const r = L.allocateFefo(frac, dec('0.3'), { at });
  eq(r.allocated, dec('0.3'));
  eq(r.shortage, dec('0'));
  eq(L.allocateFefo(frac, dec('0'), { at }).shortage, dec('0'));
  eq(L.allocateFefo([], dec('5'), { at }).shortage, dec('5'));
});

// 8) Alert levels + summary buckets (expired/critical/warning/no-expiry).
check('expiry alerts', () => {
  eq(L.expiryAlertLevel({ id: 'a', quantity: '5', expiryDate: '2026-12-20' }, at), 'expired');
  eq(L.expiryAlertLevel({ id: 'a', quantity: '5', expiryDate: '2026-12-28' }, at), 'critical');
  eq(L.expiryAlertLevel({ id: 'a', quantity: '5', expiryDate: '2027-01-20' }, at), 'warning');
  eq(L.expiryAlertLevel({ id: 'a', quantity: '5', expiryDate: '2027-06-01' }, at), 'ok');
  eq(L.expiryAlertLevel({ id: 'a', quantity: '5', expiryDate: null }, at), 'none');
  eq(L.expiryAlertLevel({ id: 'a', quantity: '0', expiryDate: '2026-12-20' }, at), 'none');
  const summary = L.summarizeExpiryAlerts(lots, at, 30);
  eq(summary.expired.lots, '1'); eq(summary.expired.quantity, dec('20'));
  eq(summary.critical.lots, '1'); eq(summary.critical.quantity, dec('10'));
  eq(summary.warning.lots, '1'); eq(summary.warning.quantity, dec('30'));
  eq(summary.noExpiry.lots, '1'); eq(summary.noExpiry.quantity, dec('50'));
});

// 9) Shelf-life derivation + lot input validation/normalization.
check('shelf life and input validation', () => {
  eq(L.computeExpiryDate('2026-12-21', 180), '2027-06-19');
  eq(L.computeExpiryDate('2026-12-21', null), 'null');
  eq(L.computeExpiryDate(null, 180), 'null');
  eq(L.normalizeLotNumber('  B-123  '), 'B-123');
  eq(L.normalizeLotNumber('   '), 'null');
  eq(L.hasLotData({ lotNumber: 'B-1' }), 'true');
  eq(L.hasLotData({ expiryDate: '2027-01-01' }), 'true');
  eq(L.hasLotData({}), 'false');
  eq(L.hasLotData(null), 'false');
  eq(L.validateLotInput({ manufactureDate: '2027-02-01', expiryDate: '2027-01-01' }) !== null, 'true');
  eq(L.validateLotInput({ expiryDate: 'not-a-date' }) !== null, 'true');
  eq(L.validateLotInput({ lotNumber: 'B-1', expiryDate: '2027-01-01' }), 'null');
});

// 10) Migration 023 is additive with a real rollback; API family is known.
check('migration 023 shape and permission mapping', () => {
  const up = fs.readFileSync(path.join(process.cwd(), 'scripts/migrations/023_lots_expiry_fefo.sql'), 'utf8');
  const down = fs.readFileSync(path.join(process.cwd(), 'scripts/migrations/023_lots_expiry_fefo.down.sql'), 'utf8');
  for (const needle of ['CREATE TABLE IF NOT EXISTS stock_lots', 'CREATE TABLE IF NOT EXISTS stock_lot_allocations',
    'ADD COLUMN IF NOT EXISTS lot_id', 'ADD COLUMN IF NOT EXISTS shelf_life_days',
    'stock_lots_reserved_chk', 'stock_lot_allocations_direction_chk']) {
    if (!up.includes(needle)) throw new Error(`023 missing ${needle}`);
  }
  if (/DROP TABLE|DROP COLUMN|DELETE FROM|UPDATE\s+\w+\s+SET/i.test(up)) {
    throw new Error('023 must be additive only');
  }
  for (const needle of ['DROP TABLE IF EXISTS stock_lot_allocations', 'DROP TABLE IF EXISTS stock_lots',
    'DROP COLUMN IF EXISTS lot_id', 'DROP COLUMN IF EXISTS shelf_life_days']) {
    if (!down.includes(needle)) throw new Error(`023 down missing ${needle}`);
  }
  eq(PR.isKnownApiFamily('/api/inventory/lots'), 'true');
  eq(PR.requirementFor('/api/inventory/lots', 'GET').anyOf.includes('inventory:view'), 'true');
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
