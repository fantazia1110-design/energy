/**
 * ============================================================================
 * BRAVO Backup Guard — pure path/content validation shared by server + tests.
 * No globals, no env access. Safe to import from Next route handlers.
 * ============================================================================
 */
import { realpathSync, existsSync } from 'node:fs';
import { resolve, sep, isAbsolute, normalize, basename } from 'node:path';
import { createHash } from 'node:crypto';

const FORBIDDEN_CHARS = /[\0-\x1f]/;

export function isAbsoluteOrUNC(p: unknown): boolean {
  if (!p) return true;
  if (isAbsolute(String(p))) return true;
  if (String(p).startsWith('\\\\')) return true;             // UNC: \\server\share
  if (String(p).startsWith('//')) return true;                // POSIX-UNC equivalent
  if (/^[a-zA-Z]:([\\/]|$)/.test(String(p))) return true;    // drive letter
  return false;
}

export interface ResolvedContained {
  abs: string;
  rel: string;
}

/**
 * Resolve `relInput` inside `rootDir`, or return null if anything is off:
 * absolute/UNC/drive letter, NUL/control chars, `..`, mixed separators escaping,
 * or NTFS symlink/reparse following that escapes rootDir.
 */
export function resolveContained(rootDir: string, relInput: unknown): ResolvedContained | null {
  if (relInput == null) return null;
  const raw = String(relInput);
  if (raw === '') return null;
  if (FORBIDDEN_CHARS.test(raw)) return null;
  if (isAbsoluteOrUNC(raw)) return null;
  const norm = raw.replaceAll('\\', '/');
  if (norm.includes('\0')) return null;
  const parts = norm.split('/').filter((p: string) => p !== '' && p !== '.');
  if (parts.some((p: string) => p === '..')) return null;
  if (parts.length === 0) return null;
  const cleaned = parts.join('/');
  const rootAbs = normalize(resolve(rootDir));
  const rootTextForm = rootAbs.replaceAll(sep, '/').replace(/\/+$/, '');
  const abs = normalize(resolve(rootAbs, cleaned));
  const absText = abs.replaceAll(sep, '/');
  if (!absText.startsWith(rootTextForm + '/') && absText !== rootTextForm) return null;
  let realRoot: string;
  try { realRoot = normalize(realpathSync.native(rootAbs)); } catch { return null; }
  const realRootText = realRoot.replaceAll(sep, '/').replace(/\/+$/, '');
  const absParent = normalize(resolve(abs, '..'));
  if (existsSync(absParent)) {
    let realParent: string;
    try { realParent = normalize(realpathSync.native(absParent)); } catch { return null; }
    const rpText = realParent.replaceAll(sep, '/');
    if (!rpText.startsWith(realRootText + '/') && rpText !== realRootText) return null;
  }
  if (existsSync(abs)) {
    let realFile: string;
    try { realFile = normalize(realpathSync.native(abs)); } catch { return null; }
    const rfText = realFile.replaceAll(sep, '/');
    if (!rfText.startsWith(realRootText + '/') && rfText !== realRootText) return null;
  }
  return { abs, rel: cleaned };
}

export function isValidSha256(v: unknown): boolean {
  return typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
}

export interface ManifestOk {
  ok: true;
  files: Array<{ path: string; abs: string; sha256: string; bytes: number }>;
  id: string;
}
export interface ManifestErr {
  ok: false;
  error: string;
}
export type ManifestResult = ManifestOk | ManifestErr;

export function validateManifest(raw: unknown, rootDir: string): ManifestResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'manifest is not an object' };
  }
  const obj = raw as { files?: unknown; id?: unknown };
  if (!Array.isArray(obj.files)) return { ok: false, error: 'manifest.files is not an array' };
  if (typeof obj.id !== 'string' || obj.id.length === 0 || obj.id.length > 120) {
    return { ok: false, error: 'manifest.id missing or too long' };
  }
  const seen = new Set<string>();
  const files: ManifestOk['files'] = [];
  for (const f of obj.files) {
    if (!f || typeof f !== 'object' || Array.isArray(f)) return { ok: false, error: 'file entry is not an object' };
    const entry = f as { path?: unknown; sha256?: unknown; bytes?: unknown };
    if (!isValidSha256(entry.sha256)) return { ok: false, error: 'invalid sha256 for ' + JSON.stringify(entry.path) };
    const r = resolveContained(rootDir, entry.path);
    if (!r) return { ok: false, error: 'path traversal/illegal path: ' + JSON.stringify(entry.path) };
    const bytes = Number(entry.bytes);
    if (!Number.isFinite(bytes) || bytes < 0 || bytes > 256 * 1024 * 1024) {
      return { ok: false, error: 'invalid bytes for ' + r.rel };
    }
    if (seen.has(r.rel)) return { ok: false, error: 'duplicate path: ' + r.rel };
    seen.add(r.rel);
    files.push({ path: r.rel, abs: r.abs, sha256: String(entry.sha256), bytes });
  }
  return { ok: true, files, id: String(obj.id) };
}

export function verifyBufferSha256(buf: Buffer, expectedSha: string): boolean {
  if (!isValidSha256(expectedSha)) return false;
  return createHash('sha256').update(buf).digest('hex') === expectedSha;
}
