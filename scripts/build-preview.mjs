/** Build an inactive slot; never stop the running gateway or modify its build. */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, renameSync, mkdirSync, openSync, closeSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { setPriority } from 'node:os';

mkdirSync('.cache', { recursive: true });
let lock;
try { lock = openSync('.cache/preview-build.lock', 'wx'); }
catch { throw new Error('Another preview build is running. Check .cache/preview-build.lock before retrying.'); }
try {
  const pointer = '.cache/preview-active';
  const current = existsSync(pointer) ? readFileSync(pointer, 'utf8').trim() : '.cache/production-next';
  const target = current === '.cache/preview-blue' ? '.cache/preview-green' : '.cache/preview-blue';
  console.log(`[preview-build] Building ${target}; current application stays online`);
  const heap = Number(process.env.PREVIEW_BUILD_HEAP_MB || 1280);
  if(!Number.isInteger(heap) || heap<512 || heap>4096) throw new Error('Invalid preview build heap');
  const build = spawn(process.execPath, [`--max-old-space-size=${heap}`, 'node_modules/next/dist/bin/next', 'build', '--webpack'], {
    stdio: 'inherit',
    detached: true,
    env: { ...process.env, BRAVO_STABLE_BUILD: '1', NEXT_DIST_DIR: target, NODE_OPTIONS: `--max-old-space-size=${heap}` },
  });
  // Build workers inherit lower CPU priority, leaving interactive requests first.
  try { setPriority(build.pid, 15); } catch (error) { console.warn('[preview-build] Cannot lower build priority:', error.message); }
  const code = await new Promise((done, reject) => { build.on('error', reject); build.on('exit', (code, signal) => {
    try { process.kill(-build.pid, 'SIGTERM'); } catch { /* Build group already exited. */ }
    if (signal) console.error(`[preview-build] Build terminated by ${signal}`);
    done(code);
  }); });
  if (code !== 0) throw new Error(`Build failed (${code}); active build unchanged`);
  for (const path of ['BUILD_ID', 'standalone/server.js']) {
    if (!existsSync(resolve(target, path))) throw new Error(`Incomplete build: ${path}; active build unchanged`);
  }
  writeFileSync('.cache/preview-candidate.tmp', target);
  renameSync('.cache/preview-candidate.tmp', '.cache/preview-candidate');
  const pidFile = '.cache/preview-supervisor.pid';
  if (existsSync(pidFile)) {
    const pid = Number(readFileSync(pidFile, 'utf8').trim());
    // Avoid signalling an unrelated process if a stale PID file is left behind.
    const cmdline = Number.isInteger(pid) && pid > 1 && existsSync(`/proc/${pid}/cmdline`)
      ? readFileSync(`/proc/${pid}/cmdline`, 'utf8') : '';
    if (cmdline.includes('scripts/preview-server.mjs') && cmdline.includes('--stable')) {
      process.kill(pid, 'SIGUSR2');
      const expected = readFileSync(resolve(target, 'BUILD_ID'), 'utf8').trim();
      let activated = false;
      const deadline = Date.now() + 45_000;
      while (Date.now() < deadline) {
        try {
          const response = await fetch(`http://127.0.0.1:${process.env.PORT || 5000}/api/app-version`, { signal: AbortSignal.timeout(2000) });
          if (response.ok && (await response.json()).version === expected) { activated = true; break; }
        } catch { /* Keep old server running while candidate starts. */ }
        await new Promise(done => setTimeout(done, 500));
      }
      if (!activated) throw new Error('Build completed but activation was not confirmed; inspect supervisor logs.');
      console.log(`[preview-build] Activated and verified ${expected}; public listener stayed online.`);
    } else {
      writeFileSync(pointer, target);
      console.log('[preview-build] No live stable supervisor. Run PORT=5000 npm run start:preview.');
    }
  } else {
    writeFileSync(pointer, target);
    console.log('[preview-build] Ready. Run PORT=5000 npm run start:preview.');
  }
} finally {
  closeSync(lock);
  rmSync('.cache/preview-build.lock', { force: true });
}
