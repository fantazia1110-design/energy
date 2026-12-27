import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromRequest, checkMutationOriginAndCsrf, serializeClearCookie } from '@/lib/server';
import { revokeSession } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req.headers);
  if (!session) {
    return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });
  }
  if (!checkMutationOriginAndCsrf(req.headers, session)) {
    return NextResponse.json({ success: false, error: 'CSRF أو مصدر غير موثوق' }, { status: 403 });
  }
  await revokeSession(session.id);
  const res = NextResponse.json({ success: true });
  res.headers.set('Set-Cookie', serializeClearCookie(req.headers));
  return res;
}
