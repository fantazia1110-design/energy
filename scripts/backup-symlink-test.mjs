const { resolveContained } = await import('./backup-guard.mjs');
const ROOT = process.argv[2];
const cases = [
  ['regular', 'real/nested/x.txt', true],
  ['junction-escape', 'junction/victim.txt', false],
  ['junction-target-realpath-equal-root-edge', 'real/x.txt', true],
];
let pass = 0, fail = 0;
for (const [name, input, expectOk] of cases) {
  const r = resolveContained(ROOT, input);
  const ok = !!r === expectOk;
  console.log(ok ? 'PASS' : 'FAIL', '-', name, '->', r ? r.abs : 'REJECTED');
  if (ok) pass++; else fail++;
}
process.exit(fail === 0 ? 0 : 1);
