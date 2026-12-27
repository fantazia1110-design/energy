import { NextRequest, NextResponse } from 'next/server';
import { existsSync, readFileSync, mkdirSync, renameSync, rmSync, writeFileSync, openSync, fsyncSync, closeSync, writeSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getSessionFromRequest, checkMutationOriginAndCsrf } from '@/lib/server';
import { makeSafetySnapshot, listSnapshots, readEntry, BACKUP_ROOT__backupstore as BACKUP_ROOT, validateBackupRoot } from '@/lib/server';
import { validateManifest, verifyBufferSha256 } from '@/lib/backup';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const PROJECT_ROOT = process.cwd();

function parseFiles(input: unknown): string[] | null {
  if (input == null) return null;
  if (!Array.isArray(input)) return null;
  return input.map((v) => String(v));
}

export async function POST(req: NextRequest) {
  try {
    const check = validateBackupRoot();
    if (!check.ok) {
      return NextResponse.json({ success: false, error: 'backup root rejected: ' + check.reason }, { status: 503 });
    }

    // ── Server-side auth: real session + CSRF + Origin + admin role ──
    const session = await getSessionFromRequest(req.headers);
    if (!session) {
      return NextResponse.json({ success: false, error: 'غير مصرح — جلسة غير صالحة' }, { status: 401 });
    }
    if (!checkMutationOriginAndCsrf(req.headers, session)) {
      return NextResponse.json({ success: false, error: 'طلب مرفوض — Origin/CSRF غير صالح' }, { status: 403 });
    }
    const [me] = await db.select({ role: users.role }).from(users).where(eq(users.id, session.userId));
    if (!me || me.role !== 'admin') {
      return NextResponse.json({ success: false, error: 'غير مصرح — الاسترجاع يتطلب دور admin' }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const snapshotId = String(body?.snapshotId || '').trim();
    const files = parseFiles(body?.files);
    const tag = String(body?.tag || ('restore-' + Date.now().toString(36)))
      .replaceAll(/[^A-Za-z0-9._-]/g, '_')
      .slice(0, 80);

    if (!snapshotId) return NextResponse.json({ success: false, error: 'snapshotId required' }, { status: 400 });

    const snap = listSnapshots(5000).find((s: any) => s.id === snapshotId || String(s.id).endsWith(snapshotId));
    if (!snap) return NextResponse.json({ success: false, error: 'snapshot not found' }, { status: 404 });

    const manifestPath = join(snap.dir, 'manifest.json');
    if (!existsSync(manifestPath)) {
      return NextResponse.json({ success: false, error: 'manifest missing' }, { status: 500 });
    }
    let manifest: any;
    try { manifest = JSON.parse(readFileSync(manifestPath, 'utf8')); } catch (e) {
      return NextResponse.json({ success: false, error: 'manifest is not valid JSON' }, { status: 422 });
    }

    // ── Validate manifest structure, paths & hashes ──
    const validated = validateManifest(manifest, PROJECT_ROOT);
    if (!validated.ok) {
      return NextResponse.json({ success: false, error: 'manifest rejected: ' + validated.error }, { status: 422 });
    }
    const allFiles: Array<{ path: string; abs: string; sha256: string; bytes: number }> = validated.files;
    const wanted = files && files.length > 0 ? allFiles.filter((f) => files.includes(f.path)) : allFiles;
    if (files && files.length > 0 && wanted.length !== files.length) {
      return NextResponse.json({ success: false, error: 'requested files do not exist in manifest' }, { status: 422 });
    }

    // ── Safety snapshot (bytes of files we will overwrite, verified) ──
    const affected = wanted.map((f) => ({ rel: f.path, abs: f.abs }));
    const safetyDir = makeSafetySnapshot(tag, affected);
    if (!safetyDir) {
      return NextResponse.json({ success: false, error: 'safety snapshot failed (will not write)' }, { status: 500 });
    }

    // ── Restore every file (alias-checked + hash-verified + atomic) ──
    const written: string[] = [];
    const failed: { path: string; error: string }[] = [];
    const pid = process.pid;
    let counter = 0;
    for (const f of wanted) {
      let tmpPath: string | null = null;
      try {
        const raw = readEntry(f.sha256);
        if (!raw) throw new Error('blob missing for sha ' + f.sha256);
        if (!verifyBufferSha256(raw, f.sha256)) throw new Error('blob hash mismatch for ' + f.path);
        const dir = dirname(f.abs);
        try { mkdirSync(dir, { recursive: true }); } catch (e) { throw new Error('mkdir failed for ' + dir + ': ' + String(e)); }
        const tmpName = `.backup_restore_pid${pid}_t${Date.now()}_c${counter++}.tmp`;
        tmpPath = join(dir, tmpName);
        const tmpFd = openSync(tmpPath, 'wx');
        try {
          writeSync(tmpFd, raw);
          fsyncSync(tmpFd);
        } finally {
          closeSync(tmpFd);
        }
        try {
          renameSync(tmpPath, f.abs);
        } catch (e: any) {
          throw new Error('rename over destination failed for ' + f.path + ' (original left untouched): ' + String(e?.message || e));
        }
        written.push(f.path);
      } catch (e) {
        if (tmpPath) {
          try {
            rmSync(tmpPath, { force: true });
          } catch (cleanupError) {
            console.warn('restore: failed to remove temp file ' + tmpPath, cleanupError);
          }
        }
        failed.push({ path: f.path, error: String(e instanceof Error ? e.message : e) });
      }
    }

    return NextResponse.json({
      success: failed.length === 0,
      safety: safetyDir,
      written,
      failed,
      linkedSnapshot: snap.id,
    });
  } catch (e) {
    return NextResponse.json({ success: false, error: String(e instanceof Error ? e.message : e) }, { status: 500 });
  }
}
