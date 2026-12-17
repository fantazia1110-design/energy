import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/db';
import { ensureLocalInstallation, importLocalLicense } from '@/local-license/local-store.mjs';
import { authorizeLicenseAdmin, licenseFailure, licenseHeaders, readLicenseJson, serverLicenseOptions, LicenseBodyError } from '@/lib/local-license-server';
export const dynamic='force-dynamic';
export async function POST(request: NextRequest,{params}:{params:Promise<{action:string}>}) {
  try {
    const action=(await params).action;
    if(action!=='request' && action!=='import')return licenseFailure(404,'غير متاح');
    const auth=await authorizeLicenseAdmin(request,true);if(!auth.ok)return auth.response;
    if(action==='request') {
      const data=await ensureLocalInstallation(getPool());
      return NextResponse.json({success:true,data},{headers:licenseHeaders});
    }
    let envelope: unknown;
    try { envelope=await readLicenseJson(request); }
    catch(error) { if(error instanceof LicenseBodyError)return licenseFailure(400,'ملف الترخيص غير صالح أو يتجاوز الحجم المسموح');throw error; }
    let options;
    try { options=serverLicenseOptions(); } catch { return licenseFailure(503,'مفاتيح التحقق غير مهيأة'); }
    try {
      const data=await importLocalLicense(getPool(),envelope,options);
      return NextResponse.json({success:true,data},{headers:licenseHeaders});
    } catch(error) {
      const message=error instanceof Error ? error.message : '';
      const rejected=/^(Invalid (license|plan|signature|envelope)|Wrong installation|Untrusted signing key|License must be active|License already imported|License renewal would move backwards)/.test(message);
      return rejected ? licenseFailure(400,'الترخيص مرفوض؛ تحقق من الملف والتثبيت والتاريخ') : licenseFailure(503,'تعذر استيراد الترخيص');
    }
  } catch { return licenseFailure(503,'تعذر تنفيذ عملية الترخيص'); }
}
