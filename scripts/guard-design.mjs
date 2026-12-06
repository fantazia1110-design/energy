import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const strict = process.argv.includes('--strict');
const root = process.cwd();
const srcDir = path.join(root, 'src');
const registryPath = path.join(srcDir, 'design', 'registry.ts');
const baselinePath = process.env.BRAVO_DESIGN_GUARD_BASELINE
  ? path.resolve(process.env.BRAVO_DESIGN_GUARD_BASELINE)
  : path.join(root, 'scripts', 'design-guard-baseline.json');

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

function relative(file) {
  return path.relative(root, file).replaceAll('\\', '/');
}

function read(file) {
  return readFileSync(file, 'utf8');
}

/**
 * التنفيذات المرجعية الوحيدة (جدول/حقل ذاتي التمدد/مولّد HTML) — نفس استثناءات
 * scripts/design-surfaces.mjs، حتى لا تُحتسب عناصرها الخام كديْن تصميمي.
 */
const CANONICAL_FILES = new Set([
  'src/components/ui/DataTable.tsx',
  'src/components/ui/AutoGrowTextarea.tsx',
  'src/lib/pricing-deck.ts',
]);

const findings = [];
const notes = [];
const sectionsDir = path.join(srcDir, 'sections');
const sectionNames = existsSync(sectionsDir)
  ? readdirSync(sectionsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
  : [];

if (!existsSync(registryPath)) {
  findings.push('missing central registry: src/design/registry.ts');
} else {
  const idsBlock = read(registryPath).match(/DESIGN_COMPONENT_IDS\s*=\s*\[([\s\S]*?)\]/s)?.[1] ?? '';
  const knownIds = new Set([...idsBlock.matchAll(/'([^']+)'/g)].map((match) => match[1]));

  for (const section of sectionNames) {
    const usagePath = path.join(sectionsDir, section, 'components.ts');
    if (!existsSync(usagePath)) {
      notes.push(`${section}: no components.ts yet`);
      continue;
    }

    const usage = read(usagePath);
    const usageBlock = usage.match(/=\s*\{([\s\S]*?)\}\s*as const/s)?.[1] ?? usage;
    const usedIds = [...usageBlock.matchAll(/'([^']+)'/g)]
      .map((match) => match[1])
      .filter((value) => !value.startsWith('@/'));

    for (const id of new Set(usedIds)) {
      if (!knownIds.has(id)) findings.push(`${section}: unknown component id '${id}'`);
    }
  }

  for (const file of walk(sectionsDir)) {
    const owner = path.relative(sectionsDir, file).split(path.sep)[0];
    for (const match of read(file).matchAll(/from\s+['"]@\/sections\/([^/'"]+)/g)) {
      if (match[1] !== owner) findings.push(`${relative(file)}: cross-section import → ${match[1]}`);
    }
  }
}

const sourceFiles = walk(srcDir).filter((file) => /\.(tsx?|jsx?)$/.test(file));
const rawTags = new Map();
let inlineStyles = 0;
let hexLiterals = 0;
const scopedViolations = [];

/**
 * `!important` جديد مقارنة بالbaseline (المرحلة 8 في الخطة).
 * يُحصى في كل ملفات المصدر بما فيها CSS خارج src/design — نفس نطاق باقي المقاييس.
 */
let importantDeclarations = 0;
for (const file of walk(srcDir).filter((candidate) => /\.(css|scss|tsx?|jsx?)$/.test(candidate))) {
  const rel = relative(file);
  if (rel.startsWith('src/design/')) continue;
  importantDeclarations += [...read(file).matchAll(/!important\b/g)].length;
}

for (const file of sourceFiles) {
  const rel = relative(file);
  const inDesign = rel.startsWith('src/design/');
  const scoped = rel.startsWith('src/design/') || rel.startsWith('src/sections/');
  if (inDesign || CANONICAL_FILES.has(rel)) continue;

  const content = read(file);
  const local = [];

  for (const match of content.matchAll(/<(input|select|textarea|button|table|thead|tbody|tr|th|td)\b/g)) {
    rawTags.set(match[1], (rawTags.get(match[1]) ?? 0) + 1);
    local.push(`raw <${match[1]}>`);
  }

  const styleCount = [...content.matchAll(/style=\{\{/g)].length;
  inlineStyles += styleCount;
  if (styleCount > 0) local.push(`${styleCount} inline style(s)`);

  const hexCount = [...content.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\(/g)].length;
  hexLiterals += hexCount;
  if (hexCount > 0) local.push(`${hexCount} hex/rgba literal(s)`);

  if (strict && scoped && local.length > 0) {
    scopedViolations.push(`${rel}: ${[...new Set(local)].join(', ')}`);
  }
}
findings.push(...scopedViolations);

const pages = sourceFiles
  .filter((file) => path.basename(file) === 'page.tsx')
  .map(relative)
  .sort();
const routeHash = createHash('sha256').update(pages.join('\n')).digest('hex').slice(0, 12);
const baseline = existsSync(baselinePath) ? JSON.parse(read(baselinePath)) : {};

/**
 * Ratchet: الأرقام الحالية تُثبَّت كbaseline، وأي زيادة تُعدّ مخالفة جديدة.
 * بهذا نمنع انتشار أنماط legacy دون أن نُجبر على حذف الموجود منها الآن.
 */
const counts = {
  rawControls: [...rawTags.values()].reduce((total, value) => total + value, 0),
  inlineStyles,
  hexLiterals,
  importantDeclarations,
};
const countBaseline = baseline.counts ?? {};
for (const [name, value] of Object.entries(counts)) {
  const limit = countBaseline[name];
  if (typeof limit === 'number' && value > limit) {
    findings.push(`${name} grew beyond baseline: ${value} (baseline ${limit})`);
  }
}

if (baseline.routes !== undefined && baseline.routes !== pages.length) {
  findings.push(`route count drift: ${pages.length} (baseline ${baseline.routes})`);
}
if (baseline.routeHash !== undefined && baseline.routeHash !== routeHash) {
  findings.push(`route hash drift: ${routeHash} (baseline ${baseline.routeHash})`);
}

console.log(`[design-guard] mode=${strict ? 'strict (scoped: src/design/**, src/sections/**)' : 'report (non-blocking)'}`);
console.log(`[design-guard] sections=${sectionNames.length} routes=${pages.length} routeHash=${routeHash}`);
console.log(`[design-guard] raw controls outside design: ${JSON.stringify(Object.fromEntries(rawTags))}`);
console.log(`[design-guard] inline styles outside design: ${inlineStyles}`);
console.log(`[design-guard] hex/rgba literals outside design: ${hexLiterals}`);
console.log(`[design-guard] important declarations outside design: ${importantDeclarations}`);
console.log(`[design-guard] counts: ${JSON.stringify(counts)} (baseline ${JSON.stringify(countBaseline)})`);
for (const note of notes) console.log(`[design-guard] NOTE ${note}`);
for (const finding of findings) console.log(`[design-guard] FINDING ${finding}`);
console.log(`[design-guard] findings=${findings.length}`);

if (strict && findings.length > 0) process.exitCode = 1;
