#!/usr/bin/env node
/**
 * ============================================================================
 * BRAVO — مولّد اللوحة (المصدر الوحيد للألوان)
 * ----------------------------------------------------------------------------
 * المصدر الرسمي: توكنات `--p-*` داخل `src/design/styles/01-tokens.css`.
 * المخرَج:       `src/design/system/palette.ts` — ملف مُولَّد، ممنوع تحريره يدويًا.
 *
 * الأوامر:
 *   npm run palette:gen     # يكتب palette.ts من المصدر
 *   npm run palette:check   # يفشل لو الملف انحرف عن المصدر (يُشغَّل في البوابات)
 *
 * القاعدة: أي قيمة لون جديدة لازم تتضاف كتوكن `--p-*` في المصدر الأول،
 * وبعدها تتولّد نسخة TypeScript تلقائيًا. ممنوع نسخ HEX يدويًا في أي ملف.
 * ============================================================================
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = join(ROOT, 'src/design/styles/01-tokens.css');
const OUT = join(ROOT, 'src/design/system/palette.ts');

/** يقرأ كل توكنات --p-* بالقيم الخام من طبقة التوكنات. */
function readPaletteTokens(css) {
  const tokens = new Map();
  const re = /^\s*--p-([a-zA-Z0-9-]+):\s*([^;]+);/gm;
  let m;
  while ((m = re.exec(css))) {
    const key = m[1];
    const value = m[2].trim();
    /* قيم اللون الخام فقط: hex / rgb / hsl. أي توكن تاني (مقاسات، مسافات)
       بيبقى في ملفه، لكنه مش «لون» فمش من شغل المولّد. */
    if (!/^(#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\(|oklch\()/.test(value)) continue;
    if (tokens.has(key) && tokens.get(key) !== value) {
      throw new Error(`توكن مكرّر بقيمتين مختلفتين: --p-${key}`);
    }
    tokens.set(key, value);
  }
  return tokens;
}

function render(tokens) {
  const keys = [...tokens.keys()].sort((a, b) => a.localeCompare(b, 'en'));
  const body = keys
    .map((k) => `  '${k}': '${tokens.get(k)}',`)
    .join('\n');
  return `/* ⚠️ ملف مُولَّد آليًا — لا تُحرّره يدويًا.
 * المصدر الوحيد: توكنات --p-* في src/design/styles/01-tokens.css
 * التوليد: npm run palette:gen   ·   التحقق: npm run palette:check
 * عدد التوكنات: ${keys.length}
 */
export const P = {
${body}
} as const;

export type PaletteKey = keyof typeof P;
`;
}

const tokens = readPaletteTokens(readFileSync(SOURCE, 'utf8'));
const next = render(tokens);
const mode = process.argv.includes('--check') ? 'check' : 'gen';

if (mode === 'check') {
  let current = '';
  try {
    current = readFileSync(OUT, 'utf8');
  } catch {
    console.error('✖ palette:check — ملف palette.ts مفقود، شغّل npm run palette:gen');
    process.exit(1);
  }
  if (current !== next) {
    console.error('✖ palette:check — palette.ts مش متطابق مع مصدر --p-* في 01-tokens.css');
    console.error('  شغّل: npm run palette:gen');
    process.exit(1);
  }
  console.log(`✓ palette:check — ${tokens.size} توكن مولَّد من المصدر الرسمي، مفيش انحراف.`);
} else {
  writeFileSync(OUT, next);
  console.log(`✓ palette:gen — اتكتب src/design/system/palette.ts (${tokens.size} توكن).`);
}
