import { NextRequest, NextResponse } from 'next/server';
import { checkLoginOrigin, parseCookies } from '@/lib/auth';
import { clearPlatformCookie, PLATFORM_COOKIE, platformPool } from '@/lib/platform-server';
import { revokePlatformSession } from '@/saas/platform-auth.mjs';
export const dynamic = 'force-dynamic';
export async function POST(request: NextRequest) {
  if (!checkLoginOrigin(request.headers) || request.headers.get('x-bravo-platform-request') !== '1') return NextResponse.json({ success: false }, { status: 403 });
  try {
    const token = parseCookies(request.headers.get('cookie'))[PLATFORM_COOKIE];
    if (token) await revokePlatformSession(platformPool(), token);
    const response = NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
    response.headers.set('Set-Cookie', clearPlatformCookie());
    return response;
  } catch { return NextResponse.json({ success: false }, { status: 503 }); }
}
