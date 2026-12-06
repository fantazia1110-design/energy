import { NextRequest, NextResponse } from 'next/server';
import { listSnapshots, listCommitBackups, validateBackupRoot } from '@/lib/backup-store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const check = validateBackupRoot();
  if (!check.ok) {
    return NextResponse.json({ success: false, error: 'backup root rejected: ' + check.reason }, { status: 503 });
  }
  try {
    const url = new URL(req.url);
    const kind = url.searchParams.get('kind') || 'snapshots';
    const limit = Math.max(1, Math.min(500, Number(url.searchParams.get('limit')) || 100));
    const data = kind === 'commits' ? listCommitBackups(limit) : listSnapshots(limit);
    return NextResponse.json({ success: true, count: data.length, entries: data });
  } catch (e) {
    return NextResponse.json({ success: false, error: String(e instanceof Error ? e.message : e) }, { status: 500 });
  }
}
