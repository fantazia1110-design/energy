/** يقارن لقطتين من visual-parity-snapshot.cjs ويطبع الفروق لكل عنصر/خاصية. */
const fs = require('fs');

const [before, after] = process.argv.slice(2);
if (!before || !after) throw new Error('usage: node scripts/tests/visual-parity-diff.cjs before.json after.json');

const a = JSON.parse(fs.readFileSync(before, 'utf8'));
const b = JSON.parse(fs.readFileSync(after, 'utf8'));
const PROPS = ['color', 'backgroundColor', 'backgroundImage', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'boxShadow', 'fill', 'stroke', 'opacity', 'outlineColor', 'fontSize', 'fontWeight', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'display', 'gap', 'rowGap', 'columnGap', 'borderRadius', 'width', 'height', 'minWidth', 'minHeight', 'lineHeight', 'textAlign', 'position', 'flexDirection', 'alignItems', 'justifyContent', 'gridTemplateColumns'];

let totalDiffs = 0;
const summary = [];
for (const key of Object.keys(a)) {
  if (!b[key]) { summary.push(`${key}: MISSING_IN_AFTER`); continue; }
  const am = a[key];
  const bm = b[key];
  const diffs = [];
  for (const path of new Set([...Object.keys(am), ...Object.keys(bm)])) {
    const va = am[path];
    const vb = bm[path];
    if (va === vb) continue;
    if (va === undefined) { diffs.push({ path, only: 'after' }); continue; }
    if (vb === undefined) { diffs.push({ path, only: 'before' }); continue; }
    const pa = va.split('|');
    const pb = vb.split('|');
    const changed = {};
    for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
      if (pa[i] !== pb[i]) changed[PROPS[i] || `extra${i}`] = [pa[i], pb[i]];
    }
    diffs.push({ path, changed });
  }
  totalDiffs += diffs.length;
  summary.push(`${key}: ${diffs.length ? diffs.length + ' element(s) differ' : 'identical'}`);
  if (diffs.length && diffs.length <= 40) {
    for (const d of diffs.slice(0, 25)) console.log(`  ${key} ${d.path} ${JSON.stringify(d)}`);
  }
}
console.log(summary.join('\n'));
console.log(`TOTAL differing elements = ${totalDiffs}`);
process.exitCode = totalDiffs ? 1 : 0;
