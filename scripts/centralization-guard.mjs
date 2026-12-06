/**
 * BRAVO ERP — حارس المركزية.
 *
 * الفرق عن حراس التصميم القديمة: الهوية لا العدد الإجمالي. لو حُذفت مخالفة
 * من ملف وأُضيفت لآخر بنفس العدد، العدّاد لا يرى شيئًا لكن هذا الحارس يراها.
 *
 * الأوضاع:
 *   (بدون علم)      تقرير غير حاجز
 *   --ratchet       يفشل عند أي هوية جديدة أو نمو في مخالفة قائمة (بوابة npm)
 *   --report        تقرير كامل شامل الاستثناءات
 *   --json          مخرج آلي
 *   --prune         يحذف ما اختفى ويُخفض الأرقام فقط (آمن دائمًا)
 *   --update        يعيد كتابةBASELINE كاملًا — يتطلب --approve-new
 *   --strict        صفر استثناءات
 *   --rule=C1       تضييق النطاق لتشديد قاعدة واحدة
 *
 * لا يعدّل هذا السكربت أي كود، ولا يلمس app_db أو localStorage.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const ruleArg = argv.find((a) => a.startsWith('--rule='))?.slice('--rule='.length)?.toUpperCase() ?? '';
const onlyRule = /^C[1-6]$/.test(ruleArg) ? ruleArg : '';

const root = process.cwd();
const srcDir = path.join(root, 'src');
const baselinePath = process.env.BRAVO_CENTRALIZATION_BASELINE
  ? path.resolve(process.env.BRAVO_CENTRALIZATION_BASELINE)
  : path.join(root, 'scripts', 'centralization-baseline.json');
const registryJsonPath = path.join(srcDir, 'registry', 'registry.json');
const designRegistryPath = path.join(srcDir, 'design', 'registry.ts');

const mode = flag('--strict') ? 'strict'
  : flag('--update') ? 'update'
    : flag('--prune') ? 'prune'
      : flag('--ratchet') ? 'ratchet' : 'report';

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}
const rel = (file) => path.relative(root, file).replaceAll('\\', '/');
const text = (file) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const hash = (value) => createHash('sha256').update(value).digest('hex').slice(0, 16);
const enabled = (code) => !onlyRule || onlyRule === code;

function emptyBaseline() {
  return {
    version: 1,
    note: 'Centralization ratchet: identities are frozen, only reductions are allowed. Never run --update in CI.',
    generatedAt: new Date().toISOString().slice(0, 10),
    strictRules: ['component-ids', 'cross-section'],
    rules: {
      'ui-import-boundary': { edges: [] },
      'ui-facade-only': { exempt: [] },
      'component-ids': { exempt: [] },
      'raw-surface-budget': { files: {} },
      'section-isolation': { edges: [] },
    },
  };
}

function loadBaseline() {
  if (!existsSync(baselinePath)) return emptyBaseline();
  const parsed = JSON.parse(text(baselinePath));
  if (parsed?.version !== 1 || typeof parsed?.rules !== 'object' || !parsed.rules) {
    throw new Error('C0 config: centralization baseline schema is invalid');
  }
  for (const key of ['ui-import-boundary', 'ui-facade-only', 'component-ids', 'raw-surface-budget', 'section-isolation']) {
    if (!parsed.rules[key] || typeof parsed.rules[key] !== 'object') {
      throw new Error(`C0 config: missing rules.${key}`);
    }
  }
  return parsed;
}

if (!existsSync(srcDir)) {
  console.error('[centralization] C0 config: src/ is missing');
  process.exit(2);
}

let baseline;
try {
  baseline = loadBaseline();
} catch (error) {
  console.error(`[centralization] ${error.message}`);
  process.exit(2);
}

const allFiles = walk(srcDir);
const sourceFiles = allFiles.filter((f) => /\.(tsx?|jsx?)$/.test(f));
const sources = new Map(sourceFiles.map((f) => [rel(f), text(f)]));

function resolveSpec(fromRel, spec) {
  if (spec.startsWith('@/')) return `src/${spec.slice(2)}`;
  if (spec.startsWith('.')) return path.posix.normalize(path.posix.join(path.posix.dirname(fromRel), spec));
  return null;
}

function collectImports(content) {
  const found = [];
  const fromRe = /\b(import|export)\s+([\s\S]*?)\s+from\s*['"]([^'"]+)['"]/g;
  let match;
  while ((match = fromRe.exec(content))) {
    found.push({
      spec: match[3],
      names: match[2].replace(/\s+/g, ' ').trim(),
      line: content.slice(0, match.index).split('\n').length,
    });
  }
  const bareRe = /^\s*import\s*['"]([^'"]+)['"]/gm;
  while ((match = bareRe.exec(content))) {
    found.push({ spec: match[1], names: '', line: content.slice(0, match.index).split('\n').length });
  }
  const dynamicRe = /\b(?:import|require)\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  while ((match = dynamicRe.exec(content))) {
    found.push({ spec: match[1], names: '', line: content.slice(0, match.index).split('\n').length });
  }
  return found;
}

const findings = [];
const fixed = [];
const add = (code, file, identity, message, line) => {
  findings.push({ code, file, identity, message, line });
};

/* ---------------------------------------------------------------- C1 */
const c1Current = [];
if (enabled('C1')) {
  for (const [file, content] of sources) {
    if (file.startsWith('src/components/ui/') || file.startsWith('src/design/')) continue;
    const seen = new Set();
    for (const imp of collectImports(content)) {
      const resolved = resolveSpec(file, imp.spec);
      if (!resolved || !/^src\/components\/ui(\/|$)/.test(resolved)) continue;
      const identity = `${file}|${imp.spec}|${imp.names}`;
      if (seen.has(identity)) continue;
      seen.add(identity);
      c1Current.push({
        from: file,
        spec: imp.spec,
        names: imp.names,
        line: imp.line,
        message: `${file}:${imp.line} يستورد '${imp.spec}' — استخدم '@/design/primitives/*' أو '@/components/shell/*'.`,
      });
    }
  }
  c1Current.sort((a, b) => `${a.from}|a.spec`.localeCompare(`${b.from}|b.spec`));
  const frozen = new Set((baseline.rules['ui-import-boundary'].edges ?? []).map((e) => `${e.from}|${e.spec}|${e.names ?? ''}`));
  for (const edge of c1Current) {
    if (mode === 'ratchet' && !frozen.has(`${edge.from}|${edge.spec}|${edge.names}`)) add('C1', edge.from, `${edge.from}|${edge.spec}|${edge.names}`, edge.message, edge.line);
    else if (mode === 'strict') add('C1', edge.from, `${edge.from}|${edge.spec}|${edge.names}`, edge.message, edge.line);
  }
  for (const edge of baseline.rules['ui-import-boundary'].edges ?? []) {
    if (!c1Current.some((e) => `${e.from}|${e.spec}|${e.names}` === `${edge.from}|${edge.spec}|${edge.names ?? ''}`)) {
      fixed.push({ code: 'C1', identity: `${edge.from}|${edge.spec}|${edge.names ?? ''}` });
    }
  }
}

/* ---------------------------------------------------------------- C2 */
const CANONICAL_FILES = new Set([
  'src/components/ui/DataTable.tsx',
  'src/components/ui/AutoGrowTextarea.tsx',
]);
const CENTRAL_PREFIXES = ['@/design/primitives', '@/design/blocks', '@/components/shell'];
function isFacade(content) {
  const cleaned = content
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/^\s*'use client';\s*$/gm, '')
    .trim();
  if (!cleaned) return true;
  const lines = cleaned.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length > 10) return false;
  if (/\b(function|class|if|for|while|try|switch|const|let|var)\b/.test(cleaned)) return false;
  if (/<[A-Z][A-Za-z0-9]*(?=[\s/>])/.test(cleaned) || /<[a-z][a-z0-9-]*\s[^>]*>/.test(cleaned)) return false;
  const exportLines = lines.filter((l) => l.startsWith('export'));
  if (!exportLines.length) return false;
  for (const line of exportLines) {
    const m = line.match(/^export\s+(?:type\s+)?(?:\*\s+from|\{[^}]*\}\s+from)\s*['"]([^'"]+)['"];?$/);
    if (!m || !CENTRAL_PREFIXES.some((p) => m[1].startsWith(p))) return false;
  }
  return true;
}
const c2Current = [];
if (enabled('C2')) {
  for (const [file, content] of sources) {
    if (!file.startsWith('src/components/ui/')) continue;
    if (!/\.tsx?$/.test(file)) continue;
    if (CANONICAL_FILES.has(file)) continue;
    if (isFacade(content)) continue;
    const fp = hash(content.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s+/g, ' ').trim());
    c2Current.push({ file, fp, lines: content.split('\n').length, message: `${file}: ${content.split('\n').length} سطرًا/تنفيذ — انقل التنفيذ إلى design/primitives أو components/shell.` });
  }
  c2Current.sort((a, b) => a.file.localeCompare(b.file));
  const frozen = new Map((baseline.rules['ui-facade-only'].exempt ?? []).map((e) => [e.file, e]));
  for (const item of c2Current) {
    const entry = frozen.get(item.file);
    if (mode === 'strict' || (mode === 'ratchet' && (!entry || entry.fp !== item.fp))) {
      add('C2', item.file, item.fp, item.message);
    }
  }
  for (const [file, entry] of frozen) {
    if (!c2Current.some((c) => c.file === file)) fixed.push({ code: 'C2', identity: file, note: entry.reason });
  }
}

/* ---------------------------------------------------------------- C3 */
const BAD_STATUSES = new Set(['active-overlap', 'planned', 'orphan']);
if (enabled('C3') && existsSync(registryJsonPath)) {
  const registry = JSON.parse(text(registryJsonPath));
  for (const [array, entries] of Object.entries(registry)) {
    if (!Array.isArray(entries)) continue;
    for (const entry of entries) {
      if (!BAD_STATUSES.has(entry?.status)) continue;
      const key = `${array}:${entry.path ?? ''}:${entry.name}`;
      add('C3', 'src/registry/registry.json', key, `registry ${array}: '${entry.name}' status=${entry.status} — يجب أن يكون active بعد التوحيد.`);
    }
  }
}

/* ---------------------------------------------------------------- C4 */
const C4_RESOLVED = 'resolved-in-baseline';
if (enabled('C4') && existsSync(designRegistryPath)) {
  const registry = text(designRegistryPath);
  const idsBlock = registry.match(/DESIGN_COMPONENT_IDS\s*=\s*\[([\s\S]*?)\]\s*as\s+const/s)?.[1] ?? '';
  const knownIds = new Set([...idsBlock.matchAll(/'([^']+)'/g)].map((m) => m[1]));
  const regBlock = registry.match(/COMPONENT_REGISTRY\s*=\s*\{([\s\S]*?)\n\}\s*(?:satisfies[^;]*)?;/s)?.[1] ?? '';
  const regKeys = new Set([...regBlock.matchAll(/^\s{2}(?:'([^']+)'|([a-z][a-z0-9-]*))\s*:/gm)].map((m) => m[1] ?? m[2]));
  for (const id of knownIds) {
    if (!regKeys.has(id)) add('C4', 'src/design/registry.ts', `${C4_RESOLVED}:${id}`, `COMPONENT_REGISTRY ناقص المعرّف '${id}'.`);
  }
  for (const id of regKeys) {
    if (!knownIds.has(id)) add('C4', 'src/design/registry.ts', `${C4_RESOLVED}:${id}`, `المعرّف '${id}' في COMPONENT_REGISTRY غير موجود في DESIGN_COMPONENT_IDS.`);
  }
  const sectionsDir = path.join(srcDir, 'sections');
  for (const section of readdirSync(sectionsDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)) {
    const usagePath = path.join(sectionsDir, section, 'components.ts');
    if (!existsSync(usagePath)) continue;
    const usage = text(usagePath);
    const block = usage.match(/=\s*\{([\s\S]*?)\}\s*as\s+const/s)?.[1] ?? usage;
    const ids = [...block.matchAll(/'([^']+)'/g)].map((m) => m[1]).filter((id) => !id.startsWith('@/'));
    for (const id of new Set(ids)) {
      if (!knownIds.has(id)) add('C4', rel(usagePath), `id:${id}`, `${section}: المعرّف '${id}' غير معروف في DESIGN_COMPONENT_IDS.`);
    }
  }
}

/* ---------------------------------------------------------------- C5 */
const SURFACE_METRICS = {
  rawControls: /<(input|select|textarea|button|table|thead|tbody|tr|th|td)\b/g,
  inlineStyles: /style=\{\{/g,
  hexLiterals: /#[0-9a-fA-F]{3,8}\b|rgba?\(/g,
  importantDeclarations: /!important\b/g,
};
const c5Current = {};
if (enabled('C5')) {
  for (const file of allFiles) {
    const frel = rel(file);
    if (frel.startsWith('src/design/') || CANONICAL_FILES.has(frel) || frel === 'src/lib/pricing-deck.ts') continue;
    if (!/\.(css|scss|tsx?|jsx?)$/.test(frel)) continue;
    const content = text(file);
    const counts = {};
    for (const [name, regex] of Object.entries(SURFACE_METRICS)) {
      counts[name] = [...content.matchAll(regex)].length;
    }
    if (Object.values(counts).some((n) => n > 0)) c5Current[frel] = counts;
  }
  const frozen = baseline.rules['raw-surface-budget'].files ?? {};
  for (const [file, counts] of Object.entries(c5Current)) {
    const before = frozen[file];
    for (const [name, value] of Object.entries(counts)) {
      const limit = before?.[name] ?? 0;
      if (value > limit) {
        add('C5', file, `${file}|${name}`, `${file} ${name}=${value} (baseline ${limit}) — استخدم primitives المركزية.`, );
      }
    }
  }
  for (const [file, counts] of Object.entries(frozen)) {
    const after = c5Current[file];
    if (!after) fixed.push({ code: 'C5', identity: file, note: 'file cleared' });
    else if (Object.entries(counts).some(([n, v]) => (after[n] ?? 0) < v)) fixed.push({ code: 'C5', identity: file, note: 'counts reduced' });
  }
}

/* ---------------------------------------------------------------- C6 */
if (enabled('C6')) {
  const sectionsDir = path.join(srcDir, 'sections');
  const sectionNames = existsSync(sectionsDir)
    ? readdirSync(sectionsDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
    : [];
  for (const [file, content] of sources) {
    if (!file.startsWith('src/sections/')) continue;
    const owner = file.split('/')[2];
    if (!sectionNames.includes(owner)) continue;
    for (const imp of collectImports(content)) {
      const resolved = resolveSpec(file, imp.spec);
      if (!resolved) continue;
      const m = resolved.match(/^src\/sections\/([^/]+)\//);
      if (!m || m[1] === owner) continue;
      add('C6', file, `${file}|${imp.spec}`, `${file}:${imp.line} يستورد '@/${imp.spec.replace(/^src\//, '')}' من قسم آخر — انقل المُشارَك إلى design أو lib.`);
    }
  }
}

/* ------------------------------------------------------------ output */
const counts = {
  C1: c1Current.length,
  C2: c2Current.length,
  C3: findings.filter((f) => f.code === 'C3').length,
  C4: findings.filter((f) => f.code === 'C4').length,
  C5: Object.keys(c5Current).length,
  C6: findings.filter((f) => f.code === 'C6').length,
};

if (mode === 'update') {
  if (!flag('--approve-new') && !process.env.BRAVO_CENTRALIZATION_ALLOW_NEW) {
    console.error('[centralization] --update requires --approve-new (or BRAVO_CENTRALIZATION_ALLOW_NEW=1)');
    process.exit(2);
  }
  const next = emptyBaseline();
  next.strictRules = ['component-ids', 'cross-section'];
  if (enabled('C1')) next.rules['ui-import-boundary'].edges = c1Current.map(({ from, spec, names }) => ({ from, spec, names }));
  if (enabled('C2')) next.rules['ui-facade-only'].exempt = c2Current.map(({ file, fp }) => ({ file, reason: 'legacy — pending migration', fp }));
  if (enabled('C5')) next.rules['raw-surface-budget'].files = c5Current;
  writeFileSync(baselinePath, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`[centralization] mode=update baseline=${rel(baselinePath)} written.`);
  for (const [code, value] of Object.entries(counts)) console.log(`[centralization] ${code} frozen=${value}`);
  process.exit(0);
}

if (mode === 'prune') {
  if (enabled('C1')) {
    const alive = new Set(c1Current.map((e) => `${e.from}|${e.spec}|${e.names}`));
    baseline.rules['ui-import-boundary'].edges = (baseline.rules['ui-import-boundary'].edges ?? []).filter((e) => alive.has(`${e.from}|${e.spec}|${e.names ?? ''}`));
  }
  if (enabled('C2')) {
    const alive = new Set(c2Current.map((e) => e.file));
    baseline.rules['ui-facade-only'].exempt = (baseline.rules['ui-facade-only'].exempt ?? []).filter((e) => alive.has(e.file));
  }
  if (enabled('C5')) {
    const next = {};
    for (const [file, counts] of Object.entries(c5Current)) {
      const before = baseline.rules['raw-surface-budget'].files?.[file];
      if (before) next[file] = Object.fromEntries(Object.entries(counts).map(([n, v]) => [n, Math.min(v, before[n] ?? 0)]));
    }
    baseline.rules['raw-surface-budget'].files = next;
  }
  baseline.generatedAt = new Date().toISOString().slice(0, 10);
  writeFileSync(baselinePath, `${JSON.stringify(baseline, null, 2)}\n`);
  console.log(`[centralization] mode=prune baseline=${rel(baselinePath)} updated; fixed=${fixed.length}.`);
  process.exit(0);
}

const blocking = mode === 'strict' || mode === 'ratchet';
if (flag('--json')) {
  console.log(JSON.stringify({ mode, onlyRule: onlyRule || null, counts, findings, fixed }, null, 2));
} else {
  console.log(`[centralization] mode=${mode}${onlyRule ? ` rule=${onlyRule}` : ''} counts=${JSON.stringify(counts)}`);
  for (const f of findings) console.log(`[centralization] ${f.code} ${f.file}${f.line ? `:${f.line}` : ''} — ${f.message}`);
  for (const f of fixed) console.log(`[centralization] FIXED ${f.code} ${f.identity}${f.note ? ` (${f.note})` : ''}`);
  console.log(`[centralization] findings=${findings.length} fixed=${fixed.length} baseline=${rel(baselinePath)}`);
}
if (blocking && findings.length > 0) process.exitCode = 1;
