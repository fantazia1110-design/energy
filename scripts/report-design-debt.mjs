import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const srcDir = path.join(root, 'src');
const outFile = path.join(root, 'docs', 'architecture', 'BRAVO-DESIGN-DEBT-REPORT.md');

function walk(dir, filter = () => true) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry);
    return statSync(full).isDirectory() ? walk(full, filter) : filter(full) ? [full] : [];
  });
}

function rel(file) {
  return path.relative(root, file).replaceAll('\\', '/');
}

function read(file) {
  return readFileSync(file, 'utf8');
}

const allFiles = walk(srcDir);
const codeFiles = allFiles.filter((file) => /\.(tsx?|jsx?)$/.test(file));
const cssFiles = allFiles.filter((file) => /\.css$/.test(file));
const codeText = new Map(codeFiles.map((file) => [file, read(file)]));

const importCounts = new Map();
for (const content of codeText.values()) {
  for (const match of content.matchAll(/(?:from|import)\s*['"][^'"]*\/([A-Za-z0-9_.-]+)['"]/g)) {
    importCounts.set(match[1], (importCounts.get(match[1]) ?? 0) + 1);
  }
}

const componentFiles = codeFiles.filter((file) => /src[\\/]components[\\/].*\.tsx?$/.test(rel(file)));
const keep = new Set([
  'Button', 'ChoiceFields', 'Dialogs', 'Feedback', 'Fields', 'SearchField', 'Selectors',
  'TextField', 'VcTag', 'DataTable', 'RawMaterialsView', 'SettingsView',
]);
const deadCandidates = componentFiles
  .map((file) => ({ file: rel(file), stem: path.basename(file).replace(/\.tsx?$/, '') }))
  .filter(({ stem }) => !keep.has(stem) && !stem.startsWith('index'))
  .filter(({ stem }) => (importCounts.get(stem) ?? 0) === 0)
  .sort((a, b) => a.file.localeCompare(b.file));

const cssSelectors = new Map();
for (const file of cssFiles) {
  const content = read(file);
  for (const match of content.matchAll(/(^|[},])\s*([^{}@]+)\{([^{}]*)\}/g)) {
    const selector = match[2].trim().replace(/\s+/g, ' ');
    if (!selector || selector.includes('&') || /^(?:from|to|\d+(?:\.\d+)?%)$/.test(selector)) continue;
    const entries = cssSelectors.get(selector) ?? [];
    const line = content.slice(0, match.index).split('\n').length;
    entries.push(`${rel(file)}:${line}`);
    cssSelectors.set(selector, entries);
  }
}
const duplicateSelectors = [...cssSelectors.entries()]
  .filter(([, locations]) => locations.length > 1)
  .sort((a, b) => b[1].length - a[1].length)
  .slice(0, 25);

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const cssClasses = new Set();
for (const selector of cssSelectors.keys()) {
  for (const match of selector.matchAll(/\.[A-Za-z_][A-Za-z0-9_-]*/g)) cssClasses.add(match[0].slice(1));
}
const combinedCode = [...codeText.values()].join('\n');
const unreferencedClasses = [...cssClasses]
  .map((cls) => ({
    cls,
    count: (combinedCode.match(new RegExp(`(?<![\\w-])${escapeRegExp(cls)}(?![\\w-])`, 'g')) ?? []).length,
  }))
  .filter(({ count }) => count === 0)
  .sort((a, b) => a.cls.localeCompare(b.cls));

const lines = [
  '# BRAVO ERP — تقرير ديون التصميم',
  '',
  '> تقرير آلي للقراءة فقط، وُلّد بـ `npm run design:debt:report`.',
  '> لا يحذف ولا يعدّل أي ملف؛ النتائج إرشادية وتحتاج تحققاً يدوياً قبل أي إزالة.',
  '',
  '## 1) مكوّنات بلا مستوردين حالياً (مرشحون للمراجعة)',
  '',
  `- عدد ملفات المكوّنات الممسوحة: **${componentFiles.length}**.`,
  `- مرشحون بلا import مباشر: **${deadCandidates.length}** (باستثناء primitives المحمية في الخطة).`,
  '',
  '| الملف | ملاحظة |',
  '|---|---|',
  ...deadCandidates.map(({ file }) => `| \`${file}\` | تحقق من المراجع الديناميكية قبل أي قرار |`),
  '',
  '## 2) محددات CSS مكرّرة عبر الملفات',
  '',
  `- ملفات CSS الممسوحة: **${cssFiles.length}**.`,
  `- محددات مكرّرة (أعلى 25): **${duplicateSelectors.length}**.`,
  '',
  '| المحدد | عدد التكرارات | المواقع |',
  '|---|---:|---|',
  ...duplicateSelectors.map(([selector, locations]) => `| \`${selector}\` | ${locations.length} | ${locations.slice(0, 4).join('، ')} |`),
  '',
  '## 3) أصناف CSS بلا مرجع نصي في الكود (مرشحون للمراجعة فقط)',
  '',
  `- إجمالي أصناف CSS الممسوحة: **${cssClasses.size}**.`,
  `- أصناف بلا تطابق نصي في ملفات الكود: **${unreferencedClasses.length}**.`,
  '',
  '| الصنف | ملاحظة |',
  '|---|---|',
  ...unreferencedClasses.slice(0, 60).map(({ cls }) => `| \`.${cls}\` | تحقق من الاستخدام الديناميكي أو حالات CSS قبل أي إزالة |`),
  ...(unreferencedClasses.length > 60 ? [`| … | و${unreferencedClasses.length - 60} صنفاً إضافياً |`] : []),
  '',
  '## 4) سياسة الاستخدام',
  '',
  '- المكوّنات ذات الاستيراد الصفري لا تُحذف إلا بعد فحص dynamic references وpresence في registry.',
  '- تكرار المحدد لا يعني وجوب الحذف؛ قد يكون override مقصوداً بالـspecificity أو داخل @media.',
  '- انعدام المرجع النصي لا يثبت أن الصنف غير مستخدم؛ قد يُبنى ديناميكياً أو يُستخدم كحالة CSS فقط.',
  '- أي إزالة تتم بعد مقارنة computed styles/lقطات، وتُسجّل في سجل التنفيذ.',
  '',
];

mkdirSync(path.dirname(outFile), { recursive: true });
writeFileSync(outFile, lines.join('\n'), 'utf8');
console.log(`[design-debt] components=${componentFiles.length} deadCandidates=${deadCandidates.length} cssFiles=${cssFiles.length} duplicateSelectors=${duplicateSelectors.length} unreferencedClasses=${unreferencedClasses.length}`);
console.log(`[design-debt] report=${rel(outFile)}`);
