/** Read-only source audit. Writes evidence/docs only; never executes app/service/migration code. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const rel = p => path.relative(root, p).replaceAll('\\', '/');
const hash = s => crypto.createHash('sha256').update(s).digest('hex');
function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  }).sort();
}
const roots = ['src', 'scripts', 'electron', 'e2e'];
const files = roots.flatMap(d => walk(path.join(root, d))).filter(p => /\.(tsx?|[cm]?js|sql)$/.test(p));
const sourceFiles = new Set(files.filter(p => /\.[cm]?[jt]sx?$/.test(p)).map(p => path.resolve(p).replaceAll('\\', '/')));
const options = { moduleResolution: ts.ModuleResolutionKind.Bundler, baseUrl: root, paths: { '@/*': ['src/*'] }, allowJs: true };
const registry = JSON.parse(fs.readFileSync(path.join(root, 'src/registry/registry.json'), 'utf8'));
const norm = p => path.resolve(p).replaceAll('\\', '/');
const templatePaths = new Set(walk(path.join(root, 'src/components/templates')).filter(p => /tsx?$/.test(p)).map(norm));
const table = [], edges = [], calculations = [], unresolved = [];
const arithmetic = new Set([ts.SyntaxKind.AsteriskToken, ts.SyntaxKind.SlashToken, ts.SyntaxKind.PlusToken, ts.SyntaxKind.MinusToken]);
const financial = /cost|price|profit|margin|markup|rate|currency|percent|quantity|total|balance|discount|tax|round|factor|density/i;
function owner(file) {
  if (file.startsWith('src/app/api/')) return 'API adapter: ' + file.split('/')[3];
  if (file.startsWith('src/app/')) return 'Next route entry';
  if (file.startsWith('src/components/templates/')) return 'Shared templates';
  if (file.startsWith('src/components/ui/')) return 'Shared UI';
  if (file.startsWith('src/components/sections/views/')) return 'Domain view: ' + path.basename(file).replace(/(View|Page|Form)?\.tsx$/, '');
  if (file.startsWith('src/lib/')) return /service/.test(file) ? 'Domain service' : 'Shared/domain helper (inspect boundaries)';
  if (file.startsWith('src/db/')) return 'Persistence schema/adapter';
  if (file.startsWith('scripts/migrations/')) return 'Migration: approval required';
  return file.split('/').slice(0, 2).join('/');
}
for (const p of files) {
  const bytes = fs.readFileSync(p), s = bytes.toString('utf8'), file = rel(p);
  const entry = { file, sha256: hash(bytes), lines: s.split('\n').length, owner: owner(file), imports: [], jsxTemplates: [], centralJsx: [], raw: {} };
  if (/\.[cm]?[jt]sx?$/.test(p)) {
    const ast = ts.createSourceFile(p, s, ts.ScriptTarget.Latest, true);
    const imports = new Map();
    function imported(spec, node) {
      const resolved = ts.resolveModuleName(spec, p, options, ts.sys).resolvedModule?.resolvedFileName;
      const resolvedNorm = resolved ? norm(resolved) : null;
      entry.imports.push({ specifier: spec, target: resolved ? rel(resolved) : null });
      if (resolvedNorm && sourceFiles.has(resolvedNorm)) edges.push({ from: file, to: rel(resolved), typeOnly: !!node.importClause?.isTypeOnly });
      if (!resolved && (spec.startsWith('.') || spec.startsWith('@/'))) unresolved.push({ file, specifier: spec });
      return resolvedNorm;
    }
    for (const node of ast.statements) {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
        const target = imported(node.moduleSpecifier.text, node);
        if (ts.isImportDeclaration(node) && target) {
          if (node.importClause?.name) imports.set(node.importClause.name.text, target);
          const bindings = node.importClause?.namedBindings;
          if (bindings && ts.isNamedImports(bindings)) for (const e of bindings.elements) imports.set(e.name.text, target);
          if (bindings && ts.isNamespaceImport(bindings)) imports.set(bindings.name.text, target);
        }
      }
    }
    function visit(node) {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const name = node.tagName.getText(ast), target = imports.get(name.split('.')[0]);
        if (target && templatePaths.has(norm(target))) entry.jsxTemplates.push({ name, target: rel(target), line: ast.getLineAndCharacterOfPosition(node.getStart()).line + 1 });
        if (target && rel(target).startsWith('src/components/ui/')) entry.centralJsx.push(name);
        if (['button', 'table', 'input', 'select', 'textarea', 'dialog'].includes(name)) entry.raw[name] = (entry.raw[name] || 0) + 1;
      }
      if (ts.isBinaryExpression(node) && arithmetic.has(node.operatorToken.kind) && financial.test(node.getText(ast))) {
        calculations.push({ file, line: ast.getLineAndCharacterOfPosition(node.getStart()).line + 1, kind: 'candidate-arithmetic', expression: node.getText(ast).replace(/\s+/g, ' ').slice(0, 230) });
      }
      if (ts.isCallExpression(node) && /^(dec|add|sub|mul|div|scaleDec|percentOf|Math\.round|parseFloat|convertCurrency|convertQuantity|priceFromCostAndMargin)$/.test(node.expression.getText(ast))) {
        calculations.push({ file, line: ast.getLineAndCharacterOfPosition(node.getStart()).line + 1, kind: 'numeric-call', expression: node.expression.getText(ast) });
      }
      if (ts.isCallExpression(node) && ((node.expression.kind === ts.SyntaxKind.ImportKeyword) || node.expression.getText(ast) === 'require') && node.arguments[0] && ts.isStringLiteral(node.arguments[0])) imported(node.arguments[0].text, node);
      ts.forEachChild(node, visit);
    }
    visit(ast);
    entry.centralJsx = [...new Set(entry.centralJsx)].sort();
  }
  table.push(entry);
}
const incoming = new Map(table.map(x => [x.file, []]));
for (const e of edges) incoming.get(e.to)?.push(e.from);
const adjacency = new Map(table.map(x => [x.file, []]));
for (const e of edges.filter(e => !e.typeOnly)) adjacency.get(e.from)?.push(e.to);
let nextIndex = 0;
const indexes = new Map(), low = new Map(), stack = [], stacked = new Set(), cycles = [];
function strong(v) {
  indexes.set(v, nextIndex); low.set(v, nextIndex++); stack.push(v); stacked.add(v);
  for (const w of adjacency.get(v) || []) {
    if (!indexes.has(w)) { strong(w); low.set(v, Math.min(low.get(v), low.get(w))); }
    else if (stacked.has(w)) low.set(v, Math.min(low.get(v), indexes.get(w)));
  }
  if (low.get(v) === indexes.get(v)) {
    const group = []; let w;
    do { w = stack.pop(); stacked.delete(w); group.push(w); } while (w !== v);
    if (group.length > 1 || (adjacency.get(v) || []).includes(v)) cycles.push(group.sort());
  }
}
for (const v of adjacency.keys()) if (!indexes.has(v)) strong(v);
const groups = new Map();
for (const row of table) { const a = groups.get(row.sha256) || []; a.push(row.file); groups.set(row.sha256, a); }
const exactDuplicates = [...groups.values()].filter(g => g.length > 1);
const views = table.filter(x => /^src\/components\/sections\/views\/.*\.tsx$/.test(x.file));
const pages = table.filter(x => /^src\/app\/.*\/page\.tsx$/.test(x.file));
function reachable(start) {
  const seen = new Set(), q = [start];
  while (q.length) { const f = q.pop(); if (seen.has(f)) continue; seen.add(f); for (const n of adjacency.get(f) || []) q.push(n); }
  return [...seen];
}
const adoption = pages.map(page => {
  const reachableFiles = reachable(page.file), implementations = reachableFiles.map(f => table.find(x => x.file === f)).filter(Boolean);
  const rendered = implementations.flatMap(x => x.jsxTemplates.map(t => ({ file: x.file, ...t })));
  const central = implementations.filter(x => x.centralJsx.length).map(x => x.file);
  // AST JSX evidence is static only: not proof of a live reachable render branch.
  return { file: page.file, classification: rendered.length ? 'STRONG-TEMPLATE' : central.length ? 'CENTRAL-COMPONENT' : 'WEAK', evidence: 'STATIC-JSX; runtime NOT TESTED', templates: rendered, centralComponentsIn: central };
});
const protectedPaths = ['next.config.ts', 'tsconfig.json', 'src/app/globals/01-theme-tokens.css', 'src/config/sections.ts', 'src/app/adaptive.css']
  .filter(p => fs.existsSync(path.join(root, p)));
const protectedHashes = Object.fromEntries(protectedPaths.map(p => [p, hash(fs.readFileSync(path.join(root, p)))]));
const summary = { files: table.length, source: table.filter(x => x.file.startsWith('src/')).length, pages: pages.length, views: views.length, apiRoutes: table.filter(x => /^src\/app\/api\/.*route\.ts$/.test(x.file)).length, tests: table.filter(x => /(?:test|spec)\.[cm]?[jt]sx?$/.test(x.file)).length, uiFiles: table.filter(x => x.file.startsWith('src/components/ui/')).length, edges: edges.length, cycles: cycles.length, exactDuplicateGroups: exactDuplicates.length, calculationCandidates: calculations.length, pageClassifications: adoption.reduce((a, x) => { a[x.classification] = (a[x.classification] || 0) + 1; return a; }, {}) };
const output = path.join(root, 'docs/testing/evidence/finalization');
fs.mkdirSync(output, { recursive: true });
const audit = { generatedAt: new Date().toISOString(), limitations: ['Static import/JSX graph; unresolved dynamic strings and runtime branches require testing.', 'No DB queries, migration execution, or filesystem deletions.', 'No incoming imports is a review candidate, not proof of dead code.', 'Exact duplicates include legitimate thin route wrappers; never delete solely on hash.', 'Arithmetic matches are review candidates, not asserted bugs.'], summary, protectedHashes, registryVersion: registry.registryVersion, files: table, edges, cycles, exactDuplicates, noIncomingCandidates: table.filter(x => !incoming.get(x.file)?.length).map(x => x.file), unresolved, calculations, adoption };
fs.writeFileSync(path.join(output, 'source-audit.json'), JSON.stringify(audit, null, 2) + '\n');
const architecture = path.join(root, 'docs/architecture');
fs.mkdirSync(architecture, { recursive: true });
const md = (name, text) => fs.writeFileSync(path.join(architecture, name), text + '\n');
md('BRAVO-CURRENT-ARCHITECTURE.md', '# BRAVO — Current Architecture\n\nGenerated by `node scripts/finalization-audit.cjs`.\n\n```json\n' + JSON.stringify(summary, null, 2) + '\n```\n\n## Existing owners (not a new parallel architecture)\n\nNext `src/app` → section views → UI/templates and `src/lib` helpers. API routes → domain services → `src/db/schema.ts`. Electron owns runtime/window/persistence.\n\n## Runtime import cycles (static SCC)\n\n' + (cycles.length ? cycles.map(g => '- ' + g.map(f => '`' + f + '`').join(' ↔ ')).join('\n') : 'None detected in resolved literal imports.') + '\n\n## Evidence / limitations\n\n`docs/testing/evidence/finalization/source-audit.json` contains ALL paths, imports, hashes, unresolved references, routes, JSX template references and arithmetic locations. Static findings are not runtime PASS. No deletions or DB modifications.');
md('BRAVO-FILE-OWNERSHIP-MAP.md', '# BRAVO — File Ownership Map\n\nOne row per audited file. Logical owner describes CURRENT location, not a completed physical move. Complete consumers are recorded in source-audit.json edges.\n\n| Path | Current responsibility | Lines |\n|---|---|---:|\n' + table.map(x => `| \`${x.file}\` | ${x.owner} | ${x.lines} |`).join('\n'));
md('BRAVO-DUPLICATION-AUDIT.md', '# BRAVO — Duplication Audit\n\n## Byte-identical groups\n\nThese are candidates only; thin route wrappers and migration distribution copies can be legitimate. No file has been deleted.\n\n' + exactDuplicates.map(g => '- ' + g.map(f => '`' + f + '`').join(', ')).join('\n') + '\n\n## Similarity / orphan limits\n\nAST arithmetic inventory and no-incoming-import candidates are in source-audit.json. No-incoming does NOT prove unused (Next convention, Electron packaging, CLI scripts, string imports). Token similarity and semantic equivalence require manual review; NOT TESTED.\n\n## Confirmed overlap requiring review\n\n- Two template gate entrypoints (`template-check.cjs`, `.mjs`) have different policies.\n- Currency conversion uses floats in currencies.ts; pricing.ts and pricing-totals.ts also use floats.\n- Units are represented by units.ts / measurement-units.ts / units-server.ts with different trust and dimension contracts.\n- Historical audit reports are claims, not present-tense test evidence.');
fs.writeFileSync(path.join(root, 'docs/testing/BRAVO-FINALIZATION-BASELINE.md'), '# BRAVO — Finalization Baseline\n\nTimestamp: ' + audit.generatedAt + '\n\nStatus: **PARTIAL** — static inventory completed; execution results are recorded separately. No restructuring permitted solely on static counts.\n\n```json\n' + JSON.stringify(summary, null, 2) + '\n```\n\n## Protected files (SHA256 before implementation)\n\n' + Object.entries(protectedHashes).map(([p,h]) => '- `' + p + '` — `' + h + '`').join('\n') + '\n\n## Gates\n\nTypeScript / ESLint / unit / integration / E2E / build / installed EXE: NOT TESTED by this script. DB Migration 013 and P8: require independent verification. Prior ACCEPTED reports are not inherited.\n');
console.log(JSON.stringify(summary, null, 2));
