#!/usr/bin/env node
/** Static migration inventory only: not an authorization or isolation proof. */
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { resolve, dirname, relative } from 'node:path';
import ts from 'typescript';

const root = resolve('src');
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(dir, entry.name);
    return entry.isDirectory() ? walk(path) : /\.(?:tsx?|mjs|cjs|jsx?)$/.test(path) ? [path] : [];
  });
}
const files = walk(root);
const nodes = new Map();
function localPath(from, spec) {
  const base = spec.startsWith('@/') ? resolve(root, spec.slice(2)) : spec.startsWith('.') ? resolve(dirname(from), spec) : null;
  if (!base || !base.startsWith(root + '/')) return null;
  for (const path of [base, ...['.ts','.tsx','.mjs','.js','/index.ts','/index.tsx','/index.js'].map((s) => base+s)]) {
    if (existsSync(path) && statSync(path).isFile()) return path;
  }
  return null;
}
for (const file of files) {
  const ast = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const deps = new Set(); const flags = new Set();
  function addImport(spec) {
    if (spec === 'fs' || spec.startsWith('fs/') || spec === 'node:fs' || spec.startsWith('node:fs/')) flags.add('filesystem');
    if (spec === 'pg' && !file.endsWith('/src/db/index.ts')) flags.add('direct-pg');
    if (spec === 'next/cache') flags.add('cache-review');
    const target = localPath(file, spec); if (target) deps.add(target);
  }
  function visit(n) {
    if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier)) {
      if (!(ts.isImportDeclaration(n) && n.importClause?.isTypeOnly) && !(ts.isExportDeclaration(n) && n.isTypeOnly)) addImport(n.moduleSpecifier.text);
    }
    if (ts.isCallExpression(n)) {
      if ((n.expression.kind === ts.SyntaxKind.ImportKeyword || ts.isIdentifier(n.expression) && n.expression.text === 'require')) {
        if (n.arguments[0] && ts.isStringLiteral(n.arguments[0])) addImport(n.arguments[0].text);
        else flags.add('dynamic-import-review');
      }
      if (ts.isIdentifier(n.expression) && ['unstable_cache','cache','revalidateTag','revalidatePath'].includes(n.expression.text)) flags.add('cache-review');
    }
    ts.forEachChild(n, visit);
  }
  visit(ast);
  if (file === resolve(root,'db/index.ts')) flags.add('legacy-global-db');
  nodes.set(file, {deps:[...deps], flags:[...flags]});
}
const entrypoints = files.filter((p) => /\/app\/.*\/(route|page)\.(?:ts|tsx)$/.test(p)).sort();
const report = entrypoints.map((entry) => {
  const seen = new Set(), flags = new Set();
  function traverse(file) {
    if (seen.has(file)) return; seen.add(file);
    const node = nodes.get(file); if (!node) return;
    node.flags.forEach((f) => flags.add(f)); node.deps.forEach(traverse);
  }
  traverse(entry);
  return { entry:relative(process.cwd(),entry), flags:[...flags].sort() };
});
if (process.argv.includes('--json')) console.log(JSON.stringify(report,null,2));
else {
  const count = (flag) => report.filter((r) => r.flags.includes(flag)).length;
  console.log(`Entrypoints: ${report.length}; legacy global DB reachable: ${count('legacy-global-db')}; direct pg review: ${count('direct-pg')}; filesystem review: ${count('filesystem')}; cache review: ${count('cache-review')}; dynamic import review: ${count('dynamic-import-review')}`);
  for (const r of report.filter((x) => x.flags.length)) console.log(`${r.entry}\t${r.flags.join(', ')}`);
  console.log('Static import inventory only; dynamic behavior, permissions and tenant isolation require manual review and runtime tests.');
}
