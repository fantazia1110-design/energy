/**
 * BRAVO Backup Store — server-side access to the backup directory.
 * Read-only helpers by design; mutations happen via dedicated routes.
 * Path validation lives in src/lib/backup-guard.ts (shared with sandbox tests).
 */
import 'server-only';
import { existsSync, readFileSync, readdirSync, statSync, mkdirSync, openSync, fsyncSync, closeSync, writeSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { brotliDecompressSync } from 'node:zlib';
import { validateManifest, verifyBufferSha256 } from './backup-guard';

export const BACKUP_ROOT = String(process.env.BRAVO_BACKUP_ROOT || 'D:\\البرنامج\\نسخ احتياطية كوميت');

/**
 * Validate the backup root before touching anything.
 * Rejects: empty, relative, drive-less, inside PROJECT_ROOT, equal to cwd.
 * Returns { ok, root, reason? }.
 */
export function validateBackupRoot(): { ok: boolean; root: string; reason?: string } {
  const raw = String(process.env.BRAVO_BACKUP_ROOT || BACKUP_ROOT).trim();
  if (!raw) return { ok: false, root: BACKUP_ROOT, reason: 'BRAVO_BACKUP_ROOT is empty' };
  // Absolute + non-UNC on Windows; reject paths with '..' which would sneak out
  if (/\\/.test(raw) && /^[a-zA-Z]:[\\/]/.test(raw)) {
    // ok — drive absolute
  } else if (/^\\\\/.test(raw)) {
    return { ok: false, root: BACKUP_ROOT, reason: 'UNC share not allowed as backup root' };
  } else if (/^\//.test(raw)) {
    // posix absolute allowed only if it normalizes to itself
    if (raw.includes('..')) return { ok: false, root: BACKUP_ROOT, reason: 'path contains ..' };
  } else {
    return { ok: false, root: BACKUP_ROOT, reason: 'BRAVO_BACKUP_ROOT must be absolute (drive-letter)' };
  }
  if (raw.includes('..')) return { ok: false, root: BACKUP_ROOT, reason: 'path contains ..' };
  // Reject root inside project tree
  const projectRoot = process.cwd();
  const normRoot = raw.replaceAll('\\', '/').replace(/\/+$/, '').toLowerCase();
  const normProject = projectRoot.replaceAll('\\', '/').replace(/\/+$/, '').toLowerCase();
  if (normRoot === normProject || normRoot.startsWith(normProject + '/')) {
    return { ok: false, root: BACKUP_ROOT, reason: 'backup root must not be inside the project tree' };
  }
  return { ok: true, root: raw };
}
const SAFE_GLOB = /^[A-Za-z0-9._-]+$/;

function readJsonl(p: string, limit = 500) {
  if (!existsSync(p)) return [];
  const text = readFileSync(p, 'utf8');
  const out: any[] = [];
  for (const raw of text.split('\n')) {
    if (!raw.trim()) continue;
    try { out.push(JSON.parse(raw)); } catch { /* ignore malformed */ }
    if (out.length >= limit) break;
  }
  return out;
}

export type LogEntry = {
  ts: string;
  op?: string;
  path?: string;
  shaBefore?: string | null;
  shaAfter?: string | null;
  task?: string | null;
  commit?: string | null;
  testStatus?: string;
  bytesBefore?: number | null;
  bytesAfter?: number | null;
  sizeDelta?: number | null;
  id?: string;
};

export function listLog(opts: { limit?: number; since?: string; until?: string; pathContains?: string } = {}) {
  const file = join(BACKUP_ROOT, 'logs', 'log.jsonl');
  const rows = readJsonl(file, 2000);
  const { limit = 200, since, until, pathContains } = opts;
  return rows
    .filter((r: any) => !since || String(r.ts) >= since)
    .filter((r: any) => !until || String(r.ts) <= until)
    .filter((r: any) => !pathContains || String(r.path || '').includes(pathContains))
    .sort((a: any, b: any) => String(b.ts).localeCompare(String(a.ts)))
    .slice(0, limit);
}

export function listSnapshots(limit = 100) {
  const dir = join(BACKUP_ROOT, 'snapshots');
  if (!existsSync(dir)) return [];
  const entries: any[] = [];
  for (const id of readdirSync(dir, { withFileTypes: true })) {
    if (!id.isDirectory()) continue;
    if (!SAFE_GLOB.test(id.name)) continue;
    const mf = join(dir, id.name, 'manifest.json');
    if (!existsSync(mf)) continue;
    try {
      const j = JSON.parse(readFileSync(mf, 'utf8'));
      entries.push({ id: j.id || id.name, createdAt: j.createdAt, branch: j.branch || null, commit: j.commit || null, files: Array.isArray(j.files) ? j.files.length : 0, dir: join(dir, id.name) });
    } catch { /* skip */ }
  }
  return entries.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, limit);
}

export function listCommitBackups(limit = 100) {
  const dir = join(BACKUP_ROOT, 'commits');
  if (!existsSync(dir)) return [];
  const entries: any[] = [];
  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.json')) continue;
    try {
      const j = JSON.parse(readFileSync(join(dir, name), 'utf8'));
      entries.push(j);
    } catch { /* skip */ }
  }
  return entries.sort((a, b) => String(b.linkedAt || '').localeCompare(String(a.linkedAt || ''))).slice(0, limit);
}

export function getStats() {
  const blobsDir = join(BACKUP_ROOT, 'blobs');
  let count = 0, bytes = 0;
  if (existsSync(blobsDir)) {
    const walk = (d: string) => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const full = join(d, e.name);
        if (e.isDirectory()) walk(full);
        else { try { count++; bytes += statSync(full).size; } catch {} }
      }
    };
    walk(blobsDir);
  }
  const logFile = join(BACKUP_ROOT, 'logs', 'log.jsonl');
  const logBytes = existsSync(logFile) ? statSync(logFile).size : 0;
  const logLines = existsSync(logFile) ? readFileSync(logFile, 'utf8').split('\n').filter((l) => l.trim()).length : 0;
  return { blobs: count, blobBytes: bytes, logBytes, logLines, root: BACKUP_ROOT };
}

/**
 * Read and VERIFY a blob. Returns null if missing, corrupt, or hash-mismatch.
 * Never returns unverified bytes. A null result MUST abort any restore.
 */
export function readEntry(sha: string): Buffer | null {
  if (!/^[a-f0-9]{64}$/.test(sha)) return null;
  const dir = join(BACKUP_ROOT, 'blobs', sha.slice(0, 2), sha.slice(2, 4));
  const file = join(dir, sha);
  if (!existsSync(file)) return null;
  let buf: Buffer;
  try { buf = readFileSync(file); } catch { return null; }
  let raw: Buffer;
  try { raw = brotliDecompressSync(buf); } catch { return null; }
  if (createHash('sha256').update(raw).digest('hex') !== sha) return null;
  return raw;
}

/**
 * Safety snapshot of the CURRENT state of the given files.
 * Each entry: { rel, abs } — the file is copied into safety/<tag>/<rel>
 * and recorded in safety/<tag>/safety.json with { exists, bytes, sha256 }.
 * Every saved entry is hash-verified after copy; any failure aborts
 * the whole snapshot and returns null (no partial safety state).
 */
export function makeSafetySnapshot(tag: string, affected?: Array<{ rel: string; abs: string }>): string | null {
  const dir = join(BACKUP_ROOT, 'safety', tag);
  if (existsSync(dir)) return null;
  mkdirSync(dir, { recursive: true });

  const records: Array<{ rel: string; exists: boolean; bytes: number | null; sha256: string | null }> = [];

  for (const f of affected || []) {
    const rel = f.rel;
    const abs = f.abs;
    const dest = join(dir, ...rel.split('/'));
    if (!existsSync(abs)) {
      records.push({ rel, exists: false, bytes: null, sha256: null });
      continue;
    }
    try {
      const buf = readFileSync(abs);
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, buf, { flag: 'wx' });
      const srcHash = createHash('sha256').update(buf).digest('hex');
      const back = readFileSync(dest);
      if (createHash('sha256').update(back).digest('hex') !== srcHash) {
        throw new Error('safety copy hash mismatch for ' + rel);
      }
      records.push({ rel, exists: true, bytes: buf.length, sha256: srcHash });
    } catch (e) {
      try { rmSync(dir, { recursive: true, force: true }); } catch {}
      return null;
    }
  }

  const payload = {
    tag,
    createdAt: new Date().toISOString(),
    recent: listSnapshots(10).map((s) => s.id),
    files: records,
  };
  const fd = openSync(join(dir, 'safety.json'), 'w');
  try { writeSync(fd, JSON.stringify(payload, null, 2)); fsyncSync(fd); } finally { closeSync(fd); }
  return dir;
}
