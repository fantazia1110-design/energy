import { NextResponse } from 'next/server';
import { getStats, validateBackupRoot } from '@/lib/backup-store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const check = validateBackupRoot();
  if (!check.ok) {
    return NextResponse.json({ success: false, error: 'backup root rejected: ' + check.reason, root: null }, { status: 503 });
  }
  try {
    const stats = getStats();
    return NextResponse.json({ success: true, stats });
  } catch (e) {
    return NextResponse.json({ success: false, error: String(e instanceof Error ? e.message : e) }, { status: 500 });
  }
}
