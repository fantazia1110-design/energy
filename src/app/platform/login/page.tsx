'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { Button } from '@/design/primitives/Button';
import { Card } from '@/design/primitives/Card';
import { TextField } from '@/design/primitives/Field';

export default function PlatformLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/platform/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
      if (!response.ok) { setError('تعذر تسجيل الدخول. تحقق من البيانات أو إعداد المنصة.'); return; }
      router.push('/platform');
    } catch { setError('تعذر الاتصال بالمنصة.'); }
    finally { setBusy(false); }
  }
  return (
    <main dir="rtl" className="mx-auto w-full max-w-[460px] px-6 py-16">
      <Card
        title="دخول إدارة المنصة"
        subtitle="حساب إدارة المنصة مستقل عن حسابات الشركات."
        icon={ShieldCheck}
      >
        <form onSubmit={submit} className="grid gap-3.5">
          <TextField label="البريد الإلكتروني" type="email" required autoComplete="username" value={email} onChange={setEmail} disabled={busy} autoFocus />
          <TextField label="كلمة المرور" type="password" required autoComplete="current-password" value={password} onChange={setPassword} disabled={busy} />
          {error && <p role="alert" className="input-error text-sm mt-1">{error}</p>}
          <Button type="submit" fullWidth disabled={busy} loading={busy}>
            {busy ? 'جارٍ الدخول…' : 'تسجيل الدخول'}
          </Button>
        </form>
      </Card>
    </main>
  );
}
