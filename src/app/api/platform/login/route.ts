import { isIP } from 'node:net';
import { NextRequest, NextResponse } from 'next/server';
import { checkLoginOrigin } from '@/lib/auth';
import { platformCookie, platformPool } from '@/lib/platform-server';
import { loginPlatformAdmin } from '@/saas/platform-auth.mjs';

export const dynamic = 'force-dynamic';
export async function POST(request: NextRequest) {
  if (!checkLoginOrigin(request.headers)) return NextResponse.json({ success: false, error: 'طلب غير مصرح' }, { status: 403 });
  // Must only be enabled behind an ingress that overwrites (not appends) X-Real-IP.
  if (process.env.BRAVO_PLATFORM_TRUST_REAL_IP !== '1') return NextResponse.json({ success: false, error: 'إعداد المنصة غير مكتمل' }, { status: 503 });
  const ip = request.headers.get('x-real-ip')?.trim() ?? '';
  const secret = process.env.BRAVO_PLATFORM_RATE_SECRET ?? '';
  if (!isIP(ip) || Buffer.byteLength(secret, 'utf8') < 32) return NextResponse.json({ success: false, error: 'إعداد المنصة غير مكتمل' }, { status: 503 });
  try {
    const body = await request.json();
    if (typeof body?.email !== 'string' || typeof body?.password !== 'string') return NextResponse.json({ success: false, error: 'بيانات الدخول غير صحيحة' }, { status: 401 });
    const result = await loginPlatformAdmin(platformPool(), { email: body.email, password: body.password, ip, rateLimitSecret: Buffer.from(secret, 'utf8') });
    if (!result) return NextResponse.json({ success: false, error: 'بيانات الدخول غير صحيحة أو تجاوزت حد المحاولات' }, { status: 401 });
    const response = NextResponse.json({ success: true });
    response.headers.set('Set-Cookie', platformCookie(result.token, result.expiresAt));
    response.headers.set('Cache-Control', 'no-store');
    return response;
  } catch {
    return NextResponse.json({ success: false, error: 'تعذر تسجيل الدخول' }, { status: 503 });
  }
}
