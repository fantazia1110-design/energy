/**
 * ============================================================================
 * BRAVO Backup Core — content-addressed storage + append-only log
 * ----------------------------------------------------------------------------
 * • Stores every distinct file content once (SHA256-keyed), compressed with
 *   Brotli quality 4 so storage stays light without CPU overhead.
 * • Never overwrites blobs; never deletes blobs automatically.
 * • Log is an append-only JSONL at logs/log.jsonl with one line per change.
 * ============================================================================
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { brotliCompressSync, brotliDecompressSync, constants } from 'node:zlib';
import {
  closeSync,
  existsSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  renameSync,
  statSync,
  writeFileSync,
  writeSync,
} from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { isValidSha256 } from './backup-guard.mjs';
import { homedir } from 'node:os';

export const BACKUP_ROOT = String(process.env.BRAVO_BACKUP_ROOT || 'D:\\البرنامج\\نسخ احتياطية كوميت');

export const BLOBS_DIR = join(BACKUP_ROOT, 'blobs');
export const LOGS_DIR = join(BACKUP_ROOT, 'logs');
export const LOG_FILE = join(LOGS_DIR, 'log.jsonl');
export const SNAPSHOTS_DIR = join(BACKUP_ROOT, 'snapshots');
export const COMMITS_DIR = join(BACKUP_ROOT, 'commits');
export const METADATA_DIR = join(BACKUP_ROOT, 'metadata');
export const SAFETY_DIR = join(BACKUP_ROOT, 'safety');
export const INDEX_DIR = join(BACKUP_ROOT, 'index');
export const CONFIG_DIR = join(BACKUP_ROOT, 'config');

export const LIMITS = {
  maxBlobUncompressed: 64 * 1024 * 1024, // 64 MB — skip bigger files (rare)
  maxFileToWatch: 5 * 1024 * 1024,       // 5 MB — skip beyond this from backup
  maxLogFileAgeDays: 3650,               // retention marker only; never auto-deleted
};

const PROJECT_ROOT = process.cwd();

function isSafeBackupRoot(raw) {
  if (!raw) return false;
  if (/^\\\\/.test(raw)) return false;                                             // UNC
  if (!/^[A-Za-z]:[\\/]/.test(raw) && !raw.startsWith('/')) return false;           // must be absolute
  if (raw.includes('..')) return false;
  const norm = String(raw).replaceAll('\\', '/').toLowerCase().replace(/\/+$/, '');
  const cwd = PROJECT_ROOT.replaceAll('\\', '/').toLowerCase().replace(/\/+$/, '');
  if (norm === cwd || norm.startsWith(cwd + '/')) return false;                     // must be OUTSIDE project
  return true;
}

const BACKUP_ROOT_VALIDATED = isSafeBackupRoot(BACKUP_ROOT);

/** Fail fast if the configured backup root is unsafe. Callers that need absolute certainty must use this. */
export function assertBackupRoot() {
  if (!BACKUP_ROOT_VALIDATED) {
    throw new Error('Invalid BRAVO_BACKUP_ROOT (must be absolute, outside project, no ../): ' + (BACKUP_ROOT || '(missing)'));
  }
}

/** Ensure the full tree exists without overwriting existing files. */
export function ensureLayout() {
  assertBackupRoot();
  for (const d of [BLOBS_DIR, LOGS_DIR, SNAPSHOTS_DIR, COMMITS_DIR, METADATA_DIR, SAFETY_DIR, INDEX_DIR, CONFIG_DIR]) {
    if (!existsSync(d)) mkdirSync(d, { recursive: true });
  }
}

/** SHA256 of raw file bytes. */
export function hashBytes(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

export function hashFile(absPath) {
  const buf = readFileSync(absPath);
  return hashBytes(buf);
}

export function sha256ToBlobPath(sha) {
  /* البصمة لازم 64 خانة hex — يمنع أي حقن مسار عبر اسم blob */
  if (!isValidSha256(sha)) throw new Error('بصمة blob غير صالحة: ' + String(sha).slice(0, 80));
  const dir = join(BLOBS_DIR, sha.slice(0, 2), sha.slice(2, 4));
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  return join(dir, sha);
}

export function blobExists(sha) {
  return existsSync(sha256ToBlobPath(sha));
}

/** Store a blob (compressed) idempotently. */
/* ============================================================
 * تشفير البLOBات — security_backup.encryptBackupsAes256
 * ------------------------------------------------------------
 * • AES-256-GCM، مفتاح 32 بايت، IV عشوائي 12 بايت لكل ملف.
 * • الشكل على القرص: "BRVB1" + iv(12) + tag(16) + ciphertext.
 * • المفتاح: BRAVO_BACKUP_KEY (64 خانة hex) أو BRAVO_BACKUP_KEY_FILE أو
 *   config/backup.key داخل جذر النسخ (يُنشأ تلقائيًا بصلاحية 0600).
 * • التفعيل: BRAVO_BACKUP_ENCRYPT=1 (يضبطه backup-watch من المحرك المركزي).
 * • البLOBات القديمة غير المشفّرة تُقرأ عادي (توافق خلفي كامل).
 * ============================================================ */
const ENCRYPT_MAGIC = Buffer.from('BRVB1', 'ascii');

export function encryptionEnabled() {
  return process.env.BRAVO_BACKUP_ENCRYPT === '1';
}

let cachedKey = null;
export function encryptionKey() {
  if (cachedKey) return cachedKey;
  const inline = String(process.env.BRAVO_BACKUP_KEY || '').trim();
  const keyFile = String(process.env.BRAVO_BACKUP_KEY_FILE || '').trim() || join(CONFIG_DIR, 'backup.key');
  let hex = inline;
  if (!hex) {
    if (existsSync(keyFile)) hex = String(readFileSync(keyFile, 'utf8')).trim();
    else {
      hex = randomBytes(32).toString('hex');
      mkdirSync(dirname(keyFile), { recursive: true });
      writeFileSync(keyFile, hex + '\n', { mode: 0o600 });
    }
  }
  if (!/^[0-9a-f]{64}$/i.test(hex)) {
    throw new Error('مفتاح تشفير النسخ غير صالح (لازم 64 خانة hex): ' + keyFile);
  }
  cachedKey = Buffer.from(hex, 'hex');
  return cachedKey;
}

function encryptBuffer(buf) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const body = Buffer.concat([cipher.update(buf), cipher.final()]);
  return Buffer.concat([ENCRYPT_MAGIC, iv, cipher.getAuthTag(), body]);
}

function decryptBuffer(buf) {
  const iv = buf.subarray(ENCRYPT_MAGIC.length, ENCRYPT_MAGIC.length + 12);
  const tag = buf.subarray(ENCRYPT_MAGIC.length + 12, ENCRYPT_MAGIC.length + 28);
  const body = buf.subarray(ENCRYPT_MAGIC.length + 28);
  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]);
}

export function putBlob(absPath) {
  const raw = readFileSync(absPath);
  if (raw.length > LIMITS.maxBlobUncompressed) {
    return { sha: null, stored: false, reason: 'too-large', bytes: raw.length };
  }
  const sha = hashBytes(raw);
  const dest = sha256ToBlobPath(sha);
  if (existsSync(dest)) return { sha, stored: false, reason: 'dedup', bytes: raw.length };
  const compressed = brotliCompressSync(raw, {
    params: { [constants.BROTLI_PARAM_QUALITY]: 4, [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_GENERIC },
  });
  const stored = encryptionEnabled() ? encryptBuffer(compressed) : compressed;
  const tmp = dest + '.tmp-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  writeFileSync(tmp, stored, { flag: 'wx' });
  // atomic rename
  renameSync(tmp, dest);
  return { sha, stored: true, reason: 'stored', bytes: raw.length, compressed: compressed.length, encrypted: stored !== compressed };
}

export function readBlob(sha) {
  if (!isValidSha256(sha)) return null;
  const p = sha256ToBlobPath(sha);
  if (!existsSync(p)) return null;
  let buf;
  try { buf = readFileSync(p); } catch { return null; }
  /* مشفّر؟ نفكّ التشفير الأول ثم فك الضغط */
  if (buf.length > ENCRYPT_MAGIC.length && buf.subarray(0, ENCRYPT_MAGIC.length).equals(ENCRYPT_MAGIC)) {
    try { buf = decryptBuffer(buf); } catch { return null; }
  }
  let raw;
  try { raw = brotliDecompressSync(buf); } catch { return null; }
  if (createHash('sha256').update(raw).digest('hex') !== sha) return null;
  return raw;
}

/** Append a single line to the JSONL log. */
export function appendLog(entry) {
  const line = JSON.stringify(entry) + '\n';
  const fd = openSync(LOG_FILE, 'a');
  try {
    writeSync(fd, line, null, 'utf8');
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
}

export function readLogLines({ from, to, limit } = {}) {
  if (!existsSync(LOG_FILE)) return [];
  const text = readFileSync(LOG_FILE, 'utf8');
  const lines = [];
  let row = 0;
  for (const rawLine of text.split('\n')) {
    if (!rawLine.trim()) continue;
    row += 1;
    if (from && row < from) continue;
    if (to && row > to) break;
    try {
      lines.push(JSON.parse(rawLine));
    } catch {
      // ignore malformed line but keep reading
    }
    if (limit && lines.length >= limit) break;
  }
  return lines;
}

/** Quick integrity check of one blob by re-hashing after decompression. */
export function verifyBlob(sha) {
  const raw = readBlob(sha);
  if (!raw) return false;
  return hashBytes(raw) === sha;
}

/** Write a snapshot manifest listing every tracked file + its current sha. */
export function writeManifest(entries, meta = {}) {
  const dir = join(SNAPSHOTS_DIR, String(meta.id || Date.now()));
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  const manifestPath = join(dir, 'manifest.json');
  const payload = {
    id: meta.id || null,
    createdAt: new Date().toISOString(),
    branch: meta.branch || null,
    commit: meta.commit || null,
    files: entries.map((e) => ({ path: toPosix(e.path), sha256: e.sha, bytes: e.bytes, mtimeMs: e.mtimeMs })),
  };
  writeFileSync(manifestPath, JSON.stringify(payload, null, 2), 'utf8');
  return { dir, manifestPath, count: payload.files.length };
}

/** Track a snapshot for a Git commit in commits/<sha>.json */
export function linkCommit(commitSha, snapshotDir) {
  if (!existsSync(COMMITS_DIR)) mkdirSync(COMMITS_DIR, { recursive: true });
  const doc = { commit: commitSha, snapshotDir, linkedAt: new Date().toISOString() };
  writeFileSync(join(COMMITS_DIR, `${commitSha}.json`), JSON.stringify(doc, null, 2), 'utf8');
}

/** Posix-style path relative to the project root for portable storage. */
export function toPosix(p) {
  return String(p || '').replaceAll(sep, '/');
}

/** Stats from the blob store. */
export function getStats() {
  let count = 0;
  let bytes = 0;
  if (existsSync(BLOBS_DIR)) {
    const walk = (dir) => {
      for (const name of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, name.name);
        if (name.isDirectory()) walk(full);
        else {
          count++;
          try { bytes += statSync(full).size; } catch {}
        }
      }
    };
    walk(BLOBS_DIR);
  }
  return { blobs: count, blobBytes: bytes, writesToLimit: LIMITS.maxBlobUncompressed };
}

export function getLogStats() {
  if (!existsSync(LOG_FILE)) return { lines: 0, size: 0 };
  const buf = readFileSync(LOG_FILE);
  const lines = buf.toString('utf8').split('\n').filter((l) => l.trim()).length;
  return { lines, size: buf.length };
}

/* ============================================================
   Project-level capture — walk tracked paths and store deltas.
   ============================================================ */

const DEFAULT_WATCH_DIRS = ['src', 'scripts', 'electron', 'public', 'docs', 'e2e'];
const DEFAULT_WATCH_FILES = ['package.json', 'next.config.ts', 'tsconfig.json', 'drizzle.config.json', 'drizzle.config.ts', 'postcss.config.mjs', 'eslint.config.mjs', '.gitattributes'];
const EXCLUDE_DIR_PATTERNS = [
  /node_modules/, /\.next/, /\.git(\/|\\|$)/, /out(\/|\\|$)/, /dist(\/|\\|$)/, /build(\/|\\|$)/,
  /\.cache/, /\.turbo/, /\.turbopack/, /test-results/, /playwright-report/, /playwright-mcp/,
  /desktop-resources[\\/](node|pg)(\/|\\)/, /desktop-resources[\\/]server(\/|\\)/, /desktop-resources[\\/]db[\\/]backup/, /\.playwright/, /dist-desktop/, /coverage/,
  /\.vercel/, /\.devcontainer/, /\.freebuff/, /\.kilo/,
];
const EXCLUDE_FILE_PATTERNS = [
  /^\.env/, /\.pem$/, /\.key$/, /\.p12$/, /\.crt$/, /\.db$/, /\.sqlite/, /\.sqlite3$/,
  /\.next-.*\.bak$/, /\.tsbuildinfo$/, /\.log$/, /\.map$/,
];
const MAX_WATCH_FILE = 2 * 1024 * 1024;

export function getWatchedRoots(root) {
  const roots = [];
  for (const d of DEFAULT_WATCH_DIRS) {
    const full = join(root, d);
    if (existsSync(full)) roots.push(full);
  }
  for (const f of DEFAULT_WATCH_FILES) {
    const full = join(root, f);
    if (existsSync(full)) roots.push(full);
  }
  return roots;
}

export function shouldSkipDir(relPath) {
  const norm = String(relPath).replaceAll('\\', '/');
  return EXCLUDE_DIR_PATTERNS.some((re) => re.test(norm));
}

export function shouldSkipFile(relPath, bytes) {
  if (bytes > MAX_WATCH_FILE) return true;
  const norm = String(relPath).replaceAll('\\', '/');
  return EXCLUDE_FILE_PATTERNS.some((re) => re.test(norm));
}

export function enumerateProjectFiles(root) {
  const results = [];
  const stack = [...getWatchedRoots(root)];
  const seen = new Set();
  while (stack.length) {
    const current = stack.pop();
    if (seen.has(current)) continue;
    seen.add(current);
    let st;
    try { st = statSync(current); } catch (e) { continue; }
    if (st.isDirectory()) {
      const rel = relative(root, current).replaceAll('\\', '/');
      if (shouldSkipDir(rel)) continue;
      let entries;
      try { entries = readdirSync(current, { withFileTypes: true }); } catch (e) { continue; }
      for (const e of entries) stack.push(join(current, e.name));
      continue;
    }
    if (!st.isFile()) continue;
    const rel = relative(root, current).replaceAll('\\', '/');
    if (shouldSkipDir(rel) || shouldSkipFile(rel, st.size)) continue;
    let sha;
    try { sha = hashFile(current); } catch (e) { continue; }
    results.push({ path: rel, abs: current, bytes: st.size, mtimeMs: st.mtimeMs, sha });
  }
  return results;
}

export function captureFile(root, absPath, meta = {}) {
  const rel = relative(root, absPath).replaceAll('\\', '/');
  const raw = readFileSync(absPath);
  const bytes = raw.length;
  if (bytes > LIMITS.maxBlobUncompressed) {
    appendLog({ op: 'skip', reason: 'too-large', path: rel, bytes, ts: new Date().toISOString() });
    return { sha: null, bytes, skipped: true };
  }
  const sha = hashBytes(raw);
  const before = meta.beforeSha || null;
  const r = putBlob(absPath);
  appendLog({
    v: 1,
    id: meta.id || (Date.now() + '-' + Math.random().toString(36).slice(2, 6)),
    ts: new Date().toISOString(),
    op: meta.op || 'modify',
    path: rel,
    shaBefore: before,
    shaAfter: sha,
    bytesBefore: meta.beforeBytes || null,
    bytesAfter: bytes,
    sizeDelta: before ? bytes - (meta.beforeBytes || 0) : null,
    task: meta.task || null,
    commit: meta.commit || null,
    testStatus: meta.testStatus || 'unverified',
  });
  return { sha, bytes, skipped: false, stored: r.stored };
}

export function captureProjectState(root, meta = {}) {
  const files = enumerateProjectFiles(root);
  for (const f of files) putBlob(f.abs);
  const manifest = writeManifest(files, meta);
  return { files, count: files.length, manifest, stats: getStats() };
}
