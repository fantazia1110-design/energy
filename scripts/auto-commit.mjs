/** Local auto-save commits. Never switches branches or pushes to a remote. */
import { execFileSync } from 'node:child_process';
import { watch, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const watched = ['src', 'scripts', 'docs', 'e2e', 'package.json', 'package-lock.json', 'next.config.ts', 'tsconfig.json', 'tsconfig.preview.json', '.gitignore'];
const quietMs = 15_000;
let timer;
let stopped = false;
function git(...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}
const branch = git('branch', '--show-current');
if (!branch) throw new Error('Auto-save requires an attached working branch.');
function commit() {
  if (stopped) return;
  try {
    if (git('branch', '--show-current') !== branch) {
      console.error('[auto-save] Branch changed; stopping to avoid committing to another branch.');
      process.exit(1);
    }
    if (!git('status', '--porcelain')) return;
    // Standard git ignore rules exclude local env, database, cache and builds.
    git('add', '-A');
    if (!git('diff', '--cached', '--name-only')) return;
    const message = `Auto-save: workspace updates ${new Date().toISOString()}`;
    const output = git('commit', '-m', message);
    console.log(`[auto-save] Saved on ${branch}: ${output.split('\n')[0]}`);
  } catch (error) {
    console.error('[auto-save] Commit FAILED; changes remain in the working tree:', error.stderr?.toString() || error.message);
  }
}
function schedule() {
  clearTimeout(timer);
  timer = setTimeout(() => { timer = undefined; commit(); }, quietMs);
}
const watchers = [];
for (const path of watched) {
  if (!existsSync(join(root, path))) continue;
  try {
    watchers.push(watch(join(root, path), { recursive: true }, (_, name) => {
      if (name && /(^|[/\\])(node_modules|\.git|\.cache|\.next)([/\\]|$)/.test(String(name))) return;
      schedule();
    }));
  } catch (error) { console.warn(`[auto-save] Watch unavailable for ${path}: ${error.message}; polling remains active.`); }
}
// Polling covers missed filesystem events, replaced watched files and deletions.
const polling = setInterval(() => { if (!timer) commit(); }, 30_000);
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    stopped = true;
    clearTimeout(timer);
    clearInterval(polling);
    for (const watcher of watchers) watcher.close();
    process.exit(0);
  });
}
console.log(`[auto-save] Watching ${branch}; commit after 15s idle, polling every 30s. Local only; no push.`);
commit();
