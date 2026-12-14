// ============================================================
// BRAVO — مولّد نسخة TypeScript من لوحة الألوان
// ------------------------------------------------------------
// المصدر الوحيد للقيم الخام هو الطبقة الأولى من نظام الستايل:
// src/design/styles/01-tokens.css (أول بلوك :root = لوحة --p-*).
// الملف ده بيولّد منه src/design/system/palette.ts (خريطة P) عشان
// النسختين ميقدروش ينحرفوا عن بعض.
//
//   node scripts/gen-palette-ts.mjs          # يكتب palette.ts
//   node scripts/gen-palette-ts.mjs --check  # يفشل لو palette.ts قديم
// ============================================================
import fs from 'fs';
import path from 'path';

const CSS = path.join('src', 'design', 'styles', '01-tokens.css');
const TS = path.join('src', 'design', 'system', 'palette.ts');
const HEADER = '/* مولّد آليًا — القيم الخام الوحيدة للبرنامج. لا تُعدّل يدويًا. */';

function generate() {
  const css = fs.readFileSync(CSS, 'utf8');
  const root = css.slice(css.indexOf(':root'));
  const body = root.slice(root.indexOf('{') + 1, root.indexOf('}'));
  const rows = [];
  for (const line of body.split('\n')) {
    const m = line.match(/^\s*--p-([^:\s]+)\s*:\s*(.+?)\s*;\s*$/);
    if (!m) continue;
    const key = m[1];
    const value = m[2];
    rows.push(`  '${key}': '${value}',`);
  }
  return `${HEADER}\nexport const P = {\n${rows.join('\n')}\n} as const;\nexport type PaletteKey = keyof typeof P;\n`;
}

const next = generate();
const check = process.argv.includes('--check');

if (check) {
  const current = fs.existsSync(TS) ? fs.readFileSync(TS, 'utf8') : '';
  if (current !== next) {
    console.error('✖ palette.ts مش مطابق لـpalette.css — شغّل: node scripts/gen-palette-ts.mjs');
    process.exit(1);
  }
  console.log('✓ palette.ts مطابق لـpalette.css');
  process.exit(0);
}

fs.writeFileSync(TS, next);
console.log(`✓ اتكتب ${TS} (${next.split('\n').length - 5} مفتاح)`);
