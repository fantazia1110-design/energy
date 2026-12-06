/**
 * ============================================================================
 * BRAVO Backup — تحليل اللقطات (خادم فقط، قراءة فقط)
 * ----------------------------------------------------------------------------
 * يقارن محتويات لقطة بسابقتها عبر الـ manifests/hashes (إضافة/تعديل/حذف/إعادة
 * تسمية)، ويقارن بشجرة Git عند توافره، ويستخرج «آخر تعديل معروف» من أوقات
 * تعديل الملفات (mtime) — وليس من تاريخ حفظ النسخة أبدًا.
 *
 * لا يكتب أي شيء في مخزن النسخ. لا يعدّل اللقطات القديمة.
 * ============================================================================
 */
import 'server-only';
import { execFile, spawn } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { isValidSha256 } from './backup-guard';
import { areaOf, componentLabel } from './backup-analysis-meta';
import { readEntry } from './backup-store';

const execFileP = promisify(execFile);
const PROJECT_ROOT = process.cwd();
export const BACKUP_ROOT = String(process.env.BRAVO_BACKUP_ROOT || 'D:\\البرنامج\\نسخ احتياطية كوميت');

const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/;
const GIT_TIMEOUT_MS = 20000;
const MAX_LIST = 200;
const BINARY_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'ico', 'pdf', 'zip', '7z', 'exe', 'dll', 'node', 'wasm', 'woff', 'woff2', 'ttf', 'eot']);

function isBinaryByExt(path: string): boolean {
  const m = /\.([A-Za-z0-9]+)$/.exec(String(path || ''));
  return m ? BINARY_EXTS.has(m[1].toLowerCase()) : false;
}

/**
 * هاش نسخة الملف المحفوظة في الـ manifest بعد تطبيع نهايات الأسطر CRLF→LF
 * (نفس ما يفعله git عند الالتزام مع `eol=lf`). يُستخدم فقط للملفات النصية
 * (لا بايت NUL في أول 8KB وغير ثنائية الامتداد). يعيد null عند الفشل.
 */
function lfNormalizedSha256(sha256: string): string | null {
  try {
    const raw = readEntry(sha256);
    if (!raw) return null;
    // تحويل بايتي: كل 0D 0A → 0A، مع ترك \n المفرد كما هو
    const out = Buffer.allocUnsafe(raw.length);
    let oi = 0;
    for (let i = 0; i < raw.length; i++) {
      if (raw[i] === 0x0d && raw[i + 1] === 0x0a) continue; // احذف CR
      out[oi++] = raw[i];
    }
    return createHash('sha256').update(out.subarray(0, oi)).digest('hex');
  } catch {
    return null;
  }
}

function safeId(id: unknown): string | null {
  const s = String(id || '').trim();
  if (!ID_RE.test(s) || s.includes('..')) return null;
  return s;
}

type ManifestFile = { path: string; sha256: string; bytes: number };
type Manifest = {
  id: string;
  createdAt: string | null;
  commit: string | null;
  branch: string | null;
  task: string | null;
  files: ManifestFile[];
};

function readManifest(id: string): Manifest | null {
  const p = join(BACKUP_ROOT, 'snapshots', id, 'manifest.json');
  if (!existsSync(p)) return null;
  try {
    const j = JSON.parse(readFileSync(p, 'utf8'));
    const files: ManifestFile[] = [];
    for (const f of Array.isArray(j.files) ? j.files : []) {
      if (!f || typeof f.path !== 'string' || !isValidSha256(f.sha256)) continue;
      const bytes = Number(f.bytes);
      files.push({ path: f.path, sha256: f.sha256, bytes: Number.isFinite(bytes) && bytes >= 0 ? bytes : 0 });
    }
    return {
      id: String(j.id || id),
      createdAt: typeof j.createdAt === 'string' ? j.createdAt : null,
      commit: typeof j.commit === 'string' && j.commit ? j.commit : null,
      branch: typeof j.branch === 'string' && j.branch ? j.branch : null,
      task: typeof j.task === 'string' ? j.task : null,
      files,
    };
  } catch {
    return null;
  }
}

/** كل اللقطات مرتبة من الأقدم إلى الأحدث. */
function listManifestsAsc(): Manifest[] {
  const dir = join(BACKUP_ROOT, 'snapshots');
  if (!existsSync(dir)) return [];
  const rows: Array<{ id: string; createdAt: string }> = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (!e.isDirectory() || !ID_RE.test(e.name)) continue;
    const p = join(dir, e.name, 'manifest.json');
    if (!existsSync(p)) continue;
    try {
      const j = JSON.parse(readFileSync(p, 'utf8'));
      rows.push({ id: e.name, createdAt: String(j.createdAt || '') });
    } catch { /* skip */ }
  }
  rows.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return rows.map((r) => readManifest(r.id)).filter((m): m is Manifest => !!m);
}

export type FileDelta = {
  path: string;
  label: string | null;   // تسمية عربية للمكوّن عند توافرها
  area: string;           // منطقة الملف (تصنيف تقني)
  bytes: number;
  bytesBefore: number | null;
  mtime: string | null;   // آخر تعديل للملف (ISO) — فقط إذا كان القرص يطابق محتوى اللقطة
  mtimeNote?: 'changed-after-snapshot' | 'missing' | null;
  gitStatus: 'matches' | 'differs' | 'untracked' | 'in-tree-deleted' | 'unknown';
  otherPath?: string;     // لإعادة التسمية: المسار السابق
};

export type SnapshotDelta = {
  added: FileDelta[];
  modified: FileDelta[];
  deleted: FileDelta[];
  renamed: FileDelta[];
  counts: { added: number; modified: number; deleted: number; renamed: number; changed: number };
  bytesAdded: number;
  bytesRemoved: number;
  lastKnownModified: string | null;
};

/**
 * وقت تعديل الملف على القرص — لكنه يُعتبر «معروفًا» فقط إذا كان محتوى القرص
 * الحالي يطابق الـ sha256 المخزّن في الـ manifest (أي أن اللقطة تحوي هذه
 * النسخة بالفعل). إن تغيّر الملف بعد الحفظ فلا ننسب وقته إلى النسخة —
 * نعيد null ونعلّم mtimeNote بدل عرض وقت مضلل.
 */
function mtimeIfContentMatches(relPath: string, expectedSha: string): { mtime: string | null; note: 'changed-after-snapshot' | 'missing' | null } {
  try {
    const abs = join(PROJECT_ROOT, ...String(relPath).split('/'));
    if (!existsSync(abs)) return { mtime: null, note: 'missing' };
    const buf = readFileSync(abs);
    if (createHash('sha256').update(buf).digest('hex') !== expectedSha) {
      return { mtime: null, note: 'changed-after-snapshot' };
    }
    return { mtime: statSync(abs).mtime.toISOString(), note: null };
  } catch {
    return { mtime: null, note: 'missing' };
  }
}

/** مقارنة بين لقطتين متتاليتين. prev=null تعني أن اللقطة هي الأولى. */
function buildDelta(prev: Manifest | null, cur: Manifest): SnapshotDelta | null {
  if (!prev) return null;
  const prevMap = new Map(prev.files.map((f) => [f.path, f] as const));
  const curMap = new Map(cur.files.map((f) => [f.path, f] as const));

  const added: FileDelta[] = [];
  const modified: FileDelta[] = [];
  const deleted: FileDelta[] = [];

  for (const [path, f] of curMap) {
    const old = prevMap.get(path);
    const base = { path, label: componentLabel(path), area: areaOf(path), bytes: f.bytes, gitStatus: 'unknown' as const };
    if (!old) {
      const { mtime, note } = mtimeIfContentMatches(path, f.sha256);
      added.push({ ...base, bytesBefore: null, mtime, mtimeNote: note });
    } else if (old.sha256 !== f.sha256) {
      const { mtime, note } = mtimeIfContentMatches(path, f.sha256);
      modified.push({ ...base, bytesBefore: old.bytes, mtime, mtimeNote: note });
    }
  }
  for (const [path, f] of prevMap) {
    if (!curMap.has(path)) {
      deleted.push({ path, label: componentLabel(path), area: areaOf(path), bytes: f.bytes, bytesBefore: f.bytes, mtime: null, gitStatus: 'unknown' });
    }
  }

  // كشف إعادة التسمية: نفس الـ sha256 بين مسار محذوف ومسار مضاف
  const addedBySha = new Map<string, FileDelta[]>();
  for (const a of added) {
    const sha = curMap.get(a.path)!.sha256;
    const arr = addedBySha.get(sha) || [];
    arr.push(a);
    addedBySha.set(sha, arr);
  }
  const renamed: FileDelta[] = [];
  const consumedAdds = new Set<string>();
  const remainingDeleted: FileDelta[] = [];
  for (const d of deleted) {
    const sha = prevMap.get(d.path)!.sha256;
    const candidates = (addedBySha.get(sha) || []).filter((a) => !consumedAdds.has(a.path));
    if (candidates.length === 1) {
      const target = candidates[0];
      consumedAdds.add(target.path);
      renamed.push({ ...target, otherPath: d.path, gitStatus: 'unknown' });
    } else {
      remainingDeleted.push(d);
    }
  }
  const finalAdded = added.filter((a) => !consumedAdds.has(a.path));

  const allChanged = [...finalAdded, ...modified];
  let lastKnownModified: string | null = null;
  for (const f of allChanged) {
    if (f.mtime && (!lastKnownModified || f.mtime > lastKnownModified)) lastKnownModified = f.mtime;
  }

  const bytesAdded = finalAdded.reduce((s, f) => s + f.bytes, 0);
  const bytesRemoved = remainingDeleted.reduce((s, f) => s + f.bytes, 0);

  return {
    added: finalAdded,
    modified,
    deleted: remainingDeleted,
    renamed,
    counts: {
      added: finalAdded.length,
      modified: modified.length,
      deleted: remainingDeleted.length,
      renamed: renamed.length,
      changed: finalAdded.length + modified.length + remainingDeleted.length + renamed.length,
    },
    bytesAdded,
    bytesRemoved,
    lastKnownModified,
  };
}

/* ── Git: شجرة الالتزام ومقارنتها ─────────────────────────────── */

async function gitShowCommit(commit: string): Promise<{ sha: string; short: string; subject: string; author: string; date: string } | null> {
  try {
    const { stdout } = await execFileP('git', ['show', '-s', '--format=%H%n%an%n%aI%n%s', commit], { cwd: PROJECT_ROOT, timeout: GIT_TIMEOUT_MS, maxBuffer: 4 * 1024 * 1024 });
    const lines = String(stdout).split('\n');
    if (lines.length < 4 || !/^[0-9a-f]{40}$/.test(lines[0].trim())) return null;
    const sha = lines[0].trim();
    return { sha, short: sha.slice(0, 8), author: lines[1].trim(), date: lines[2].trim(), subject: lines.slice(3).join('\n').trim() };
  } catch {
    return null;
  }
}

/** خريطة path → git blob sha1 لشجرة الالتزام. null عند تعذر Git. */
async function gitTreeMap(commit: string): Promise<Map<string, string> | null> {
  try {
    const { stdout } = await execFileP('git', ['ls-tree', '-rz', commit], { cwd: PROJECT_ROOT, timeout: GIT_TIMEOUT_MS, maxBuffer: 128 * 1024 * 1024 });
    const map = new Map<string, string>();
    for (const entry of String(stdout).split('\0')) {
      if (!entry) continue;
      const tab = entry.indexOf('\t');
      if (tab < 0) continue;
      const m = entry.slice(0, tab).match(/^(\d+) (blob|tree) ([0-9a-f]{40})$/);
      if (!m || m[2] !== 'blob') continue;
      map.set(entry.slice(tab + 1), m[3]);
    }
    return map;
  } catch {
    return null;
  }
}

/**
 * هاشات git blobs: النسخة الخام + كشف وجود NUL (0x00) في أول 8KB — نفس قاعدة
 * git لاعتبار الملف نصيًا. لا نطبع تحويلًا عكسيًا على الـ blob (LF→CRLF) لأنه
 * يفسد الملفات مختلطة الأسطر؛ المقارنة الصحيحة تُطبَّق على نسخة الـ manifest
 * نفسها (CRLF→LF) أدناه.
 */
async function sha256OfManifestBlobs(tree: Map<string, string>, manifest: Manifest): Promise<Map<string, { rawSha: string; hasNul: boolean }> | null> {
  const targets: Array<{ path: string; sha1: string }> = [];
  for (const f of manifest.files) {
    const sha1 = tree.get(f.path);
    if (sha1) targets.push({ path: f.path, sha1 });
  }
  if (targets.length === 0) return new Map();
  return new Promise((resolvePromise) => {
    let child: ReturnType<typeof spawn>;
    try {
      child = spawn('git', ['cat-file', '--batch'], { cwd: PROJECT_ROOT, stdio: ['pipe', 'pipe', 'ignore'] });
    } catch {
      resolvePromise(null);
      return;
    }
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;
    const done = (v: Map<string, { rawSha: string; hasNul: boolean }> | null) => { if (!settled) { settled = true; resolvePromise(v); } };
    const timer = setTimeout(() => { try { child.kill(); } catch {} done(null); }, GIT_TIMEOUT_MS);
    child.stdout!.on('data', (c: Buffer) => {
      chunks.push(c);
      total += c.length;
      if (total > 512 * 1024 * 1024) { try { child.kill(); } catch {} done(null); }
    });
    child.on('error', () => { clearTimeout(timer); done(null); });
    child.on('close', () => {
      clearTimeout(timer);
      try {
        const buf = Buffer.concat(chunks);
        const out = new Map<string, { rawSha: string; hasNul: boolean }>();
        let offset = 0;
        for (const t of targets) {
          // الترويسة: "<sha1> blob <size>\n"
          const headerEnd = buf.indexOf(0x0a, offset);
          if (headerEnd === -1) return done(null);
          const header = buf.toString('latin1', offset, headerEnd);
          const m = header.match(/^[0-9a-f]{40} blob (\d+)$/);
          if (!m) return done(null);
          const size = Number(m[1]);
          const start = headerEnd + 1;
          const end = start + size;
          if (buf.length < end + 1) return done(null); // محتوى + newline
          const content = buf.subarray(start, end);
          const rawSha = createHash('sha256').update(content).digest('hex');
          const hasNul = content.subarray(0, Math.min(content.length, 8000)).includes(0);
          out.set(t.path, { rawSha, hasNul });
          offset = end + 1; // تخطي الـ newline الفاصلة
        }
        done(out);
      } catch {
        done(null);
      }
    });
    try {
      child.stdin!.write(targets.map((t) => t.sha1).join('\n') + '\n', 'utf8');
      child.stdin!.end();
    } catch {
      clearTimeout(timer);
      done(null);
    }
  });
}

/* ── حالة الاختبار من السجل ───────────────────────────────────── */

function scanTestStatus(snap: Manifest): { status: 'passed' | 'failed' | 'unknown'; detail: string } {
  const logFile = join(BACKUP_ROOT, 'logs', 'log.jsonl');
  if (!existsSync(logFile)) return { status: 'unknown', detail: 'لا توجد نتائج اختبار مسجلة لهذه النسخة' };
  try {
    const lines = readFileSync(logFile, 'utf8').split('\n').filter((l) => l.trim());
    let best: { ts: string; testStatus?: string } | null = null;
    for (const line of lines) {
      let r: any;
      try { r = JSON.parse(line); } catch { continue; }
      if (!r || String(r.op || '').toLowerCase() !== 'test') continue;
      const linked = (snap.commit && String(r.commit || '') === snap.commit) || (r.id && String(r.id) === snap.id) || (r.note && String(r.note).includes(snap.id));
      if (!linked) continue;
      const ts = String(r.ts || '');
      if (!best || ts > best.ts) best = { ts, testStatus: r.testStatus };
    }
    if (!best) return { status: 'unknown', detail: 'لا توجد نتائج اختبار مسجلة لهذه النسخة' };
    const s = String(best.testStatus || '').toLowerCase();
    if (s === 'passed' || s === 'success' || s === 'ok') return { status: 'passed', detail: 'ناجح — اختبار مسجل مرتبط بهذه النسخة' };
    if (s === 'failed' || s === 'fail') return { status: 'failed', detail: 'فشل — اختبار مسجل مرتبط بهذه النسخة' };
    return { status: 'unknown', detail: 'اختبار مسجل بدون حالة نجاح/فشل واضحة' };
  } catch {
    return { status: 'unknown', detail: 'تعذر قراءة السجل' };
  }
}

/* ── الملخص العربي ─────────────────────────────────────────────── */

function buildSummary(d: SnapshotDelta | null, commitInfo: { short: string; subject: string } | null): string[] {
  const out: string[] = [];
  if (!d) {
    out.push('هذه أول نقطة استعادة مسجلة — لا توجد مقارنة سابقة.');
  } else if (d.counts.changed === 0) {
    out.push('لا توجد ملفات متغيرة مقارنة بالنسخة السابقة.');
  } else {
    const areaStats = new Map<string, { added: number; modified: number; deleted: number; renamed: number; bytes: number }>();
    const bump = (area: string, kind: 'added' | 'modified' | 'deleted' | 'renamed', bytes = 0) => {
      const e = areaStats.get(area) || { added: 0, modified: 0, deleted: 0, renamed: 0, bytes: 0 };
      e[kind] += 1;
      if (bytes) e.bytes += bytes;
      areaStats.set(area, e);
    };
    for (const f of d.added) bump(f.area, 'added', f.bytes);
    for (const f of d.modified) bump(f.area, 'modified', Math.abs((f.bytes || 0) - (f.bytesBefore || 0)));
    for (const f of d.deleted) bump(f.area, 'deleted', f.bytes);
    for (const f of d.renamed) bump(f.area, 'renamed');
    const parts: string[] = [];
    for (const [area, s] of areaStats) {
      const seg: string[] = [];
      if (s.added) seg.push(`${s.added} أُضيفت`);
      if (s.modified) seg.push(`${s.modified} عُدّلت`);
      if (s.deleted) seg.push(`${s.deleted} حُذفت`);
      if (s.renamed) seg.push(`${s.renamed} أُعيدت تسميتها`);
      parts.push(`${area}: ${seg.join('، ')}`);
    }
    out.push(`إجمالًا: ${d.counts.added} أُضيفت، ${d.counts.modified} عُدّلت، ${d.counts.deleted} حُذفت، ${d.counts.renamed} أُعيدت تسميتها.`);
    out.push(...parts);
  }
  if (commitInfo) {
    out.push(`مرتبطة بالالتزام ${commitInfo.short}: ${commitInfo.subject}`);
  } else {
    out.push('تعديل غير موصوف — لا توجد رسالة التزام أو سجل يربط هذه اللقطة بتعديل بعينه.');
  }
  return out;
}

/* ── التحليل الكامل (مع كاش — اللقطة محتوى غير متغير) ─────────── */

const analysisCache = new Map<string, any>();

export async function analyzeSnapshot(rawId: unknown, opts: { deep?: boolean } = {}) {
  const id = safeId(rawId);
  if (!id) return { ok: false as const, error: 'معرف نسخة غير صالح' };
  const deep = !!opts.deep;
  const cacheKey = id + (deep ? ':deep' : ':shallow');
  const cached = analysisCache.get(cacheKey);
  if (cached) return cached;

  const all = listManifestsAsc();
  const idx = all.findIndex((m) => m.id === id);
  if (idx === -1) return { ok: false as const, error: 'النسخة غير موجودة' };
  const cur = all[idx];
  const prev = idx > 0 ? all[idx - 1] : null;

  const delta = buildDelta(prev, cur);

  // Git: قراءة بيانات الالتزام المرتبط دائمًا (رخيصة)، والمقارنة العميقة
  // مع الشجرة فقط عند طلب deep=1 — تفكيك ضغط كل الـ blobs والمقارنة
  // بـ SHA-256 مكلفة وتُحسب مرة واحدة وتُبنى عليها النتائج في الكاش.
  const commit = cur.commit;
  const commitInfo = commit ? await gitShowCommit(commit) : null;
  const tree = deep && commit ? await gitTreeMap(commit) : null;
  let matches = 0, differsPaths: string[] = [], untrackedPaths: string[] = [];
  let gitComparable = false;
  if (tree) {
    gitComparable = true;
    const shaMap = await sha256OfManifestBlobs(tree, cur);
    if (shaMap) {
      for (const f of cur.files) {
        if (!tree.has(f.path)) { untrackedPaths.push(f.path); continue; }
        const g = shaMap.get(f.path);
        if (!g) { differsPaths.push(f.path); continue; }
        if (g.rawSha === f.sha256) { matches += 1; continue; }                      // تطابق خام
        if (!isBinaryByExt(f.path) && !g.hasNul && lfNormalizedSha256(f.sha256) === g.rawSha) { matches += 1; continue; }  // تطابق بعد تطبيع نهايات الأسطر فقط
        differsPaths.push(f.path);
      }
    } else {
      gitComparable = false;
    }
  }
  const differsSet = new Set(differsPaths);
  const untrackedSet = new Set(untrackedPaths);
  const markGit = (f: FileDelta, inTree: boolean): FileDelta => ({
    ...f,
    gitStatus: !tree ? 'unknown' : untrackedSet.has(f.path) ? 'untracked' : differsSet.has(f.path) ? 'differs' : inTree || tree.has(f.path) ? 'matches' : 'untracked',
  });
  if (delta && tree) {
    delta.added = delta.added.map((f) => markGit(f, true));
    delta.modified = delta.modified.map((f) => markGit(f, true));
    delta.renamed = delta.renamed.map((f) => markGit(f, true));
    delta.deleted = delta.deleted.map((f) => ({ ...f, gitStatus: tree.has(f.path) ? 'in-tree-deleted' : 'untracked' }));
  }

  const test = scanTestStatus(cur);
  const totalBytes = cur.files.reduce((s, f) => s + f.bytes, 0);
  const reason = commitInfo ? commitInfo.subject : 'تعديل غير موصوف';
  const treeSummary = deep && gitComparable
    ? `مقارنة شجرة الالتزام: تطابق ${matches} ملفًا، يختلف ${differsPaths.length}، غير متعقب ${untrackedPaths.length}.`
    : null;
  const summary = buildSummary(delta, commitInfo ? { short: commitInfo.short, subject: commitInfo.subject } : null);
  if (treeSummary) summary.push(treeSummary);

  const result = {
    ok: true as const,
    id: cur.id,
    createdAt: cur.createdAt,
    branch: cur.branch,
    commit: cur.commit,
    task: cur.task,
    filesCount: cur.files.length,
    totalBytes,
    previous: prev ? { id: prev.id, createdAt: prev.createdAt, files: prev.files.length } : null,
    isFirst: !prev,
    delta,
    lastKnownModified: delta ? delta.lastKnownModified : null,
    git: deep
      ? {
          commit: cur.commit,
          commitInfo,
          shallow: false as const,
          comparable: gitComparable,
          matches,
          differs: differsPaths.slice(0, MAX_LIST),
          differsTotal: differsPaths.length,
          untracked: untrackedPaths.slice(0, MAX_LIST),
          untrackedTotal: untrackedPaths.length,
        }
      : {
          commit: cur.commit,
          commitInfo,
          shallow: true as const,
          comparable: false,
          matches: null as number | null,
          differs: [] as string[],
          differsTotal: null as number | null,
          untracked: [] as string[],
          untrackedTotal: null as number | null,
        },
    test,
    summary,
    reason,
  };
  analysisCache.set(cacheKey, result);
  return result;
}
