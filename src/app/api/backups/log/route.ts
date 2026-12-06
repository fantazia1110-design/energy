import { NextRequest, NextResponse } from 'next/server';
import { listLog, validateBackupRoot } from '@/lib/backup-store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const check = validateBackupRoot();
  if (!check.ok) {
    return NextResponse.json({ success: false, error: 'backup root rejected: ' + check.reason }, { status: 503 });
  }
  try {
    const url = new URL(req.url);
    const limit = Math.max(1, Math.min(2000, Number(url.searchParams.get('limit')) || 200));
    const since = url.searchParams.get('since') || undefined;
    const until = url.searchParams.get('until') || undefined;
    const pathContains = url.searchParams.get('path') || undefined;
    const entries = listLog({ limit, since, until, pathContains });
    return NextResponse.json({ success: true, count: entries.length, entries });
  } catch (e) {
    return NextResponse.json({ success: false, error: String(e instanceof Error ? e.message : e) }, { status: 500 });
  }
}
