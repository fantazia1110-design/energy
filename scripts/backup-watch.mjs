/**
 * ============================================================================
 * BRAVO Backup Watcher — manual, foreground, interactive-only
 * ----------------------------------------------------------------------------
 * Watches the project filesystem (selected paths only) and takes incremental
 * backups on every change batch. Does NOT run as a background service — the
 * user must invoke it explicitly. Periodic full snapshots are taken instead of
 * full project copies every change.
 * ============================================================================
 */
import { existsSync, readFileSync, statSync, watch } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ensureLayout,
  captureFile,
  captureProjectState,
  enumerateProjectFiles,
  getStats,
  getWatchedRoots,
  hashFile,
  readBlob,
  shouldSkipDir,
  shouldSkipFile,
} from './backup-core.mjs';
import { backupEncryptionEnabled, backupIntervalMs } from './control-policy.mjs';

// Validate backup root BEFORE ensureLayout() — reject dangerous values.
function guardBackupRoot() {
  const raw = String(process.env.BRAVO_BACKUP_ROOT || '').trim();
  if (!raw) { console.error('[backup] BRAVO_BACKUP_ROOT is required (absolute path).'); process.exit(2); }
  if (/^\\\\/.test(raw)) { console.error('[backup] UNC share not allowed as backup root.'); process.exit(2); }
  if (!/^[A-Za-z]:[\\/]/.test(raw) && !raw.startsWith('/')) {
    console.error('[backup] Backup root must be absolute (drive-letter or / path).');
    process.exit(2);
  }
  if (raw.includes('..')) { console.error('[backup] Backup root must not contain ..'); process.exit(2); }
  const normP = raw.replaceAll('\\', '/').toLowerCase().replace(/\/+$/, '');
  const normCwd = process.cwd().replaceAll('\\', '/').toLowerCase().replace(/\/+$/, '');
  if (normP === normCwd || normP.startsWith(normCwd + '/')) {
    console.error('[backup] Backup root must be OUTSIDE the project directory.');
    process.exit(2);
  }
  return raw;
}

const ROOT = process.cwd();
const DEBOUNCE_MS = Number(process.env.BRAVO_BACKUP_DEBOUNCE || 1500);
const VERBOSE = process.argv.includes('--verbose') || process.env.BRAVO_BACKUP_VERBOSE === '1';
/* تكرار اللقطات الكاملة: BRAVO_BACKUP_SNAP_MS > BRAVO_BACKUP_FREQUENCY > المحرك المركزي
   (security_backup.autoBackupFrequency) > الافتراضي القديم 10 دقائق. */
let SNAP_INTERVAL_MS = Number(process.env.BRAVO_BACKUP_SNAP_MS || 10 * 60 * 1000);

const WATCH_DIRS = ['src', 'scripts', 'electron', 'public', 'docs', 'e2e'];
const WATCH_FILES = ['package.json', 'next.config.ts', 'tsconfig.json', 'drizzle.config.json', 'drizzle.config.ts', 'postcss.config.mjs', 'eslint.config.mjs', '.gitattributes'];

let timer = null;
let lastFullSnapshot = 0;
let snapshotDebounce = null;
const lastShas = new Map();

function log(msg) {
  console.log('[backup] ' + msg);
}

function seededMap() {
  const m = new Map();
  for (const e of enumerateProjectFiles(ROOT)) m.set(e.path, e.sha);
  return m;
}

async function fullInitialScan() {
  const files = enumerateProjectFiles(ROOT);
  log('initial scan: ' + files.length + ' files');
  for (const f of files) lastShas.set(f.path, f.sha);
  log('stats: ' + JSON.stringify(getStats()));
}

function stillExists(p) {
  try { return statSync(p).isFile(); } catch { return false; }
}

async function captureChanged(files) {
  if (!files.size) return;
  for (const rel of files) {
    const abs = join(ROOT, rel);
    if (!stillExists(abs)) {
      // deletion
      const prev = lastShas.get(rel) || null;
      log('delete: ' + rel);
      // Note: we store the metadata entry but no blob to hash.
      // For restore availability, we keep the last known blob under shaBefore if present.
      if (prev) {
        // store a deletion marker with the previous blob sha
        const { appendLog } = await import('./backup-core.mjs');
        appendLog({ v: 1, ts: new Date().toISOString(), op: 'delete', path: rel, shaBefore: prev, shaAfter: null, bytesBefore: 0, bytesAfter: 0, sizeDelta: null, task: null, commit: null, testStatus: 'unverified' });
        lastShas.delete(rel);
      }
      continue;
    }
    let st;
    try { st = statSync(abs); } catch { continue; }
    if (shouldSkipDir(rel) || shouldSkipFile(rel, st.size)) continue;
    let sha;
    try { sha = hashFile(abs); } catch { continue; }
    const prev = lastShas.get(rel) || null;
    if (prev === sha) continue;
    if (VERBOSE) log('changed: ' + rel);
    const r = captureFile(ROOT, abs, { op: prev ? 'modify' : 'create', beforeSha: prev, beforeBytes: 0, testStatus: 'unverified' });
    if (r.sha) lastShas.set(rel, r.sha);
  }
}

function debounceFlush() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(async () => {
    const pending = new Set(pendingChanges);
    pendingChanges.clear();
    timer = null;
    try { await captureChanged(pending); } catch (e) { console.error('[backup] error:', e); }
  }, DEBOUNCE_MS);
}

let pendingChanges = new Set();

function watchOne(target) {
  try {
    watch(target, { recursive: true }, (eventType, filename) => {
      if (!filename) return;
      const norm = String(filename).replaceAll('\\', '/');
      const rel = relative(ROOT, join(target, norm)).replaceAll('\\', '/');
      if (shouldSkipDir(rel)) return;
      pendingChanges.add(rel);
      debounceFlush();
    });
    log('watching: ' + target);
  } catch (e) {
    console.error('[backup] cannot watch ' + target + ': ' + (e && e.message));
  }
}

async function main() {
  guardBackupRoot();
  ensureLayout();

  // 1) تشفير البLOBات من المحرك المركزي (security_backup.encryptBackupsAes256)
  const encryption = await backupEncryptionEnabled();
  process.env.BRAVO_BACKUP_ENCRYPT = encryption.enabled ? '1' : '0';
  log('encryption: ' + (encryption.enabled ? 'AES-256-GCM' : 'off') + ' (' + encryption.source + ')');

  // 2) تكرار النسخ التلقائي (security_backup.autoBackupFrequency)
  const envSnapMs = Number(process.env.BRAVO_BACKUP_SNAP_MS);
  const interval = await backupIntervalMs({
    envMs: Number.isFinite(envSnapMs) && envSnapMs > 0 ? envSnapMs : undefined,
    envFrequency: String(process.env.BRAVO_BACKUP_FREQUENCY || '').trim() || undefined,
    fallbackMs: 10 * 60 * 1000,
  });
  SNAP_INTERVAL_MS = interval.ms;
  log('snapshot interval: ' + Math.round(interval.ms / 60000) + ' min (' + (interval.frequency || interval.source) + ')');

  log('starting manual backup watcher — ctrl+c to stop');
  await fullInitialScan();
  const watched = [...getWatchedRoots(ROOT)];
  for (const target of watched) watchOne(target);
  // periodic full snapshot
  setInterval(async () => {
    if (snapshotDebounce) return;
    snapshotDebounce = setTimeout(async () => {
      try {
        lastFullSnapshot = Date.now();
        const r = captureProjectState(ROOT, { id: 'SNAP-' + Date.now(), commit: null });
        log('snapshot: ' + r.count + ' files');
      } catch (e) { console.error('[backup] snapshot error:', e); }
      snapshotDebounce = null;
    }, 250);
  }, SNAP_INTERVAL_MS);
  process.on('SIGINT', () => { log('stopping — goodbye'); process.exit(0); });
  process.on('SIGTERM', () => { log('stopping — goodbye'); process.exit(0); });
}

main().catch((e) => { console.error('[backup] fatal:', e); process.exit(1); });
