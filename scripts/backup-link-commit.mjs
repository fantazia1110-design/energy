/**
 * ============================================================================
 * BRAVO Backup — Link Git commit to a restore point (snapshot).
 * ----------------------------------------------------------------------------
 * Called automatically after every git commit (by the commit hook or manually).
 * Creates a snapshot manifest and links it to the commit SHA.
 * ============================================================================
 */
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ensureLayout,
  captureProjectState,
  getStats,
  getLogStats,
  linkCommit,
} from './backup-core.mjs';

const ROOT = process.cwd();

function validateBackupRoot() {
  const raw = String(process.env.BRAVO_BACKUP_ROOT || '').trim();
  if (!raw) { console.error('[backup-link] BRAVO_BACKUP_ROOT not set (absolute path required).'); process.exit(2); }
  if (/^\\\\/.test(raw)) { console.error('[backup-link] UNC share not allowed as backup root.'); process.exit(2); }
  if (!/^[A-Za-z]:[\\/]/.test(raw) && !raw.startsWith('/')) {
    console.error('[backup-link] Backup root must be absolute (drive-letter or / path).');
    process.exit(2);
  }
  if (raw.includes('..')) { console.error('[backup-link] Path contains ..'); process.exit(2); }
  const norm = raw.replaceAll('\\', '/').toLowerCase().replace(/\/+$/, '');
  const cwd = process.cwd().replaceAll('\\', '/').toLowerCase().replace(/\/+$/, '');
  if (norm === cwd || norm.startsWith(cwd + '/')) {
    console.error('[backup-link] Backup root must be outside the project directory.');
    process.exit(2);
  }
  return raw;
}

function gitAvailable() {
  try {
    execSync('git rev-parse --is-inside-work-tree', { cwd: ROOT, stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function currentHead() {
  if (!gitAvailable()) return null;
  try {
    return execSync('git rev-parse HEAD', { cwd: ROOT, encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
}

function currentBranch() {
  if (!gitAvailable()) return null;
  try {
    return execSync('git rev-parse --abbrev-ref HEAD', { cwd: ROOT, encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
}

async function main() {
  validateBackupRoot();
  ensureLayout();
  const commit = currentHead();
  const branch = currentBranch();
  if (!commit) {
    // Git missing — still take a snapshot so backups continue without git
    const id = 'SNAPSHOT-' + Date.now().toString(36);
    try {
      const s = captureProjectState(ROOT, { id, commit: null, branch: null, task: 'git-unavailable' });
      console.log('[backup-link] git unavailable — snapshot taken anyway (' + s.count + ' files)');
    } catch (e) {
      // Non-fatal: if even the pre-state doesn't work, nothing we can do
      console.log('[backup-link] git unavailable AND capture failed:', e && e.message);
    }
    return;
  }
  try {
    const id = 'LINK-' + commit.slice(0, 12) + '-' + Date.now().toString(36);
    const s = captureProjectState(ROOT, { id, commit, branch, task: 'linked-to-commit' });
    console.log('[backup-link] snapshot', id, 'at', commit.slice(0, 7), '->', s.count, 'files');
    try {
      linkCommit(commit, s.manifest.dir);
      console.log('[backup-link] linked -> ' + s.manifest.dir);
    } catch (e) {
      console.log('[backup-link] linkCommit failed (non-fatal):', e && e.message);
    }
  } catch (e) {
    // Non-fatal by design — never block the backup commit
    console.log('[backup-link] captureProjectState failed (non-fatal):', e && e.message);
    return;
  }
  try {
    const st = getStats();
    const lg = getLogStats();
    console.log('[backup-link] stats:', JSON.stringify(st), 'log lines:', lg.lines);
  } catch (e) {
    console.log('[backup-link] stats read failed (non-fatal):', e && e.message);
  }
}

main().catch((e) => { console.error('[backup-link] fatal:', e); process.exit(1); });
