import 'server-only';
import { NextRequest, NextResponse } from 'next/server';
import { requireUserPermission } from '@/lib/user-admin-guard';
import { localClientMode, localClientConflict } from '@/saas/local-client-policy.mjs';
import { parseTrustedKeys } from '@/local-license/trusted-keys.mjs';

export const licenseHeaders = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
export function licenseFailure(status: number, error: string) {
  return NextResponse.json({ success: false, error }, { status, headers: licenseHeaders });
}
export async function authorizeLicenseAdmin(request: NextRequest, mutation: boolean) {
  if (!localClientMode() || localClientConflict() || process.env.BRAVO_LOCAL_LICENSE_API !== '1') {
    return { ok: false as const, response: licenseFailure(404, 'غير متاح') };
  }
  const auth = await requireUserPermission(request, mutation ? 'settings:edit' : 'settings:view', { mutation });
  if (!auth.ok) return auth;
  if (auth.user.role !== 'admin') return { ok: false as const, response: licenseFailure(403, 'الإجراء لمدير الشركة فقط') };
  return { ok: true as const };
}
export function serverLicenseOptions() {
  return { trustedKeys: parseTrustedKeys(process.env.BRAVO_LOCAL_LICENSE_TRUSTED_KEYS), today: new Date().toISOString().slice(0, 10) };
}

const MAX_BYTES = 65536;
export class LicenseBodyError extends Error {}
// Count streamed bytes, including for chunked transfers; do not buffer arbitrary uploads.
export async function readLicenseJson(request: NextRequest): Promise<unknown> {
  const type = request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (type !== 'application/json') throw new LicenseBodyError('Unsupported content type');
  const length=request.headers.get('content-length');
  if (length !== null && (!/^\d+$/.test(length) || Number(length)>MAX_BYTES)) throw new LicenseBodyError('Invalid length');
  if (!request.body) throw new LicenseBodyError('Empty body');
  const reader=request.body.getReader(), chunks: Uint8Array[]=[];
  let size=0;
  try {
    for (;;) {
      const {done,value}=await reader.read();
      if (done) break;
      size+=value.byteLength;
      if (size>MAX_BYTES) { await reader.cancel().catch(()=>{}); throw new LicenseBodyError('Body too large'); }
      chunks.push(value);
    }
    const text=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks));
    return JSON.parse(text) as unknown;
  } catch (error) {
    if (error instanceof LicenseBodyError) throw error;
    throw new LicenseBodyError('Invalid JSON');
  } finally { reader.releaseLock(); }
}
