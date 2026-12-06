'use client';

/**
 * مصدر واحد لرمز CSRF في المتصفح.
 * كل عمليات التعديل الحساسة (إعدادات، نسخ احتياطي…) تقرأ الرمز من هنا،
 * فلا يتكرر جلب `/api/auth/csrf` ولا بناء Headers في كل شاشة.
 */
export async function getCsrfToken(): Promise<string | null> {
  try {
    const res = await fetch('/api/auth/csrf', { cache: 'no-store' });
    const json = await res.json().catch(() => null) as { data?: { csrfToken?: string } } | null;
    const token = json?.data?.csrfToken;
    return token ? String(token) : null;
  } catch {
    return null;
  }
}

/**
 * الكتابة الوحيدة في `/api/settings` من المتصفح — المسار المحمي بجلسة + CSRF.
 * يُرجع `null` إذا تعذّر جلب الرمز (لا تُرسل الكتابة أصلاً).
 */
export async function putSetting(
  key: string,
  value: unknown,
  organizationId: string | null = null,
): Promise<Response | null> {
  const csrf = await getCsrfToken();
  if (!csrf) return null;
  return fetch('/api/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
    body: JSON.stringify({ key, organizationId, value }),
  });
}
