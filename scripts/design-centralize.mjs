// يجمّع كل قيمة لون/ظل/مقاس مكتوبة يدوي في مصدر واحد (src/design/system)
// ويستبدل كل ظهور ليها في بقية الملفات بمرجع للتوكن. تشغيل مرة واحدة (أداة ترحيل).
// الاستخدام: node scripts/design-centralize.mjs [--dry]
import fs from 'fs';
import path from 'path';

const ROOT = 'src';
const SYSTEM = path.join(ROOT, 'design', 'system');
const dry = process.argv.includes('--dry');
const files = [];
function walk(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) {
      if (['node_modules', '.next', 'out'].includes(f.name)) continue;
      walk(p);
      continue;
    }
    if (/\.(css|ts|tsx)$/.test(f.name)) files.push(p);
  }
}
walk(ROOT);

const keyOf = (v) => v.replace(/^#/, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
const COLORS = [
  /#[0-9a-fA-F]{8}\b/g,
  /#[0-9a-fA-F]{6}\b/g,
  /#[0-9a-fA-F]{3}\b/g,
  /rgba?\(\s*[\d.]+%?\s*[, ]\s*[\d.]+%?\s*[, ]\s*[\d.]+%?\s*(?:[,/]\s*[\d.]+%?\s*)?\)/g,
  /oklch\([^)]*\)/g,
  /hsla?\([^)]*\)/g,
];
const registry = new Map(); // key -> value
// لو اللوحة موجودة من تشغيل سابق، نبدأ منها عشان ما نضيّعش توكنات مستخدمة.
const prevPath = path.join(SYSTEM, 'palette.ts');
if (fs.existsSync(prevPath)) {
  const prev = fs.readFileSync(prevPath, 'utf8');
  for (const m of prev.matchAll(/^\s*'([^']+)':\s*'([^']*)',$/gm)) registry.set(m[1], m[2]);
}
const hits = new Map(); // file -> count

function collect(src, isCss) {
  const found = [];
  for (const re of COLORS) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(src))) {
      const v = m[0];
      if (isCss && /url\(\s*$/.test(src.slice(Math.max(0, m.index - 6), m.index))) continue;
      found.push({ start: m.index, end: m.index + v.length, value: v });
    }
  }
  return found;
}

const plan = [];
for (const f of files) {
  if (f.startsWith(SYSTEM)) continue;
  const src = fs.readFileSync(f, 'utf8');
  const isCss = f.endsWith('.css');
  const found = collect(src, isCss);
  if (!found.length) continue;
  hits.set(f, found.length);
  for (const h of found) {
    const key = keyOf(h.value);
    if (!registry.has(key)) registry.set(key, h.value);
    else if (registry.get(key) !== h.value) {
      // تعارض في التسمية: أضف لاحقة
      let i = 2;
      while (registry.has(`${key}-${i}`) && registry.get(`${key}-${i}`) !== h.value) i++;
      registry.set(`${key}-${i}`, h.value);
      h.key = `${key}-${i}`;
    }
    h.key = h.key || key;
  }
  plan.push({ file: f, isCss, found });
}

const sortedKeys = [...registry.keys()].sort();
console.log(`ملفات متأثرة: ${plan.length} | قيم مختلفة: ${sortedKeys.length} | إجمالي الظهور: ${[...hits.values()].reduce((a, b) => a + b, 0)}`);
for (const [f, n] of [...hits.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(`  ${n}  ${f}`);

if (dry) process.exit(0);

// 1) ملف القيم الخام (CSS)
const cssLines = sortedKeys.map((k) => `  --p-${k}: ${registry.get(k)};`);
fs.writeFileSync(
  path.join(SYSTEM, 'palette.css'),
  `/* ============================================================
   BRAVO — لوحة القيم الخام الوحيدة (مولّدة بأداة الترحيل)
   كل لون/ظل/تعبئة مستخدم في البرنامج له توكن --p-* هنا.
   ممنوع كتابة قيمة خام في أي ملف بره src/design/system.
   ============================================================ */
:root {
${cssLines.join('\n')}
}
`
);

// 2) نفس القيم لملفات TS/TSX (لأن بعض القيم تُمرّر لكود يحسبها)
fs.writeFileSync(
  path.join(SYSTEM, 'palette.ts'),
  `/* مولّد آليًا — القيم الخام الوحيدة للبرنامج. لا تُعدّل يدويًا. */
export const P = {
${sortedKeys.map((k) => `  '${k}': '${registry.get(k)}',`).join('\n')}
} as const;
export type PaletteKey = keyof typeof P;
`
);

// 3) إعادة كتابة الملفات
let changed = 0;
for (const { file, isCss, found } of plan) {
  let src = fs.readFileSync(file, 'utf8');
  found.sort((a, b) => b.start - a.start);
  for (const h of found) {
    const rep = isCss ? `var(--p-${h.key})` : `P['${h.key}']`;
    src = src.slice(0, h.start) + rep + src.slice(h.end);
  }
  if (!isCss) {
    const rel = path.relative(path.dirname(file), SYSTEM).replace(/\\/g, '/');
    const imp = `import { P } from '${rel.startsWith('.') ? rel : './' + rel}/palette';\n`;
    if (!src.includes("/palette'")) {
      const useClient = /^('use client';|"use client";)\n/.exec(src);
      if (useClient) src = src.replace(useClient[0], useClient[0] + imp);
      else src = imp + src;
    }
  }
  fs.writeFileSync(file, src);
  changed++;
}
console.log(`اتكتبوا: ${changed} ملف + palette.css + palette.ts`);
