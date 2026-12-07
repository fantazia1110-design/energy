#!/usr/bin/env node
/**
 * ============================================================================
 * BRAVO — حارس «مصدر لون واحد»
 * ----------------------------------------------------------------------------
 * يمنع رجوع أي نسخة ألوان مكرّرة بعد المرحلة الثانية:
 *   ١) `palette.ts` لازم يطابق مخرَج المولّد من توكنات `--p-*` (palette:gen).
 *   ٢) ممنوع أي قيمة لون مكتوبة يدويًا (hex / rgb() / hsl() / oklch()) في أي
 *      ملف TypeScript أو TSX — اللوحة المولَّدة هي الاستثناء الوحيد.
 *   ٣) ممنوع أي قيمة لون مكتوبة يدويًا في CSS خارج تعريفات `--p-*`
 *      (الطبقة 01 هي المصدر الرسمي، وباقي الطبقات تقرأ منها).
 *
 * التشغيل: npm run colors:source   (ومندرجة داخل verify)
 * ============================================================================
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const ROOT = resolve(process.cwd());
const PALETTE_TS = 'src/design/system/palette.ts';
const PALETTE_CSS = 'src/design/styles/01-tokens.css';

const HEX = /#[0-9a-fA-F]{3,8}\b/;
const FUNC = /\b(?:rgba?|hsla?|oklch)\(\s*[\d.]+/;

const walk = (dir, acc = []) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (p.includes('node_modules') || p.includes('.next') || p.includes('.git')) continue;
      walk(p, acc);
    } else acc.push(p);
  }
  return acc;
};

const problems = [];

/* ١) توليد اللوحة مطابق للمصدر */
try {
  execFileSync(process.execPath, ['scripts/palette-gen.mjs', '--check'], { cwd: ROOT, stdio: 'pipe' });
} catch (err) {
  problems.push('palette.ts مش مطابق لمصدر --p-* (شغّل: npm run palette:gen) — ' + String(err.stdout || '').trim());
}

/* ٢) TS/TSX — ممنوع لون مكتوب يدويًا */
const codeFiles = walk(join(ROOT, 'src')).filter((f) => /\.(ts|tsx)$/.test(f));
for (const file of codeFiles) {
  const rel = relative(ROOT, file).replaceAll('\\', '/');
  if (rel === PALETTE_TS) continue;
  const text = readFileSync(file, 'utf8');
  text.split('\n').forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, '').replace(/\/\*.*?\*\//g, '');
    if (HEX.test(code) || FUNC.test(code)) {
      problems.push(`${rel}:${i + 1} قيمة لون يدوية → ${line.trim().slice(0, 90)}`);
    }
  });
}

/* ٣) CSS — القيم الخام مسموحة في تعريفات --p-* فقط */
const cssFiles = walk(join(ROOT, 'src')).filter((f) => f.endsWith('.css'));
for (const file of cssFiles) {
  const rel = relative(ROOT, file).replaceAll('\\', '/');
  const text = readFileSync(file, 'utf8');
  text.split('\n').forEach((line, i) => {
    if (/^\s*--p-[a-zA-Z0-9-]+\s*:/.test(line)) return; // تعريف اللوحة الرسمي
    if (/^\s*(\/\*|\*|\*\/)/.test(line.trim()) || line.trim().startsWith('/*')) return; // تعليق
    const code = line.replace(/\/\*.*?\*\//g, '');
    if (HEX.test(code) || FUNC.test(code)) {
      const where = rel === PALETTE_CSS ? `${rel}:${i + 1}` : `${rel}:${i + 1}`;
      problems.push(`${where} قيمة لون يدوية → ${line.trim().slice(0, 90)}`);
    }
  });
}

if (problems.length) {
  console.error(`✖ colors:source — ${problems.length} مخالفة (مصدر الألوان مش واحد):`);
  for (const p of problems.slice(0, 20)) console.error('   · ' + p);
  process.exit(1);
}
console.log('✓ colors:source — مصدر لون واحد: palette.ts مولَّد من --p-*، وصفر قيم يدوية في TS/CSS.');
