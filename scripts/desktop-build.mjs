import { execSync, spawnSync } from 'node:child_process';
import { existsSync, cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const standalone = join(root, '.next', 'standalone');

console.log('[desktop-build] building Next.js standalone output...');
execSync('npx next build', { cwd: root, stdio: 'inherit' });

if (!existsSync(join(standalone, 'server.js'))) {
  console.error('standalone output missing server.js - build failed?');
  process.exit(1);
}

const staticSrc = join(root, '.next', 'static');
const publicSrc = join(root, 'public');
const staticDst = join(standalone, '.next');
const publicDst = join(standalone, 'public');

mkdirSync(staticDst, { recursive: true });
rmSync(join(staticDst, 'static'), { recursive: true, force: true });
cpSync(staticSrc, join(staticDst, 'static'), { recursive: true });
console.log('[desktop-build] copied .next/static into standalone');

if (existsSync(publicSrc)) {
  rmSync(publicDst, { recursive: true, force: true });
  cpSync(publicSrc, publicDst, { recursive: true });
  console.log('[desktop-build] copied public into standalone');
}

// Single source: migrations + seed live in scripts/ only; copy into desktop resources at build time.
const dbDst = join(root, 'desktop-resources', 'db');
mkdirSync(join(dbDst, 'migrations'), { recursive: true });
cpSync(join(root, 'scripts', 'migrations'), join(dbDst, 'migrations'), { recursive: true });
cpSync(join(root, 'scripts', 'seed.mjs'), join(dbDst, 'seed.mjs'));
console.log('[desktop-build] synced migrations+seed from scripts/ (single source)');

const nodeExe = join(root, 'desktop-resources', 'node', 'node.exe');
if (!existsSync(nodeExe)) {
  console.error('desktop-resources/node/node.exe missing - cannot package');
  process.exit(1);
}

const nodeVersion = spawnSync(nodeExe, ['--version'], { encoding: 'utf8' });
console.log(`[desktop-build] bundled node: ${nodeVersion.stdout.trim()}`);
console.log('[desktop-build] done');