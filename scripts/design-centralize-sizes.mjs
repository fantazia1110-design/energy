// ترحيل المقاسات المكتوبة يدوي (px / rem) إلى توكنات في src/design/system/scale.css + scale.ts
// بيستثني استعلامات الوسائط (@media/@supports/@container) لأن var() مش مسموح فيها.
import fs from 'fs';
import path from 'path';

const SYSTEM = 'src/design/system';
const dry = process.argv.includes('--dry');
const KEY = (n, u) => `${u}-${n.replace('.', '-')}`;

const files = [];
function walk(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) { if (!['node_modules', '.next', 'out'].includes(f.name)) walk(p); continue; }
    if (/\.(css|ts|tsx)$/.test(f.name)) files.push(p);
  }
}
walk('src');

const registry = new Map();
const prevPath = path.join(SYSTEM, 'scale.ts');
if (fs.existsSync(prevPath)) {
  for (const m of fs.readFileSync(prevPath, 'utf8').matchAll(/^\s*'([^']+)':\s*'([^']*)',$/gm)) registry.set(m[1], m[2]);
}

const RE = /(?<![a-zA-Z0-9-])(\d+(?:\.\d+)?)(px|rem)(?![a-zA-Z0-9])/g;
const QUERY = /^\s*@(media|supports|container|custom-media|import)/;
let touched = 0, total = 0;

for (const f of files) {
  if (f.startsWith(SYSTEM)) continue;
  const src = fs.readFileSync(f, 'utf8');
  const lines = src.split('\n');
  let changed = false;
  for (let i = 0; i < lines.length; i++) {
    if (f.endsWith('.css') && QUERY.test(lines[i])) continue;
    const out = lines[i].replace(RE, (m, n, u) => {
      const k = KEY(n, u);
      if (!registry.has(k)) registry.set(k, m);
      total++;
      return `var(--p-${k})`;
    });
    if (out !== lines[i]) { lines[i] = out; changed = true; }
  }
  if (changed) { if (!dry) fs.writeFileSync(f, lines.join('\n')); touched++; }
}

const keys = [...registry.keys()].sort((a, b) => {
  const na = parseFloat(registry.get(a)), nb = parseFloat(registry.get(b));
  if (a.startsWith('px') !== b.startsWith('px')) return a.startsWith('px') ? -1 : 1;
  return na - nb;
});
console.log(`ملفات: ${touched} | استبدالات: ${total} | توكنات مقاس: ${keys.length}`);
if (dry) process.exit(0);

fs.writeFileSync(
  path.join(SYSTEM, 'scale.css'),
  `/* ============================================================
   BRAVO — سلّم المقاسات الوحيد (مولّد بأداة الترحيل)
   كل مقاس px/rem مستخدم في البرنامج له توكن --p-* هنا.
   المقاسات الدلالية (--sys-*) في tokens.css بتشاور على القيم دي.
   ============================================================ */
:root {
${keys.map((k) => `  --p-${k}: ${registry.get(k)};`).join('\n')}
}
`
);
fs.writeFileSync(
  path.join(SYSTEM, 'scale.ts'),
  `/* مولّد آليًا — سلّم المقاسات الوحيد. لا تُعدّل يدويًا. */\nexport const S = {\n${keys
    .map((k) => `  '${k}': '${registry.get(k)}',`)
    .join('\n')}\n} as const;\n`
);
console.log('اتكتب scale.css + scale.ts');
