import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/db';
import { readLocalInstallation, readLocalLicense } from '@/local-license/local-store.mjs';
import { authorizeLicenseAdmin, licenseFailure, licenseHeaders, serverLicenseOptions } from '@/lib/local-license-server';
export const dynamic='force-dynamic';
export async function GET(request: NextRequest) {
  try {
    const auth=await authorizeLicenseAdmin(request,false);if(!auth.ok)return auth.response;
    const installation=await readLocalInstallation(getPool());
    let options;try { options=serverLicenseOptions(); } catch { options=null; }
    const license=installation && options ? await readLocalLicense(getPool(),options) : null;
    return NextResponse.json({success:true,data:{installationReady:!!installation,verificationReady:!!options,license}},{headers:licenseHeaders});
  } catch { return licenseFailure(503,'تعذر التحقق من حالة الترخيص أو إعداداته'); }
}
