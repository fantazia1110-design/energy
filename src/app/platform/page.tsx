'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { CreditCard, Server } from 'lucide-react';
import { Button } from '@/design/primitives/Button';
import { Card } from '@/design/primitives/Card';
import { Field, TextField, Select } from '@/design/primitives/Field';
import DataTable from '@/design/primitives/table/DataTable';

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

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [companyResponse, planResponse, targetResponse] = await Promise.all([
        fetch('/api/platform/tenants', { cache: 'no-store' }),
        fetch('/api/platform/plans', { cache: 'no-store' }),
        fetch('/api/platform/database-targets', { cache: 'no-store' }),
      ]);
      if (cancelled) return;
      if (companyResponse.status === 401 || planResponse.status === 401 || targetResponse.status === 401) { setStatus('login'); return; }
      if (!companyResponse.ok || !planResponse.ok) { setStatus('error'); return; }
      setCompanies((await companyResponse.json()).data);
      setPlans((await planResponse.json()).data);
      setTargets(targetResponse.ok ? (await targetResponse.json()).data : []);
      setTargetError(!targetResponse.ok);
      setStatus('ok');
    })().catch(() => { if (!cancelled) setStatus('error'); });
    return () => { cancelled = true; };
  }, []);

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
      const response = await fetch('/api/platform/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-bravo-platform-request': '1' },
        body: JSON.stringify({
          code: values.get('code'),
          name: values.get('name'),
          billingInterval: values.get('billingInterval'),
          seatLimit: Number(values.get('seatLimit')),
          price: values.get('price'),
          currency: values.get('currency'),
        }),
      });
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
      const response = await fetch('/api/platform/tenants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-bravo-platform-request': '1' },
        body: JSON.stringify({
          tenantId: pendingTenantId.current,
          slug: values.get('slug'),
          name: values.get('companyName'),
          target: values.get('target'),
          planId: values.get('planId'),
          adminName: values.get('adminName'),
          adminEmail: values.get('adminEmail'),
          adminPassword: values.get('adminPassword'),
        }),
      });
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
      const response = await fetch('/api/platform/tenants', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-bravo-platform-request': '1' },
        body: JSON.stringify({ tenantId: tenant.id, seatLimit: Number(form.get('seatLimit')) }),
      });
      const result = await response.json();
      if (!response.ok) { setMessage(result.error || 'تعذر تحديث المقاعد'); return; }
      setMessage('تم تحديث حد المقاعد. لم تُنشأ فاتورة تلقائيًا.'); await refresh();
    } catch { setMessage('تعذر الاتصال بالمنصة.'); }
    finally { setBusy(false); }
  }

  async function refresh() {
    const [companyResponse, planResponse, targetResponse] = await Promise.all([
      fetch('/api/platform/tenants', { cache: 'no-store' }),
      fetch('/api/platform/plans', { cache: 'no-store' }),
      fetch('/api/platform/database-targets', { cache: 'no-store' }),
    ]);
    if (companyResponse.status === 401 || planResponse.status === 401 || targetResponse.status === 401) { setStatus('login'); return; }
    if (!companyResponse.ok || !planResponse.ok) { setStatus('error'); return; }
    setCompanies((await companyResponse.json()).data);
    setPlans((await planResponse.json()).data);
    setTargets(targetResponse.ok ? (await targetResponse.json()).data : []);
    setTargetError(!targetResponse.ok);
    setStatus('ok');
  }

  const tenantColumns = [
    { key: 'name', header: 'الشركة', render: (tenant: Tenant) => tenant.name },
    { key: 'slug', header: 'المعرّف', render: (tenant: Tenant) => <span dir="ltr">{tenant.slug}</span> },
    { key: 'status', header: 'الحالة', render: (tenant: Tenant) => states[tenant.status] ?? tenant.status },
    {
      key: 'subscription',
      header: 'الاشتراك',
      render: (tenant: Tenant) => (tenant.subscription_status ? states[tenant.subscription_status] ?? tenant.subscription_status : '—'),
    },
    { key: 'seats', header: 'المقاعد', render: (tenant: Tenant) => `${tenant.seats_used} / ${tenant.seat_limit ?? '—'}` },
    {
      key: 'actions',
      header: 'تعديل الحد',
      render: (tenant: Tenant) =>
        tenant.status === 'active' && tenant.subscription_status === 'active' ? (
          <form onSubmit={(event) => void updateSeats(event, tenant)} className="flex items-center gap-2">
            <span className="text-sm">الحد</span>
            <TextField
              bare
              type="number"
              name="seatLimit"
              min={1}
              max={1000000}
              defaultValue={String(tenant.seat_limit ?? 1)}
              required
              className="w-[85px]"
            />
            <Button type="submit" disabled={busy}>حفظ</Button>
          </form>
        ) : (
          '—'
        ),
    },
  ];

  return (
    <main dir="rtl" className="mx-auto w-full max-w-[1100px] px-6 py-10">
      <header className="mb-6">
        <h1>إدارة منصة BRAVO</h1>
        <p>الشركات والباقات والمقاعد. البيانات هنا مستقلة عن بيانات التشغيل داخل الشركات.</p>
      </header>

      {status === 'loading' && <p>جارٍ التحميل…</p>}
      {status === 'login' && <p>يلزم تسجيل الدخول بحساب المنصة. <Link href="/platform/login">تسجيل الدخول</Link></p>}
      {status === 'error' && <p role="alert">تعذر تحميل المنصة. تأكد من إعداد قاعدة التحكم.</p>}

      {status === 'ok' && (
        <>
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <Button type="button" variant="secondary" onClick={logout}>تسجيل الخروج</Button>
            {message && <p role="status">{message}</p>}
          </div>

          <h2>الشركات</h2>
          {companies.length === 0
            ? <p>لا توجد شركات مسجلة بعد.</p>
            : <DataTable<Tenant> columns={tenantColumns} data={companies} keyExtractor={(tenant) => tenant.id} emptyMessage="لا توجد شركات مسجلة بعد." />}

          <h2>الباقات</h2>
          {plans.length === 0
            ? <p>لا توجد باقات بعد.</p>
            : <ul>{plans.map((plan) => <li key={plan.id}>{plan.name} ({plan.code}) — {states[plan.billing_interval] ?? plan.billing_interval} — {plan.price} {plan.currency} — {plan.seat_limit} مقعد</li>)}</ul>}

          <Card title="إضافة باقة" icon={CreditCard} className="mt-6">
            <form onSubmit={(event) => void createPlan(event)} className="flex flex-wrap items-end gap-3">
              <Field label="الاسم" required className="min-w-[180px]"><TextField name="name" maxLength={150} required /></Field>
              <Field label="الرمز الإنجليزي" required className="min-w-[160px]"><TextField name="code" pattern="[a-z0-9]+([_-][a-z0-9]+)*" maxLength={48} required lang="en" /></Field>
              <Field label="الدورة" required className="min-w-[140px]">
                <Select
                  name="billingInterval"
                  defaultValue="monthly"
                  required
                  options={[
                    { value: 'monthly', label: 'شهري' },
                    { value: 'annual', label: 'سنوي' },
                    { value: 'lifetime', label: 'دائم' },
                  ]}
                />
              </Field>
              <Field label="المقاعد" required className="min-w-[120px]">
                <TextField name="seatLimit" type="number" min={1} max={1000000} defaultValue="1" required />
              </Field>
              <Field label="السعر" required className="min-w-[120px]">
                <TextField name="price" inputMode="decimal" pattern="(0|[1-9][0-9]{0,13})([.][0-9]{1,4})?" defaultValue="0" required />
              </Field>
              <Field label="العملة" required className="min-w-[100px]">
                <TextField name="currency" defaultValue="USD" pattern="[A-Za-z]{3}" maxLength={3} required lang="en" />
              </Field>
              <Button type="submit" disabled={busy}>إضافة الباقة</Button>
            </form>
          </Card>

          <Card title="تجهيز شركة جديدة" icon={Server} className="mt-6">
            <p>تحتاج قاعدة فارغة مُعدة مسبقًا على الخادم. بعد التجهيز تظل الشركة غير مفعّلة والاشتراك معلّقًا.</p>
            {targetError && <p role="alert">إعداد أهداف قواعد البيانات غير صالح؛ راجع إعداد الخادم.</p>}
            {!targetError && targets.length === 0 && <p>لا توجد قواعد مهيّأة متاحة حاليًا.</p>}
            {targets.length > 0 && plans.some((plan) => plan.active) && (
              <form onSubmit={(event) => void createTenant(event)} className="flex flex-wrap items-end gap-3">
                <Field label="اسم الشركة" required className="min-w-[180px]"><TextField name="companyName" maxLength={200} required /></Field>
                <Field label="المعرّف الإنجليزي" required className="min-w-[160px]"><TextField name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={48} required lang="en" /></Field>
                <Field label="قاعدة الشركة" required className="min-w-[180px]">
                  <Select name="target" required defaultValue="" placeholder="اختر قاعدة" options={targets.map((target) => ({ value: target, label: target }))} />
                </Field>
                <Field label="الباقة" required className="min-w-[180px]">
                  <Select
                    name="planId"
                    required
                    defaultValue=""
                    placeholder="اختر باقة"
                    options={plans.filter((plan) => plan.active).map((plan) => ({ value: plan.id, label: plan.name }))}
                  />
                </Field>
                <Field label="اسم المدير" required className="min-w-[180px]"><TextField name="adminName" maxLength={200} required /></Field>
                <Field label="بريد المدير" required className="min-w-[220px]"><TextField name="adminEmail" type="email" maxLength={254} autoComplete="off" required /></Field>
                <Field label="كلمة مرور المدير" required className="min-w-[220px]">
                  <TextField name="adminPassword" type="password" minLength={12} maxLength={1024} autoComplete="new-password" required />
                </Field>
                <Button type="submit" disabled={busy}>تجهيز الشركة</Button>
              </form>
            )}
            <p>عند انقطاع الاتصال، أعد المحاولة بنفس البيانات في الصفحة نفسها. الفوترة والتفعيل النهائي غير متاحين بعد.</p>
          </Card>
        </>
      )}
    </main>
  );
}
