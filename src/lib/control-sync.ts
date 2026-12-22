'use client';

import { getCsrfToken } from './client-csrf';
import { CONTROL_EVENT, mergePolicy } from '@/design/system/control/policy';
import type { UiPolicy } from '@/design/system/control/types';

/**
 * BRAVO — مزامنة سياسة الواجهة مع الخادم (`/api/v1/settings`).
 *
 * • الحفظ المحلي فوري (localStorage) — هذه الطبقة مزامنة صامتة في الخلفية.
 * • لو تعذّر الاتصال (بلا قاعدة بيانات / بلا جلسة) تفشل بهدوء ولا تُعطّل الواجهة.
 * • المصدر النهائي للحقيقة هو الخادم: عند الإقلاع نقرأ النسخة المحفوظة ونطبّقها.
 */

let pushTimer: number | null = null;
let suppressUntil = 0;
let unsubscribe: (() => void) | null = null;

async function push(policy: UiPolicy): Promise<void> {
  try {
    const csrf = await getCsrfToken();
    if (!csrf) return;
    await fetch('/api/v1/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ policy }),
    });
  } catch {
    /* صامت: العمل محليًا أهم من المزامنة */
  }
}

/** كتم صدى تطبيق سياسة الخادم: كتابتها محليًا لا تُعاد رفعها كأنها تعديل جديد. */
export function suppressPolicyPush(ms = 1500): void {
  suppressUntil = Date.now() + ms;
  if (pushTimer && typeof window !== 'undefined') {
    window.clearTimeout(pushTimer);
    pushTimer = null;
  }
}

/** جدولة مزامنة مؤجّلة (تجميع التعديلات المتتابعة في طلب واحد). */
export function schedulePolicyPush(policy: UiPolicy): void {
  if (typeof window === 'undefined') return;
  if (Date.now() < suppressUntil) return;
  if (pushTimer) window.clearTimeout(pushTimer);
  pushTimer = window.setTimeout(() => {
    pushTimer = null;
    void push(policy);
  }, 900);
}

/** بدء الاستماع لتغيّرات السياسة — مرة واحدة لكل جلسة متصفح. */
export function initControlSync(): void {
  if (typeof window === 'undefined' || unsubscribe) return;
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<UiPolicy>).detail;
    if (detail) schedulePolicyPush(detail);
  };
  window.addEventListener(CONTROL_EVENT, handler);
  unsubscribe = () => window.removeEventListener(CONTROL_EVENT, handler);
}

/** قراءة السياسة من الخادم (تُرجع null لو غير متاح). */
export async function fetchServerPolicy(): Promise<UiPolicy | null> {
  try {
    const res = await fetch('/api/v1/settings', { cache: 'no-store' });
    if (!res.ok) return null;
    const json = (await res.json()) as { success?: boolean; policy?: unknown };
    if (!json?.success || !json.policy) return null;
    return mergePolicy(json.policy);
  } catch {
    return null;
  }
}
