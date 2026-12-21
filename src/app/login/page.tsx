'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { LogIn, UserPlus } from 'lucide-react';
import { Button } from '@/design/primitives/Button';
import { TextField } from '@/design/primitives/Field';
import { Checkbox } from '@/design/primitives/field/ChoiceFields';
import { useToast } from '@/design/primitives/feedback/Toast';

/** وجهة آمنة بعد الدخول: مسار داخلي فقط (يمنع redirect لموقع خارجي). */
function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/login')) return '/';
  return raw;
}

function LoginForm() {
  const toast = useToast();
  const params = useSearchParams();
  const next = safeNext(params.get('next'));
  const [needsSetup, setNeedsSetup] = useState<boolean | null>(null);
  const [name, setName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [sessionError, setSessionError] = useState('');

  useEffect(() => {
    let alive = true;
    fetch('/api/auth/setup', { cache: 'no-store', signal: AbortSignal.timeout(8000) })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { data?: { needsSetup?: boolean } } | null) => {
        if (alive) setNeedsSetup(json?.data?.needsSetup === true);
      })
      .catch(() => alive && setNeedsSetup(false));
    return () => {
      alive = false;
    };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setSessionError('');
    try {
      const res = await fetch(needsSetup ? '/api/auth/setup' : '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          needsSetup ? { name, email, password, organizationName } : { email, password, remember },
        ),
      });
      const json = (await res.json().catch(() => null)) as { success?: boolean; error?: string } | null;
      if (!res.ok || !json?.success) {
        toast.error(needsSetup ? 'تعذر إنشاء المدير' : 'تعذر تسجيل الدخول', json?.error || 'حدث خطأ، حاول مرة أخرى.');
        return;
      }
      // Detect blocked embedded cookies before navigating into a login loop.
      const session = await fetch('/api/auth/session', { cache: 'no-store', credentials: 'same-origin' });
      if (!session.ok) {
        setSessionError('تم قبول بيانات الدخول، لكن المتصفح لم يحفظ جلسة المعاينة. تحقق من سماح المتصفح بملفات تعريف الارتباط للمعاينة، ثم حاول مجددًا.');
        return;
      }
      window.location.assign(next);
    } catch {
      toast.error('تعذر الاتصال', 'تعذر الاتصال بالخادم.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4" dir="rtl">
      <form className="card w-full max-w-md" onSubmit={submit}>
        <div className="card-header">
          <h1 className="text-lg font-semibold flex items-center gap-2">
            {needsSetup ? <UserPlus size={20} /> : <LogIn size={20} />}
            {needsSetup ? 'إنشاء أول مدير للبرنامج' : 'تسجيل الدخول'}
          </h1>
        </div>
        <div className="card-body space-y-4">
          {sessionError && <p role="alert" className="text-sm">{sessionError}</p>}
          {/* الحقول ظاهرة من أول لحظة — فحص الإعداد الأول لا يحجب نموذج الدخول */}
          <>
              {needsSetup && (
                <>
                  <p className="text-sm">لا يوجد مستخدمون بعد. أنشئ حساب المدير الأول، وبه تدير باقي المستخدمين من الإعدادات.</p>
                  <TextField label="اسم المدير" value={name} onChange={setName} autoComplete="name" required />
                  <TextField
                    label="اسم المؤسسة (اختياري)"
                    value={organizationName}
                    onChange={setOrganizationName}
                  />
                </>
              )}
              <TextField
                label="البريد الإلكتروني"
                type="email"
                value={email}
                onChange={setEmail}
                dir="ltr"
                autoComplete="username"
                required
              />
              <TextField
                label="كلمة السر"
                type="password"
                value={password}
                onChange={setPassword}
                dir="ltr"
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                hint={needsSetup ? '8 أحرف على الأقل' : undefined}
                required
              />
              {!needsSetup && <Checkbox label="تذكرني على هذا الجهاز (30 يوم)" checked={remember} onChange={setRemember} />}
              <Button type="submit" variant="primary" disabled={busy || needsSetup === null}>
                {busy ? 'جاري التنفيذ...' : needsSetup ? 'إنشاء المدير والدخول' : 'دخول'}
              </Button>
          </>
        </div>
      </form>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
