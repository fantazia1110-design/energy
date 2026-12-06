/**
 * يسرد مسارات DOM الموجودة في لقطة واحدة فقط (عناصر أُضيفت/حُذفت).
 *
 *   node scripts/tests/visual-parity-only-paths.cjs <before.json> <after.json> <route>
 */
const fs = require('fs');
const [aFile, bFile, route] = process.argv.slice(2);
if (!aFile || !bFile || !route) {
  console.log('usage: node visual-parity-only-paths.cjs <before.json> <after.json> <route>');
  process.exit(2);
}
const a = JSON.parse(fs.readFileSync(aFile, 'utf8'))[route];
const b = JSON.parse(fs.readFileSync(bFile, 'utf8'))[route];
if (!a || !b) throw new Error('route not found: ' + route);
const onlyA = Object.keys(a).filter((k) => !(k in b));
const onlyB = Object.keys(b).filter((k) => !(k in a));
console.log('route', route, 'nodes', Object.keys(a).length, '->', Object.keys(b).length);
console.log('only in A (' + onlyA.length + '):');
for (const p of onlyA) console.log('  ' + p);
console.log('only in B (' + onlyB.length + '):');
for (const p of onlyB) console.log('  ' + p);
