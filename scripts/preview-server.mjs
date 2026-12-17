/** Persistent preview listener with blue/green production backend handover. */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { existsSync, mkdirSync, symlinkSync, readFileSync, writeFileSync, rmSync, renameSync } from 'node:fs';
import { resolve, dirname, relative } from 'node:path';
import http from 'node:http';
import { createPreviewGateway } from './preview-gateway.mjs';

const next = fileURLToPath(new URL('../node_modules/next/dist/bin/next', import.meta.url));
const stable = process.argv.includes('--stable');
const pointer = resolve('.cache/preview-active');
const pidFile = resolve('.cache/preview-supervisor.pid');
const port = Number(process.env.PORT || 5000);
let backendPort = port + 1;
let child;
let stopping = false;
let reloading = false;
let failures = 0;
let timer;
const children = new Set();
const gateway = createPreviewGateway({ backendPort: () => backendPort });

function buildDirectory(candidate = false) {
  const source = candidate && existsSync('.cache/preview-candidate') ? resolve('.cache/preview-candidate') : pointer;
  const dir = existsSync(source) ? readFileSync(source, 'utf8').trim() : '.cache/production-next';
  if (!['.cache/production-next', '.cache/preview-blue', '.cache/preview-green'].includes(dir)) throw new Error('Invalid preview build directory');
  const root = resolve(dir);
  if (!existsSync(resolve(root, 'standalone/server.js')) || !existsSync(resolve(root, 'BUILD_ID'))) throw new Error('Production build missing. Run npm run build:preview first.');
  for (const [source, target] of [
    [resolve('public'), resolve(root, 'standalone/public')],
    [resolve(root, 'static'), resolve(root, 'standalone', dir, 'static')],
  ]) {
    if (!existsSync(target)) {
      mkdirSync(dirname(target), { recursive: true });
      symlinkSync(relative(dirname(target), source), target, 'dir');
    }
  }
  return root;
}

function launch(targetPort, candidate = false) {
  const root = stable ? buildDirectory(candidate) : null;
  const version = root ? readFileSync(resolve(root, 'BUILD_ID'), 'utf8').trim() : '';
  const args = stable
    ? ['--max-old-space-size=768', '--env-file-if-exists=.env.local', resolve(root, 'standalone/server.js')]
    : ['--max-old-space-size=1280', next, 'dev', '--webpack', '--hostname', '127.0.0.1', '--port', String(targetPort)];
  console.log(`[preview] Starting ${stable ? 'production' : 'development'} backend on 127.0.0.1:${targetPort}`);
  const process = spawn(globalThis.process.execPath, args, {
    stdio: 'inherit',
    env: {
      ...globalThis.process.env, PORT: String(targetPort), HOSTNAME: '127.0.0.1',
      // BRAVO_PREVIEW_RUNTIME=1 يجعل كوكي الجلسة المقسّمة (Partitioned) تعمل داخل
      // معاينة Arena المضمّنة عبر موقع آخر؛ في الإنتاج لا يفعّل أي تجاوز مصادقة.
      BRAVO_PREVIEW_RUNTIME: globalThis.process.env.BRAVO_PREVIEW_RUNTIME || (stable ? '0' : '1'), NEXT_TELEMETRY_DISABLED: '1',
      NODE_OPTIONS: stable ? '--max-old-space-size=768' : '--max-old-space-size=1280',
      ...(stable ? { NODE_ENV: 'production', BRAVO_APP_BUILD_ID: version } : {}),
    },
  });
  children.add(process);
  process.on('error', error => console.error('[preview] Spawn error:', error.message));
  const started = Date.now();
  process.on('exit', (code, signal) => {
    children.delete(process);
    if (stopping || process !== child) return;
    failures = Date.now() - started > 60_000 ? 0 : failures + 1;
    const delay = Math.min(10_000, 1000 * 2 ** Math.min(failures, 4));
    console.error(`[preview] Active backend exited (${signal || code}); retry in ${delay}ms`);
    timer = setTimeout(start, delay);
  });
  return { process, version, root };
}
function start() {
  if (stopping) return;
  try { child = launch(backendPort).process; }
  catch (error) { console.error('[preview]', error.message); timer = setTimeout(start, 5000); }
}
function probe(targetPort, version) {
  return new Promise(resolveProbe => {
    const request = http.get({ hostname: '127.0.0.1', port: targetPort, path: '/api/app-version', timeout: 1500 }, response => {
      let body = '';
      response.on('data', chunk => { body += chunk; });
      response.on('end', () => {
        try { resolveProbe(response.statusCode === 200 && JSON.parse(body).version === version); }
        catch { resolveProbe(false); }
      });
      response.on('error', () => resolveProbe(false));
    });
    request.on('timeout', () => request.destroy());
    request.on('error', () => resolveProbe(false));
  });
}
async function reload() {
  if (!stable || stopping || reloading) return;
  reloading = true;
  let candidate;
  try {
    const target = backendPort === port + 1 ? port + 2 : port + 1;
    candidate = launch(target, true);
    let ready = false;
    const deadline = Date.now() + 30_000;
    while (!stopping && candidate.process.exitCode === null && Date.now() < deadline) {
      if (await probe(target, candidate.version)) { ready = true; break; }
      await new Promise(done => setTimeout(done, 250));
    }
    if (!ready || stopping) throw new Error('Candidate did not pass readiness; original backend retained');
    writeFileSync(`${pointer}.tmp`, relative(resolve('.'), candidate.root));
    renameSync(`${pointer}.tmp`, pointer);
    const old = child;
    clearTimeout(timer);
    child = candidate.process;
    backendPort = target;
    failures = 0;
    console.log(`[preview] Handover ready: ${candidate.version} on ${target}; public listener unchanged`);
    // Let requests already in flight finish before retiring the old server.
    const retire = setTimeout(() => {
      old?.kill('SIGTERM');
      setTimeout(() => { if (old?.exitCode === null) old.kill('SIGKILL'); }, 5000).unref();
    }, 30_000);
    retire.unref();
  } catch (error) {
    console.error('[preview] Reload rejected:', error.message);
    candidate?.process.kill('SIGTERM');
  } finally { reloading = false; }
}
process.on('SIGUSR2', reload);
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    stopping = true;
    clearTimeout(timer);
    if (existsSync(pidFile) && readFileSync(pidFile, 'utf8').trim() === String(process.pid)) rmSync(pidFile);
    gateway.close();
    for (const server of children) server.kill(signal);
    setTimeout(() => { for (const server of children) server.kill('SIGKILL'); process.exit(0); }, 5000).unref();
  });
}
gateway.on('error', error => { console.error('[preview] Gateway failed:', error.message); process.exit(1); });
gateway.listen(port, '0.0.0.0', () => {
  mkdirSync(dirname(pidFile), { recursive: true });
  writeFileSync(pidFile, String(process.pid));
  console.log(`[preview] Persistent gateway on 0.0.0.0:${port}`);
  start();
});
