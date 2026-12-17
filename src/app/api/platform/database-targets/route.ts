import { NextRequest, NextResponse } from 'next/server';
import { platformSession } from '@/lib/platform-server';
import { platformTargetNames } from '@/lib/platform-targets';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
  try {
    if (!await platformSession(request.headers)) return NextResponse.json({ success: false }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
    return NextResponse.json({ success: true, data: platformTargetNames() }, { headers: { 'Cache-Control': 'no-store' } });
  } catch { return NextResponse.json({ success: false, error: 'إعداد أهداف قواعد البيانات غير صالح' }, { status: 503, headers: { 'Cache-Control': 'no-store' } }); }
}
