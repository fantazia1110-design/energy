'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import Select from '@/design/primitives/field/Select';

type Tenant = { id: string; slug: string; name: string; status: string; subscription_status: string | null; seats_used: number; seat_limit: number | null };
type Plan = { id: string; code: string; name: string; billing_interval: string; seat_limit: number; price: string; currency: string; active: boolean };
const states: Record<string, string> = { provisioning: 'قيد التجهيز', active: 'نشطة', suspended: 'موقوفة', failed: 'فشل التجهيز', pending: 'معلّق', monthly: 'شهري', annual: 'سنوي', lifetime: 'دائم' };

export default function PlatformPage() {
  const [companies, setCompanies] = useState<Tenant[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [targets, setTargets] = useState<string[]>([]);
  const [targetError, setTargetError] = useState(false);
  const pendingTenantId = useRef<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ok' | 'login' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [billingInterval, setBillingInterval] = useState('monthly');
  const [target, setTarget] = useState('');
  const [planId, setPlanId] = useState('');
  const refresh = useCallback(async () => {
    const [companyResponse, planResponse, targetResponse] = await Promise.all([
      fetch('/api/platform/tenants', { cache: 'no-store' }), fetch('/api/platform/plans', { cache: 'no-store' }),
      fetch('/api/platform/database-targets', { cache: 'no-store' }),
    ]);
    if (companyResponse.status === 401 || planResponse.status === 401 || targetResponse.status === 401) { setStatus('login'); return; }
    if (!companyResponse.ok || !planResponse.ok) { setStatus('error'); return; }
    setCompanies((await companyResponse.json()).data);
    setPlans((await planResponse.json()).data);
    setTargets(targetResponse.ok ? (await targetResponse.json()).data : []);
    setTargetError(!targetResponse.ok);
    setStatus('ok');
  }, []);
  useEffect(() => { void refresh().catch(() => setStatus('error')); }, [refresh]);
  async function logout() {
    await fetch('/api/platform/logout', { method: 'POST', headers: { 'x-bravo-platform-request': '1' } });
    window.location.assign('/platform/login');
  }
  async function createPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true); setMessage('');
    try {
      const response = await fetch('/api/platform/plans', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-bravo-platform-request': '1' }, body: JSON.stringify({
        code: values.get('code'), name: values.get('name'), billingInterval: values.get('billingInterval'),
        seatLimit: Number(values.get('seatLimit')), price: values.get('price'), currency: values.get('currency'),
      }) });
      const result = await response.json();
      if (!response.ok) { setMessage(result.error || 'تعذر إنشاء الباقة'); return; }
      form.reset(); setMessage('تم إنشاء الباقة.'); await refresh();
    } catch { setMessage('تعذر الاتصال بالمنصة.'); }
    finally { setBusy(false); }
  }
  async function createTenant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    pendingTenantId.current ??= crypto.randomUUID();
    setBusy(true); setMessage('');
    try {
      const response = await fetch('/api/platform/tenants', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-bravo-platform-request': '1' }, body: JSON.stringify({
        tenantId: pendingTenantId.current, slug: values.get('slug'), name: values.get('companyName'), target: values.get('target'),
        planId: values.get('planId'), adminName: values.get('adminName'), adminEmail: values.get('adminEmail'), adminPassword: values.get('adminPassword'),
      }) });
      const result = await response.json();
      if (!response.ok) { setMessage(result.error || 'تعذر تجهيز الشركة. أعد المحاولة بنفس البيانات.'); return; }
      form.reset(); pendingTenantId.current = null;
      setMessage('تم تجهيز الشركة والمدير والاشتراك المعلّق. الشركة غير مفعّلة بعد.'); await refresh();
    } catch { setMessage('انقطع الاتصال. أعد المحاولة بنفس البيانات لتجنب التكرار.'); }
    finally { setBusy(false); }
  }
  async function updateSeats(event: FormEvent<HTMLFormElement>, tenant: Tenant) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setMessage('');
    try {
      const response = await fetch('/api/platform/tenants', { method: 'PATCH', headers: { 'Content-Type': 'application/json', 'x-bravo-platform-request': '1' }, body: JSON.stringify({ tenantId: tenant.id, seatLimit: Number(form.get('seatLimit')) }) });
      const result = await response.json();
      if (!response.ok) { setMessage(result.error || 'تعذر تحديث المقاعد'); return; }
      setMessage('تم تحديث حد المقاعد. لم تُنشأ فاتورة تلقائيًا.'); await refresh();
    } catch { setMessage('تعذر الاتصال بالمنصة.'); }
    finally { setBusy(false); }
  }
  return <main dir="rtl" style={{ maxWidth: 1100, margin: '5vh auto', padding: 24 }}>
    <h1>إدارة منصة BRAVO</h1>
    <p>الشركات والباقات والمقاعد. البيانات هنا مستقلة عن بيانات التشغيل داخل الشركات.</p>
    {status === 'loading' && <p>جارٍ التحميل…</p>}
    {status === 'login' && <p>يلزم تسجيل الدخول بحساب المنصة. <Link href="/platform/login">تسجيل الدخول</Link></p>}
    {status === 'error' && <p role="alert">تعذر تحميل المنصة. تأكد من إعداد قاعدة التحكم.</p>}
    {status === 'ok' && <>
      <button onClick={logout} style={{ padding: '8px 16px' }}>تسجيل الخروج</button>
      {message && <p role="status">{message}</p>}
      <h2>الشركات</h2>
      {companies.length === 0 ? <p>لا توجد شركات مسجلة بعد.</p> : <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', textAlign: 'right', borderCollapse: 'collapse' }}>
        <thead><tr><th>الشركة</th><th>المعرّف</th><th>الحالة</th><th>الاشتراك</th><th>المقاعد</th><th>تعديل الحد</th></tr></thead>
        <tbody>{companies.map((company) => <tr key={company.id}><td>{company.name}</td><td>{company.slug}</td><td>{states[company.status] ?? company.status}</td><td>{company.subscription_status ? states[company.subscription_status] ?? company.subscription_status : '—'}</td><td>{company.seats_used} / {company.seat_limit ?? '—'}</td><td>{company.status === 'active' && company.subscription_status === 'active' && <form onSubmit={(event) => void updateSeats(event, company)}><label>الحد <input type="number" name="seatLimit" min="1" max="1000000" defaultValue={company.seat_limit ?? 1} required style={{ width: 85 }} /></label> <button disabled={busy}>حفظ</button></form>}</td></tr>)}</tbody>
      </table></div>}
      <h2>الباقات</h2>
      {plans.length === 0 ? <p>لا توجد باقات بعد.</p> : <ul>{plans.map((plan) => <li key={plan.id}>{plan.name} ({plan.code}) — {states[plan.billing_interval] ?? plan.billing_interval} — {plan.price} {plan.currency} — {plan.seat_limit} مقعد</li>)}</ul>}
      <h3>إضافة باقة</h3>
      <form onSubmit={(event) => void createPlan(event)} style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'end' }}>
        <label>الاسم <input name="name" maxLength={150} required /></label>
        <label>الرمز الإنجليزي <input name="code" pattern="[a-z0-9]+([_-][a-z0-9]+)*" maxLength={48} required /></label>
        <label>الدورة <input type="hidden" name="billingInterval" value={billingInterval} /><Select value={billingInterval} onChange={setBillingInterval} ariaLabel="الدورة" options={[{ value: 'monthly', label: 'شهري' }, { value: 'annual', label: 'سنوي' }, { value: 'lifetime', label: 'دائم' }]} /></label>
        <label>المقاعد <input name="seatLimit" type="number" min="1" max="1000000" defaultValue="1" required style={{ width: 90 }} /></label>
        <label>السعر <input name="price" inputMode="decimal" pattern="(0|[1-9][0-9]{0,13})([.][0-9]{1,4})?" defaultValue="0" required style={{ width: 100 }} /></label>
        <label>العملة <input name="currency" defaultValue="USD" pattern="[A-Za-z]{3}" maxLength={3} required style={{ width: 65 }} /></label>
        <button disabled={busy}>إضافة الباقة</button>
      </form>
      <h2>تجهيز شركة جديدة</h2>
      <p>تحتاج قاعدة فارغة مُعدة مسبقًا على الخادم. بعد التجهيز تظل الشركة غير مفعّلة والاشتراك معلّقًا.</p>
      {targetError && <p role="alert">إعداد أهداف قواعد البيانات غير صالح؛ راجع إعداد الخادم.</p>}
      {!targetError && targets.length === 0 && <p>لا توجد قواعد مهيّأة متاحة حاليًا.</p>}
      {targets.length > 0 && plans.some((plan) => plan.active) && <form onSubmit={(event) => void createTenant(event)} style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'end' }}>
        <label>اسم الشركة <input name="companyName" maxLength={200} required /></label>
        <label>المعرّف الإنجليزي <input name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={48} required /></label>
        <label>قاعدة الشركة <input type="hidden" name="target" value={target} /><Select value={target} onChange={setTarget} ariaLabel="قاعدة الشركة" placeholder="اختر قاعدة" options={targets.map((value) => ({ value, label: value }))} /></label>
        <label>الباقة <input type="hidden" name="planId" value={planId} /><Select value={planId} onChange={setPlanId} ariaLabel="الباقة" placeholder="اختر باقة" options={plans.filter((plan) => plan.active).map((plan) => ({ value: plan.id, label: plan.name }))} /></label>
        <label>اسم المدير <input name="adminName" maxLength={200} required /></label>
        <label>بريد المدير <input name="adminEmail" type="email" maxLength={254} autoComplete="off" required /></label>
        <label>كلمة مرور المدير <input name="adminPassword" type="password" minLength={12} maxLength={1024} autoComplete="new-password" required /></label>
        <button disabled={busy}>تجهيز الشركة</button>
      </form>}
      <p>عند انقطاع الاتصال، أعد المحاولة بنفس البيانات في الصفحة نفسها. الفوترة والتفعيل النهائي غير متاحين بعد.</p>
    </>}
  </main>;
}
