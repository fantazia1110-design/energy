import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/server';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req.headers);
  if (!session) {
    return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });
  }
  return NextResponse.json({ success: true, data: { csrfToken: session.csrfToken } });
}
