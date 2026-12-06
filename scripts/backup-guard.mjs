/**
 * ============================================================================
 * BRAVO Backup Guard — حراسة المسارات والـmanifests (بدون تبعيات خارجية)
 * ----------------------------------------------------------------------------
 * كل قراءة/كتابة داخل النسخ الاحتياطي لازم تمر من هنا، حتى لا يتحول أي مسار
 * قادم من ملف أو من الشبكة إلى كتابة خارج الجذر (path traversal / symlink escape).
 *
 * الدوال المصدَّرة (يستخدمها backup-e2e-test · backup-guard-test · backup-symlink-test):
 *   isAbsoluteOrUNC(p)            — مسار مطلق أو مشاركة شبكة؟
 *   resolveContained(root, rel)   — يحوّل مسارًا نسبيًا إلى { abs } داخلي أو null
 *   isValidSha256(v)              — 64 خانة hex فقط (يمنع حقن المسار)
 *   verifyFileSha256(abs, sha)    — هل محتوى الملف يطابق البصمة؟
 *   validateManifest(m, root)     — فحص كامل لـmanifest قبل أي استرجاع
 * ============================================================================
 */
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, join, resolve, sep } from 'node:path';

const SHA256_RE = /^[a-f0-9]{64}$/i;
/* أي محرف تحكّم (تاب/سطر جديد/NUL …) مرفوض في المسارات */
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/;

/** مسار مطلق (POSIX أو Windows) أو مشاركة UNC؟ */
export function isAbsoluteOrUNC(value) {
  if (typeof value !== 'string' || value.length === 0) return false;
  if (/^[\\/]{2}/.test(value)) return true; // \\server\share أو //server/share
  if (/^[A-Za-z]:[\\/]/.test(value)) return true; // C:\ أو D:/
  return isAbsolute(value);
}

/** هل النص بصمة SHA-256 صحيحة؟ */
export function isValidSha256(value) {
  return typeof value === 'string' && SHA256_RE.test(value);
}

/** يوحّد الفواصل ويكثّف الشرطات المتكررة (بدون لمس المسافات الداخلية). */
function normalizeRelative(value) {
  return value.replaceAll('\\', '/').replace(/\/{2,}/g, '/');
}

/**
 * أحدث سلف موجود فعليًا + باقي المسار، لحساب realpath حتى للملفات غير الموجودة.
 * بيمنع هروب الـjunction/symlink من الجذر.
 */
function realPathLenient(abs) {
  let cursor = abs;
  const tail = [];
  for (let guard = 0; guard < 64; guard += 1) {
    try {
      const real = realpathSync(cursor);
      return tail.length ? join(real, ...tail.reverse()) : real;
    } catch {
      const parent = resolve(cursor, '..');
      if (parent === cursor) return abs;
      tail.push(cursor.slice(parent === sep ? cursor.length : parent.length + 1) || '');
      cursor = parent;
    }
  }
  return abs;
}

function insideRoot(rootAbs, candidate) {
  const rootWithSep = rootAbs.endsWith(sep) ? rootAbs : rootAbs + sep;
  return candidate === rootAbs || candidate.startsWith(rootWithSep);
}

/**
 * يحوّل مسارًا نسبيًا إلى مسار مطلق مضمون داخل `root`.
 * @returns {{ abs: string, rel: string } | null} null لو المسار مرفوض
 */
export function resolveContained(root, relativePath) {
  if (typeof root !== 'string' || !root) return null;
  if (typeof relativePath !== 'string') return null;
  const raw = relativePath.trim();
  if (!raw) return null;
  if (CONTROL_CHARS_RE.test(raw)) return null;

  const normalized = normalizeRelative(raw);
  if (!normalized || normalized === '.') return null;
  /* أي مقطع ".." مرفوض نهائيًا — حتى لو رجع داخل الجذر بالحساب (سياسة صارمة عن قصد) */
  if (normalized.split('/').includes('..')) return null;
  if (normalized.split('/').every((part) => part === '' || part === '.')) return null;
  if (isAbsoluteOrUNC(normalized)) return null;

  const rootAbs = realPathLenient(resolve(root));
  const candidate = resolve(rootAbs, normalized);
  if (!insideRoot(rootAbs, candidate)) return null;

  /* هروب عبر symlink/junction: نفحص المسار الفعلي كمان */
  const real = realPathLenient(candidate);
  if (!insideRoot(realPathLenient(rootAbs), real)) return null;

  const rel = candidate.slice(rootAbs.length).replaceAll(sep, '/').replace(/^\/+/, '');
  if (!rel) return null;
  return { abs: candidate, rel };
}

/** هل محتوى الملف يطابق البصمة؟ */
export function verifyFileSha256(absPath, sha256) {
  try {
    if (!statSync(absPath).isFile()) return false;
    const digest = createHash('sha256').update(readFileSync(absPath)).digest('hex');
    return digest === String(sha256).toLowerCase();
  } catch {
    return false;
  }
}

/**
 * فحص manifest قبل الاسترجاع: مسارات داخل الجذر، بصمات صحيحة، لا تكرار، أحجام رقمية.
 * @returns {{ ok: true, files: {path: string, abs: string, sha256: string, bytes: number}[] } | { ok: false, error: string }}
 */
export function validateManifest(manifest, root) {
  if (!manifest || typeof manifest !== 'object') return { ok: false, error: 'manifest غير صالح' };
  const files = Array.isArray(manifest.files) ? manifest.files : null;
  if (!files || files.length === 0) return { ok: false, error: 'manifest بلا ملفات' };

  const seen = new Set();
  const resolved = [];
  for (const [index, file] of files.entries()) {
    if (!file || typeof file !== 'object') return { ok: false, error: `ملف #${index} غير صالح` };
    const located = resolveContained(root, file.path);
    if (!located) return { ok: false, error: `مسار مرفوض: ${String(file.path)}` };
    if (!isValidSha256(file.sha256)) return { ok: false, error: `بصمة غير صالحة: ${String(file.path)}` };
    if (seen.has(located.rel.toLowerCase())) return { ok: false, error: `مسار مكرر: ${String(file.path)}` };
    seen.add(located.rel.toLowerCase());
    if (file.bytes !== undefined && !Number.isFinite(Number(file.bytes))) {
      return { ok: false, error: `حجم غير صالح: ${String(file.path)}` };
    }
    resolved.push({
      path: located.rel,
      abs: located.abs,
      sha256: String(file.sha256).toLowerCase(),
      bytes: Number(file.bytes || 0),
    });
  }
  return { ok: true, files: resolved };
}
