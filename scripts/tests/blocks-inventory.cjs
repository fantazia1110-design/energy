#!/usr/bin/env node
/**
 * جرد الكتل (م1) — قراءة فقط.
 *
 * يقيس ثلاث طبقات:
 *   1) استخدام المكوّنات المشتركة (src/components/ui + src/design/primitives).
 *   2) بصمات الأشكال المكرّرة: classNames حرفية متطابقة في 3 ملفات أو أكثر،
 *      حوارات يدوية (fixed/portal بدون Modal)، فلاتر بحث يدوية، جداول يدوية،
 *      حالات فاضي/تحميل يدوية، وتعريفات محلية بأسماء كتل.
 *   3) عدّادات مرجعية للتحقق من أثر أي دفعة إصلاح لاحقة.
 *
 * الاستخدام:
 *   node scripts/tests/blocks-inventory.cjs            # ملخص بشري
 *   node scripts/tests/blocks-inventory.cjs --json     # JSON كامل
 *
 * لا يكتب أي ملف، ولا يعدّل أي شيء.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const JSON_MODE = process.argv.includes('--json');

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else if (/\.(tsx|ts)$/.test(entry.name)) out.push(p);
  }
  return out;
}

const allFiles = walk(SRC);
const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');
const appFiles = allFiles.filter((f) => !rel(f).startsWith('src/design/'));
const texts = new Map(appFiles.map((f) => [f, fs.readFileSync(f, 'utf8')]));

/* ── 1) استخدام مكوّنات ui ─────────────────────────────────────────── */
const uiNames = fs
  .readdirSync(path.join(SRC, 'components/ui'))
  .filter((f) => f.endsWith('.tsx'))
  .map((f) => f.replace(/\.tsx$/, ''));
const uiUsage = new Map(uiNames.map((n) => [n, new Set()]));
const uiImportRe =
  /import\s+(?:\{([^}]+)\}|(\w+))(?:\s*,\s*\{([^}]+)\})?\s+from\s+'@\/components\/ui\/([\w.-]+)'/g;
for (const [file, text] of texts) {
  uiImportRe.lastIndex = 0;
  let m;
  while ((m = uiImportRe.exec(text))) {
    if (uiUsage.has(m[4])) uiUsage.get(m[4]).add(rel(file));
  }
}

/* ── 2) بصمات الأشكال ──────────────────────────────────────────────── */
const repeatedClassNames = (() => {
  const map = new Map();
  for (const [file, text] of texts) {
    const re = /className="([^"]{25,})"/g;
    const seen = new Set();
    let m;
    while ((m = re.exec(text))) {
      const v = m[1].trim();
      if (v.includes('{') || v.includes('${') || seen.has(v)) continue;
      seen.add(v);
      if (!map.has(v)) map.set(v, new Set());
      map.get(v).add(rel(file));
    }
  }
  return [...map.entries()]
    .filter(([, files]) => files.size >= 3)
    .map(([value, files]) => ({ value, files: [...files] }))
    .sort((a, b) => b.files.length - a.files.length);
})();

const handRolledOverlays = [];
const manualFilters = [];
const manualTables = [];
const manualStates = [];
const localBlocks = [];

const modalImportRe =
  /from\s+'@\/(?:design\/primitives\/(?:overlay\/Modal|Overlay)|components\/ui\/Modal)'/;
const emptyImportRe =
  /from\s+'@\/(?:design\/primitives\/(?:feedback\/EmptyState|Feedback)|components\/ui\/(?:EmptyState|Feedback))'/;
const filterBarImportRe = /from\s+'@\/design\/primitives\/FilterBar'/;
const chipsImportRe = /from\s+'@\/design\/primitives\/Chips'/;
const blockNameRe =
  /^(?:export\s+)?(?:function|const)\s+([A-Z]\w*(?:Stepper|Tabs|Filter|Search|Empty|Stat|Card|Modal|Dialog|Popup|Pill|Chip|Badge|Table|Row|Header|Field|Box|Summary|Banner)\w*)/gm;

for (const [file, text] of texts) {
  const r = rel(file);

  const fixed = /fixed\s+inset-0|position:\s*['"]fixed['"]/.test(text);
  const portal = /createPortal|usePortalPopup/.test(text);
  if ((fixed || portal) && !modalImportRe.test(text)) {
    handRolledOverlays.push({ file: r, fixed, portal });
  }

  const search = /type="search"|placeholder="[^"]*(?:بحث|ابحث|search)/i.test(text);
  const filterWord = /(فلتر|تصفية|filter)/i.test(text);
  if ((search || filterWord) && !filterBarImportRe.test(text)) {
    manualFilters.push({ file: r, search, filterWord, usesChips: chipsImportRe.test(text) });
  }

  const tableEl = (text.match(/<table\b/g) || []).length;
  const roleCells = (text.match(/role="(?:row|cell|columnheader)"/g) || []).length;
  const gridCols = (text.match(/gridTemplateColumns/g) || []).length;
  if (tableEl || roleCells || gridCols >= 3) {
    manualTables.push({ file: r, tableEl, roleCells, gridCols });
  }

  const emptyWord = /(لا توجد بيانات|لا توجد نتائج|لا يوجد|empty)/i.test(text);
  const loadingWord = /(animate-spin|Loader2|جاري التحميل|loading)/i.test(text);
  if ((emptyWord || loadingWord) && !emptyImportRe.test(text)) {
    manualStates.push({ file: r, emptyWord, loadingWord });
  }

  blockNameRe.lastIndex = 0;
  const names = new Set();
  let bm;
  while ((bm = blockNameRe.exec(text))) names.add(bm[1]);
  if (names.size) localBlocks.push({ file: r, names: [...names] });
}

/* ── 3) عدّادات مرجعية ─────────────────────────────────────────────── */
const tsxAppFiles = appFiles.filter((f) => f.endsWith('.tsx'));
const countIn = (re) => tsxAppFiles.reduce((sum, f) => sum + (fs.readFileSync(f, 'utf8').match(re) || []).length, 0);

const counters = {
  emptyStateCopies: countIn(/card card-body text-center py-16"/g),
  emptyStateBoldCopies: countIn(/text-center py-16 font-bold text-slate-500/g),
  heroTitleCopies: countIn(/text-2xl md:text-4xl font-extrabold drop-shadow/g),
  primaryButtonLiterals: countIn(/className="btn btn-primary/g),
};

const report = {
  generatedAt: new Date().toISOString(),
  scope: { files: appFiles.length, tsx: tsxAppFiles.length },
  uiUsage: [...uiUsage.entries()]
    .map(([name, files]) => ({ name, count: files.size }))
    .sort((a, b) => b.count - a.count),
  primitivesWithoutConsumers: ['FilterBar', 'Chips'].filter(
    (name) => !texts.size || ![...texts.values()].some((t) => t.includes(`primitives/${name}`)),
  ),
  repeatedClassNames,
  handRolledOverlays,
  manualFilters,
  manualTables: manualTables.sort((a, b) => b.roleCells + b.gridCols - (a.roleCells + a.gridCols)),
  manualStates,
  localBlocks,
  counters,
};

if (JSON_MODE) {
  console.log(JSON.stringify(report, null, 1));
  process.exit(0);
}

const line = (s = '') => console.log(s);
line('=== BRAVO blocks inventory (read-only) ===');
line(`files=${report.scope.files} tsx=${report.scope.tsx}`);
line('');
line('-- shared ui usage (files) --');
for (const row of report.uiUsage) if (row.count > 0) line(`${String(row.count).padStart(4)}  ${row.name}`);
line('');
line(`-- ui with zero importers --`);
line(report.uiUsage.filter((r) => r.count === 0).map((r) => r.name).join(', ') || '(none)');
line('');
line(`-- design primitives with zero consumers -- ${report.primitivesWithoutConsumers.join(', ') || '(none)'}`);
line('');
line('-- repeated literal classNames (>=3 files) --');
for (const row of repeatedClassNames.slice(0, 20)) {
  line(`[${row.files.length}] ${row.value.slice(0, 100)}`);
  line(`     ${row.files.join(' | ')}`);
}
line('');
line('-- hand-rolled overlays --');
for (const row of handRolledOverlays) line(`  ${row.file}  fixed=${row.fixed} portal=${row.portal}`);
line('');
line(`-- manual search/filter rows -- ${manualFilters.length} files (search=${manualFilters.filter((r) => r.search).length})`);
for (const row of manualFilters.filter((r) => r.search)) line(`  ${row.file}${row.usesChips ? ' [chips]' : ''}`);
line('');
line('-- manual table-like markup --');
for (const row of manualTables) line(`  ${row.file}  <table>=${row.tableEl} role=${row.roleCells} grid=${row.gridCols}`);
line('');
line(`-- manual empty/loading states -- ${manualStates.length} files`);
line('');
line('-- local block-like definitions --');
for (const row of localBlocks) line(`  ${row.file}: ${row.names.join(', ')}`);
line('');
line('-- counters --');
for (const [k, v] of Object.entries(counters)) line(`  ${k}=${v}`);
