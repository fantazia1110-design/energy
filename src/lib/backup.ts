/* ═══ backup المركزي — ملفات مدموجة في backup.ts (بانر باسم كل ملف أصلي). ═══ */

import { createHash } from 'node:crypto';
import { basename, isAbsolute, normalize, resolve, sep } from 'node:path';
import { existsSync, realpathSync } from 'node:fs';

/* ═════════ src/lib/backup-analysis-meta.ts (مدمج) ═════════ */
/**
 * ============================================================================
 * BRAVO Backup — خرائط الترجمة والمناطق (pure, no node imports)
 * ----------------------------------------------------------------------------
 * ترجمة أسماء الوحدات والمكونات إلى مسميات عربية مفهومة «عند توافر ترجمة
 * موثوقة». عند عدم معرفة المسمى تُعرض أسماء الملفات والمسارات كما هي —
 * لا نخترع ترجمة.
 * ============================================================================
 */

/** تسمية منطقة الملف حسب مساره (تصنيف تقني، وليس وصفًا لسبب التعديل). */
export function areaOf(path: string): string {
  const p = String(path || '').replaceAll('\\', '/');
  if (!p) return 'ملفات أخرى';
  if (p.startsWith('src/app/api/backups/')) return 'واجهات API الخاصة بالنسخ الاحتياطية';
  if (p.startsWith('src/app/api/')) return 'واجهات API للتطبيق';
  if (p.startsWith('src/components/settings/')) return 'مكوّنات الإعدادات';
  if (p.startsWith('src/components/')) return 'مكوّنات الواجهة';
  if (p.startsWith('src/lib/')) return 'مكتبات منطق السيرفر والواجهة';
  if (p.startsWith('src/db/')) return 'ملفات قاعدة البيانات (المخطط والهجرات)';
  if (p.startsWith('src/app/')) return 'صفحات الواجهة';
  if (p.startsWith('scripts/')) return 'سكربتات الصيانة والتشغيل';
  if (p.startsWith('docs/')) return 'الوثائق';
  if (p.startsWith('public/icons') || p.startsWith('public/images')) return 'الصور والأيقونات العامة';
  if (p.startsWith('public/')) return 'الملفات العامة';
  if (p.startsWith('electron/')) return 'غلاف سطح المكتب (Electron)';
  if (p.startsWith('e2e/')) return 'اختبارات من الطرف إلى الطرف';
  if (p === 'package.json' || p === 'package-lock.json') return 'إعدادات الاعتمادات والأوامر (package.json)';
  if (/^(next\.config|tsconfig|drizzle\.config|postcss\.config|eslint\.config|\.gitattributes)/.test(p)) return 'ملفات إعداد الجذر';
  return 'ملفات أخرى';
}

/** ترجمة مكوّن/وحدة معروفة — null عند عدم الثقة بالمسمى. */
export function componentLabel(path: string): string | null {
  const p = String(path || '').replaceAll('\\', '/');
  const base = p.split('/').pop() || '';
  const stem = base.replace(/\.(tsx?|mjs|cjs|js|md|json|css|jpg|png|svg|ico|txt|map|d\.ts)$/i, '');
  const KEY: Record<string, string> = {
    'FormulaLabView': 'مختبر التركيبات',
    'SettingsView': 'شاشة الإعدادات',
    'BackupHistoryView': 'سجل التعديلات والنسخ الاحتياطية',
    'CostEntryTables': 'جداول إدخال التكاليف',
    'dev-watch': 'مراقب وضع التطوير (dev-watch)',
    'backup-watch': 'مراقب النسخ الاحتياطية (يدوي)',
    'backup-link-commit': 'ربط الالتزامات بنقاط الاستعادة',
    'backup-core': 'نواة النسخ الاحتياطية',
    'backup-store': 'مخزن النسخ الاحتياطية (قراءة/تحقق)',
    'backup-guard': 'حارس مسارات النسخ الاحتياطية',
    'backup-design': 'وثيقة تصميم النسخ الاحتياطية',
    'backup-restore': 'استرجاع النسخ الاحتياطية',
    'backup-safety': 'لقطة الحماية قبل الاسترجاع',
    'backup-integrity': 'فحص سلامة النسخ الاحتياطية',
    'backup-hub': 'مركز النسخ الاحتياطية',
  };
  if (Object.prototype.hasOwnProperty.call(KEY, stem)) return KEY[stem];
  // ترجمة بعض الوحدات الشائعة داخل مسار المكوّن
  if (p.startsWith('src/components/settings/')) return 'إعدادات النظام — ' + base;
  if (p.startsWith('src/app/api/backups/')) return 'واجهة نسخ احتياطي — ' + p.split('/').slice(4).join('/');
  return null;
}

/* ═════════ src/lib/backup-guard.ts (مدمج) ═════════ */
/**
 * ============================================================================
 * BRAVO Backup Guard — pure path/content validation shared by server + tests.
 * No globals, no env access. Safe to import from Next route handlers.
 * ============================================================================
 */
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
