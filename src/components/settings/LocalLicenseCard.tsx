'use client';
import React, { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import { Button } from '@/design/primitives/Button';
import { CardShell } from '@/design/primitives/Card';
import { getCsrfToken } from '@/lib/client-csrf';
import SettingsCardHead from './SettingsCardHead';

type License = { status: string; supportActive: boolean; payload: { plan: string; seats: number; startsAt: string; subscriptionEndsAt: string | null; supportEndsAt: string } };
type Status = { installationReady: boolean; verificationReady: boolean; license: License | null };
export default function LocalLicenseCard() {
  const [state,setState]=useState<Status|null>(null), [message,setMessage]=useState(''), [file,setFile]=useState<File|null>(null), [busy,setBusy]=useState(false);
  async function refresh() {
    const response=await fetch('/api/local-license',{cache:'no-store'});
    if(!response.ok)throw new Error('تعذر تحميل حالة الترخيص');
    const result=await response.json() as {data: Status};setState(result.data);
  }
  useEffect(()=>{let alive=true;void fetch('/api/local-license',{cache:'no-store'}).then(async r=>{if(!r.ok)throw new Error();return r.json() as Promise<{data:Status}>}).then(x=>{if(alive)setState(x.data)}).catch(()=>{if(alive)setMessage('تعذر تحميل حالة الترخيص');});return()=>{alive=false}},[]);
  async function createRequest() {
    setBusy(true);setMessage('');
    try {
      const csrf=await getCsrfToken();if(!csrf)throw new Error('تعذر التحقق من الجلسة');
      const res=await fetch('/api/local-license/request',{method:'POST',headers:{'x-csrf-token':csrf}});
      const data=await res.json() as {success:boolean;data?:unknown;error?:string};
      if(!res.ok||!data.success||!data.data)throw new Error(data.error||'تعذر إنشاء طلب التفعيل');
      const url=URL.createObjectURL(new Blob([JSON.stringify(data.data,null,2)],{type:'application/json'}));
      const link=document.createElement('a');link.href=url;link.download='bravo-activation-request.json';document.body.appendChild(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
      setMessage('تم إنشاء طلب التفعيل. أرسله إلى مالك البرنامج.');await refresh();
    } catch(error) {setMessage(error instanceof Error?error.message:'تعذر إنشاء الطلب');} finally {setBusy(false)}
  }
  async function importFile() {
    setBusy(true);setMessage('');
    try {
      if(!file)throw new Error('اختر ملف الترخيص أولًا');
      if(file.size>65536)throw new Error('الملف أكبر من الحجم المسموح');
      const text=await file.text();JSON.parse(text);
      const csrf=await getCsrfToken();if(!csrf)throw new Error('تعذر التحقق من الجلسة');
      const res=await fetch('/api/local-license/import',{method:'POST',headers:{'content-type':'application/json','x-csrf-token':csrf},body:text});
      const data=await res.json() as {success:boolean;error?:string};
      if(!res.ok||!data.success)throw new Error(data.error||'تعذر استيراد الترخيص');
      setMessage('تم حفظ الترخيص والتحقق منه. فرض المقاعد ومنع الكتابة غير مفعّلين بعد.');setFile(null);await refresh();
    } catch(error) {setMessage(error instanceof SyntaxError?'ملف JSON غير صالح':error instanceof Error?error.message:'تعذر الاستيراد');} finally {setBusy(false)}
  }
  return <CardShell>
    <SettingsCardHead icon={Shield} title="ترخيص الشركة المحلي" subtitle="طلب التفعيل واستيراد ملف موقع" />
    <div className="card-body space-y-4">
      <p>هذا الجزء يحفظ الترخيص ويتحقق من توقيعه فقط؛ لا يفرض عدد المقاعد أو يمنع الكتابة بعد انتهاء الاشتراك حتى الآن.</p>
      {state && !state.verificationReady && <p role="alert">مفتاح التحقق غير مهيأ على الخادم؛ يجب إعداده قبل استيراد الترخيص.</p>}
      {state?.license && <div><p>الحالة: {state.license.status === 'active' ? 'سارٍ' : state.license.status === 'expired' ? 'منتهي' : 'لم يبدأ'}</p><p>النوع: {state.license.payload.plan === 'perpetual' ? 'دائم' : state.license.payload.plan === 'annual' ? 'سنوي' : 'شهري'} — المقاعد: {state.license.payload.seats}</p><p>انتهاء الاشتراك: {state.license.payload.subscriptionEndsAt ?? 'لا ينتهي'} — الدعم حتى: {state.license.payload.supportEndsAt}</p></div>}
      {state?.installationReady && state.verificationReady && !state.license && <p>لم يُستورد ترخيص بعد.</p>}
      <Button type="button" variant="secondary" onClick={()=>void createRequest()} disabled={busy}>تنزيل طلب التفعيل</Button>
      <div><label htmlFor="bravo-license-file">ملف الترخيص الموقّع</label><input id="bravo-license-file" type="file" accept="application/json,.json" onChange={e=>setFile(e.target.files?.[0] ?? null)} disabled={busy} /></div>
      <Button type="button" variant="save" onClick={()=>void importFile()} disabled={busy||!file||!state?.verificationReady}>استيراد الترخيص</Button>
      {message && <p role="status">{message}</p>}
    </div>
  </CardShell>;
}
