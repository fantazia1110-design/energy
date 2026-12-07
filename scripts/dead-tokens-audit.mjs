#!/usr/bin/env node
/**
 * ============================================================================
 * BRAVO — تدقيق التوكنات الميتة (المرحلة ٤ / الجزء ١)
 * ----------------------------------------------------------------------------
 * بيبني خريطة كاملة لكل توكن CSS معرّف في `src/**` وبيعدّ كل مستهلكينه:
 *   1. `var(--x)` في CSS.
 *   2. `var(--x)` / `'--x'` / `setProperty('--x')` / `getPropertyValue('--x')` في TS/TSX/JS.
 *   3. `P['key']` لملفات اللوحة `--p-*` (الاستهلاك عن طريق `palette.ts`).
 *   4. `PALETTE_USAGE` (محرر الألوان) — مفاتيح اللوحة و الأسماء الدلالية.
 * مابيحذفش حاجة: بيطلّع تقرير بس. الحذف في `prune-dead-tokens.mjs`.
 *
 *   node scripts/dead-tokens-audit.mjs            # ملخص
 *   node scripts/dead-tokens-audit.mjs --write    # يكتب docs/architecture/dead-tokens-report.md
 *   node scripts/dead-tokens-audit.mjs --json     # /tmp/dead-tokens.json
 * ============================================================================
 */
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = process.cwd();
const SRC = join(ROOT, 'src');
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(SRC);
const cssFiles = files.filter((f) => f.endsWith('.css'));
const codeFiles = files.filter((f) => /\.(tsx?|jsx?|mjs|cjs)$/.test(f));
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

const cssEntries = cssFiles.map((f) => ({ f: relative(ROOT, f).replaceAll('\\', '/'), s: stripComments(readFileSync(f, 'utf8')) }));
const codeEntries = codeFiles.map((f) => ({ f: relative(ROOT, f).replaceAll('\\', '/'), s: readFileSync(f, 'utf8') }));
const cssAll = cssEntries.map((e) => e.s).join('\n');
const codeAll = codeEntries.map((e) => e.s).join('\n');

/* ── تعريفات ── */
const defs = new Map();
for (const { f, s } of cssEntries) {
  s.split('\n').forEach((line, i) => {
    for (const m of line.matchAll(/(^|[;{}\s])(--[a-zA-Z0-9_-]+)\s*:/g)) {
      const t = m[2];
      if (!defs.has(t)) defs.set(t, []);
      defs.get(t).push(`${f}:${i + 1}`);
    }
  });
}

/* ── محرر الألوان / مركز التحكم ── */
const usageSrc = readFileSync(join(ROOT, 'src/design/system/palette-usage.ts'), 'utf8');
const usageKeys = new Set([...usageSrc.matchAll(/key:\s*'([^']+)'/g)].map((m) => m[1]));
const usageNames = new Set([...usageSrc.matchAll(/'(--[a-z0-9-]+)'/g)].map((m) => m[1]));

const count = (hay, re) => (hay.match(re) || []).length;
const rows = [];
for (const t of defs.keys()) {
  const esc = t.replace(/[-]/g, '\\-');
  const varRe = new RegExp(`var\\(\\s*${esc}\\s*[,)]`, 'g');
  const quoteRe = new RegExp(`['"\`]${esc}['"\`]`, 'g');
  const cssRefs = count(cssAll, varRe);
  const codeRefs = count(codeAll, varRe) + count(codeAll, quoteRe);
  let pKey = 0;
  let usageKey = false;
  if (t.startsWith('--p-')) {
    const key = t.slice(4);
    pKey = count(codeAll, new RegExp(`P\\[\\s*['"\`]${key}['"\`]\\s*\\]`, 'g'));
    usageKey = usageKeys.has(key);
  }
  rows.push({ t, defs: defs.get(t), cssRefs, codeRefs, pKey, usageKey, usageName: usageNames.has(t) });
}
const isDead = (r) => r.cssRefs === 0 && r.codeRefs === 0 && r.pKey === 0 && !r.usageKey && !r.usageName;
const dead = rows.filter(isDead);

const family = (t) => {
  if (t.startsWith('--p-')) return '--p-*';
  const m = t.match(/^--([a-z]+(?:-[a-z]+)?)-/);
  return m ? `--${m[1]}-*` : 'أخرى';
};
const famCount = {};
for (const r of dead) famCount[family(r.t)] = (famCount[family(r.t)] || 0) + 1;
const fileCount = {};
for (const r of dead) for (const d of r.defs) { const f = d.split(':')[0]; fileCount[f] = (fileCount[f] || 0) + 1; }

const summary = {
  tokens: rows.length,
  defs: [...defs.values()].reduce((a, b) => a + b.length, 0),
  dead: dead.length,
  families: Object.entries(famCount).sort((a, b) => b[1] - a[1]),
  files: Object.entries(fileCount).sort((a, b) => b[1] - a[1]),
  deadTokens: dead.map((r) => ({ t: r.t, defs: r.defs })),
};

if (process.argv.includes('--json')) {
  writeFileSync('/tmp/dead-tokens.json', JSON.stringify(summary, null, 1));
  console.log('✓ /tmp/dead-tokens.json');
}
if (process.argv.includes('--write')) {
  const p = join(ROOT, 'docs/architecture/dead-tokens-report.md');
  mkdirSync(join(ROOT, 'docs/architecture'), { recursive: true });
  const lines = [
    '# تقرير تدقيق التوكنات (المرحلة ٤ — الجزء ١)',
    '',
    `مولَّد بواسطة: \`node scripts/dead-tokens-audit.mjs --write\` · التاريخ: ${new Date().toISOString().slice(0, 10)}`,
    '',
    '## المنهج',
    'لكل توكن معرّف في `src/**/*.css` بنعدّ المستهلكين الأربعة التالية أسماؤهم:',
    '`var(--x)` في CSS · `var(--x)`/`\'--x\'` في TS/TSX/JS · `P[\'key\']` لمفاتيح `--p-*` · `PALETTE_USAGE` (محرر الألوان).',
    'التوكن اللي عدّاده صفر في الأربعة كلهم = **ميت**، والباقي **مستهلك** ومش بنلمسه.',
    '',
    '## الإجمالي',
    `| المقياس | العدد |`,
    `|---|---|`,
    `| توكنات فريدة معرّفة | ${summary.tokens} |`,
    `| تعريفات (مع التكرار بين الملفات) | ${summary.defs} |`,
    `| **ميت (صفر مستهلك)** | **${summary.dead}** |`,
    `| مستهلك (محتفظ به) | ${summary.tokens - summary.dead} |`,
    '',
    '## التوزيع بالعائلة',
    '| العائلة | عدد الميت |',
    '|---|---|',
    ...summary.families.map(([k, v]) => `| \`${k}\` | ${v} |`),
    '',
    '## التوزيع بالملف',
    '| الملف | تعريفات ميتة |',
    '|---|---|',
    ...summary.files.map(([k, v]) => `| \`${k}\` | ${v} |`),
    '',
    '## قائمة التوكنات الميتة',
    ...summary.deadTokens.map((d) => `- \`${d.t}\` — ${d.defs.join(' · ')}`),
    '',
  ];
  writeFileSync(p, lines.join('\n'));
  console.log('✓ docs/architecture/dead-tokens-report.md');
}
console.log(`توكنات: ${summary.tokens} · تعريفات: ${summary.defs} · ميت: ${summary.dead}`);
console.log('عائلات:', summary.families.slice(0, 8).map(([k, v]) => `${k}=${v}`).join(' · '));
console.log('ملفات:', summary.files.slice(0, 6).map(([k, v]) => `${k.split('/').pop()}=${v}`).join(' · '));
