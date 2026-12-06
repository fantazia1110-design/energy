// إصلاح نتائج الترحيل: يصلّح الاقتباس حوالين P[...] ويحوّل القيم المدمجة جوه نص CSS لـ var(--p-*)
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

let fixed = 0;
for (const f of files) {
  let s = fs.readFileSync(f, 'utf8');
  const before = s;
  // 1) 'P['k']' -> P['k']   (الحالة الكاملة)
  s = s.replace(/(['"`])P\['([^']+)'\]\1/g, "P['$2']");
  // 2) في tsx: أي P['k'] جوّه نص أطول يبقى var(--p-k)
  if (f.endsWith('.tsx')) {
    s = s.replace(/(['"`])((?:\\.|(?!\1)[^\\])*)\1/g, (m, q, body) => {
      if (!body.includes("P['")) return m;
      return q + body.replace(/P\['([^']+)'\]/g, (_, k) => `var(--p-${k})`) + q;
    });
  }
  if (s !== before) { fs.writeFileSync(f, s); fixed++; }
}
console.log('اتصلحوا:', fixed);
