/**
 * تقرير مفصّل لفروق مسار واحد بين لقطتَي `visual-parity-snapshot.cjs`.
 *
 *   node scripts/tests/visual-parity-route-diff.cjs <before.json> <after.json> <route>
 *
 * يعرض لكل خاصية عدد العناصر المختلفة + أول مثال (قبل → بعد) مع مسار DOM.
 */
const fs = require('fs');
const [aFile, bFile, route] = process.argv.slice(2);
if (!aFile || !bFile || !route) {
  console.log('usage: node visual-parity-route-diff.cjs <before.json> <after.json> <route>');
  process.exit(2);
}
const a = JSON.parse(fs.readFileSync(aFile, 'utf8'))[route];
const b = JSON.parse(fs.readFileSync(bFile, 'utf8'))[route];
const PROPS = ['color', 'backgroundColor', 'backgroundImage', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'boxShadow', 'fill', 'stroke', 'opacity', 'outlineColor', 'fontSize', 'fontWeight', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'display', 'gap', 'rowGap', 'columnGap', 'borderRadius', 'width', 'height', 'minWidth', 'minHeight', 'lineHeight', 'textAlign', 'position', 'flexDirection', 'alignItems', 'justifyContent', 'gridTemplateColumns'];
if (!a || !b) throw new Error('route not found: ' + route);
const counts = new Map();
const samples = new Map();
let onlyA = 0;
let onlyB = 0;
for (const p of new Set([...Object.keys(a), ...Object.keys(b)])) {
  const va = a[p];
  const vb = b[p];
  if (va === undefined) { onlyB += 1; continue; }
  if (vb === undefined) { onlyA += 1; continue; }
  if (va === vb) continue;
  const pa = va.split('|');
  const pb = vb.split('|');
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    if (pa[i] === pb[i]) continue;
    const key = PROPS[i] || `extra${i}`;
    counts.set(key, (counts.get(key) || 0) + 1);
    if (!samples.has(key)) samples.set(key, { path: p, from: pa[i], to: pb[i] });
  }
}
console.log(`route=${route} onlyBefore=${onlyA} onlyAfter=${onlyB} nodes before=${Object.keys(a).length} after=${Object.keys(b).length}`);
for (const [k, v] of [...counts.entries()].sort((x, y) => y[1] - x[1])) {
  const s = samples.get(k);
  console.log(`${String(v).padStart(5)} ${k}: ${JSON.stringify(s.from)} -> ${JSON.stringify(s.to)}  @ ${s.path.slice(-90)}`);
}
