'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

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
  return <main dir="rtl" style={{ maxWidth: 460, margin: '8vh auto', padding: 24 }}>
    <h1>دخول إدارة المنصة</h1>
    <p>حساب إدارة المنصة مستقل عن حسابات الشركات.</p>
    <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
      <label>البريد الإلكتروني<input type="email" required autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} style={{ display: 'block', width: '100%', padding: 10 }} /></label>
      <label>كلمة المرور<input type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} style={{ display: 'block', width: '100%', padding: 10 }} /></label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={busy} style={{ padding: 12 }}>{busy ? 'جارٍ الدخول…' : 'تسجيل الدخول'}</button>
    </form>
  </main>;
}
