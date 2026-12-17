import { NextRequest, NextResponse } from 'next/server';
import { platformSession } from '@/lib/platform-server';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
  try {
    const session = await platformSession(request.headers);
    if (!session) return NextResponse.json({ success: false }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
    return NextResponse.json({ success: true, data: { adminId: session.admin_id, expiresAt: session.expires_at } }, { headers: { 'Cache-Control': 'no-store' } });
  } catch { return NextResponse.json({ success: false }, { status: 503 }); }
}
