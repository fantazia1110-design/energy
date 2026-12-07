// ============================================================
// BRAVO — مولّد خريطة استخدام اللوحة
// ------------------------------------------------------------
// بيقرأ palette.css وtokens.css (الطبقة الدلالية) ويطلّع
// src/design/system/palette-usage.ts: كل توكن في اللوحة، قيمته،
// والطبقات الدلالية اللي بتشاور عليه. ده اللي واجهة التحكم بتقرأ منه.
//
//   node scripts/gen-palette-usage.mjs
//   node scripts/gen-palette-usage.mjs --check
// ============================================================
import fs from 'fs';
import path from 'path';

/* المصدر الحقيقي بعد توحيد الطبقات (B56/B57): توكنات --p-* في طبقة التوكنات،
   والطبقة الدلالية هي أي تعريف --ds/--sys/--ui بيساوي var(--p-*) في نفس الطبقات.
   (الملفات القديمة palette.css/tokens.css اتدمجت في src/design/styles). */
const PALETTE = path.join('src', 'design', 'styles', '01-tokens.css');
const SEMANTIC_DIRS = [path.join('src', 'design', 'styles'), path.join('src', 'design', 'screens')];
const SEMANTIC = SEMANTIC_DIRS.flatMap((d) =>
  fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith('.css')).map((f) => path.join(d, f)) : [],
);
const OUT = path.join('src', 'design', 'system', 'palette-usage.ts');
const HEADER = '/* مولّد آليًا من palette.css وtokens.css — لا تُعدّل يدويًا. شغّل: node scripts/gen-palette-usage.mjs */';

const palette = new Map();
for (const m of fs.readFileSync(PALETTE, 'utf8').matchAll(/--p-([^:\s]+)\s*:\s*([^;]+);/g)) palette.set(m[1], m[2].trim());

const usage = new Map();
for (const file of SEMANTIC) {
  if (!fs.existsSync(file)) continue;
  for (const m of fs.readFileSync(file, 'utf8').matchAll(/(--(?:ds|sys|ui)-[a-z0-9-]+)\s*:\s*var\(--p-([a-z0-9-]+)\)\s*;/g)) {
    const [, semantic, key] = m;
    if (!usage.has(key)) usage.set(key, new Set());
    usage.get(key).add(semantic);
  }
}

const rows = [...usage.entries()]
  .filter(([key]) => palette.has(key))
  .sort((a, b) => (a[0] < b[0] ? -1 : 1))
  .map(([key, sem]) => {
    const semantics = [...sem].sort();
    return `  { key: '${key}', semantics: [${semantics.map((s) => `'${s}'`).join(', ')}] },`;
  });

const out = `${HEADER}
export interface PaletteUsage {
  key: string;
  semantics: string[];
}

export const PALETTE_USAGE: PaletteUsage[] = [
${rows.join('\n')}
];
`;

const check = process.argv.includes('--check');
if (check) {
  const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (current !== out) {
    console.error('✖ palette-usage.ts مش مطابق — شغّل: node scripts/gen-palette-usage.mjs');
    process.exit(1);
  }
  console.log(`✓ palette-usage.ts مطابق (${usage.size} توكن)`);
  process.exit(0);
}
fs.writeFileSync(OUT, out);
console.log(`✓ اتكتب ${OUT} (${usage.size} توكن مستخدم)`);
