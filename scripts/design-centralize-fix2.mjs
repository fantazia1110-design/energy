// يصلّح P['k'] اللي اتزرع جوّه نص (سطر باقتباسات فردية) -> var(--p-k)
import fs from 'fs';
import path from 'path';
const files = [];
function walk(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) { if (!['node_modules', '.next', 'out'].includes(f.name)) walk(p); continue; }
    if (/\.(ts|tsx)$/.test(f.name)) files.push(p);
  }
}
walk('src');
const count = (s, ch) => (s.match(new RegExp(`\\${ch}`, 'g')) || []).length;
let fixed = 0, remaining = 0;
for (const f of files) {
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  let changed = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!l.includes("P['")) continue;
    const q = count(l, "'");
    if (q % 2 === 1) { lines[i] = l.replace(/P\['([^']+)'\]/g, (_, k) => `var(--p-${k})`); changed = true; }
  }
  if (changed) { fs.writeFileSync(f, lines.join('\n')); fixed++; }
  for (const l of lines) if (l.includes("P['") && count(l, "'") % 2 === 1) remaining++;
}
console.log('ملفات اتصلحت:', fixed, '| سطور لسه مكسورة:', remaining);
