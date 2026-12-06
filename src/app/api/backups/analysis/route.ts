import { NextRequest, NextResponse } from 'next/server';
import { analyzeSnapshot } from '@/lib/backup-analysis';
import { validateBackupRoot } from '@/lib/backup-store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const check = validateBackupRoot();
  if (!check.ok) {
    return NextResponse.json(
      { success: false, error: 'backup root rejected: ' + check.reason },
      { status: 503 }
    );
  }
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/.test(id) || id.includes('..')) {
    return NextResponse.json({ success: false, error: 'معرف النسخة مفقود أو غير صالح' }, { status: 400 });
  }
  try {
    const deep = new URL(req.url).searchParams.get('deep') === '1';
    const result = await analyzeSnapshot(id, { deep });
    if (!result.ok) {
      return NextResponse.json(result, { status: 404 });
    }
    return NextResponse.json({ success: true, analysis: result });
  } catch (e) {
    return NextResponse.json(
      { success: false, error: String(e instanceof Error ? e.message : e) },
      { status: 500 }
    );
  }
}
