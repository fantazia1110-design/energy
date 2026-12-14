import { NextRequest, NextResponse } from 'next/server';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getSessionFromRequest, checkMutationOriginAndCsrf } from '@/lib/auth';
import { listSnapshots, readEntry, validateBackupRoot } from '@/lib/backup-store';
import { validateManifest, verifyBufferSha256 } from '@/lib/backup-guard';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * POST /api/backups/verify — تحقق سلامة لقطة بلا أي كتابة.
 *
 * المواصفة (التحكم المركزي → النسخ الاحتياطي المشفّر) تطلب إجراء `verify`
 * مستقل عن `restore`: نقرأ الـ manifest، نتحقق من بنيته ومساراته، ثم نقرأ كل
 * blob من المخزن ونقارن SHA-256 بالمسجّل. قراءة فقط — لا كتابة على القرص.
 *
 * الجسم: { snapshotId }
 */
export async function POST(req: NextRequest) {
  const rootCheck = validateBackupRoot();
  if (!rootCheck.ok) {
    return NextResponse.json({ success: false, error: 'backup root rejected: ' + rootCheck.reason }, { status: 503 });
  }

  const session = await getSessionFromRequest(req.headers);
  if (!session) {
    return NextResponse.json({ success: false, error: 'غير مصرح — جلسة غير صالحة' }, { status: 401 });
  }
  if (!checkMutationOriginAndCsrf(req.headers, session)) {
    return NextResponse.json({ success: false, error: 'طلب مرفوض — Origin/CSRF غير صالح' }, { status: 403 });
  }
  const [me] = await db.select({ role: users.role }).from(users).where(eq(users.id, session.userId));
  if (!me || me.role !== 'admin') {
    return NextResponse.json({ success: false, error: 'غير مصرح — التحقق يتطلب دور admin' }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as { snapshotId?: unknown } | null;
  const snapshotId = String(body?.snapshotId ?? '').trim();
  if (!snapshotId) {
    return NextResponse.json({ success: false, error: 'snapshotId required' }, { status: 400 });
  }

  try {
    const snap = listSnapshots(5000).find((s) => s.id === snapshotId || String(s.id).endsWith(snapshotId));
    if (!snap) {
      return NextResponse.json({ success: false, error: 'snapshot not found' }, { status: 404 });
    }

    const manifestPath = join(snap.dir, 'manifest.json');
    if (!existsSync(manifestPath)) {
      return NextResponse.json({ success: false, error: 'manifest missing' }, { status: 500 });
    }

    let manifest: unknown;
    try {
      manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    } catch {
      return NextResponse.json({ success: false, error: 'manifest is not valid JSON' }, { status: 422 });
    }

    const validated = validateManifest(manifest, process.cwd());
    if (!validated.ok) {
      return NextResponse.json({ success: false, error: 'manifest rejected: ' + validated.error }, { status: 422 });
    }

    const missing: string[] = [];
    const mismatched: string[] = [];
    let verified = 0;
    let totalBytes = 0;

    for (const file of validated.files) {
      const raw = readEntry(file.sha256);
      if (!raw) {
        missing.push(file.path);
        continue;
      }
      if (raw.length !== file.bytes) {
        mismatched.push(file.path);
        continue;
      }
      if (!verifyBufferSha256(raw, file.sha256)) {
        mismatched.push(file.path);
        continue;
      }
      verified += 1;
      totalBytes += raw.length;
    }

    const ok = missing.length === 0 && mismatched.length === 0;
    return NextResponse.json({
      success: true,
      ok,
      snapshotId: snap.id,
      createdAt: snap.createdAt ?? null,
      files: validated.files.length,
      verified,
      missing,
      mismatched,
      totalBytes,
    });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: String(e instanceof Error ? e.message : e) },
      { status: 500 },
    );
  }
}
