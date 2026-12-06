'use client';

import { useEffect } from 'react';

/**
 * يتأكد إن التاب شايل نفس كود السيرفر بعد كل بناء.
 * المشكلة: التنقل جوه Next.js بيحصل بـ client-side navigation، فالتاب اللي اتفتح
 * قبل البناء يفضل شايل JS قديم في الذاكرة مهما ضغط «عرض» أو رجّع صفحة.
 * الحل: مقارنة BUILD_ID كل 30 ثانية وإعادة تحميل تلقائية لما يتغيّر.
 */
const STORAGE_KEY = 'bravo-app-version';
const CHECK_INTERVAL = 30_000;

export default function ClientVersionSync() {
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setInterval> | undefined;

    const check = async () => {
      try {
        const res = await fetch('/api/app-version', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const json = (await res.json()) as { version?: string };
        const version = json.version;
        if (!version || !active) return;

        const previous = sessionStorage.getItem(STORAGE_KEY);
        if (previous === null) {
          sessionStorage.setItem(STORAGE_KEY, version);
          return;
        }
        if (previous !== version) {
          /* لو فيه نافذة مفتوحة، نسيب التحديث للمرة الجاية عشان ما نقطعش شغل المستخدم. */
          if (!document.querySelector('[role="dialog"]')) {
            sessionStorage.setItem(STORAGE_KEY, version);
            window.location.reload();
          }
        }
      } catch {
        /* الشبكة غير متاحة — المحاولة الجاية هتعوض. */
      }
    };

    void check();
    timer = setInterval(() => { void check(); }, CHECK_INTERVAL);
    return () => {
      active = false;
      if (timer) clearInterval(timer);
    };
  }, []);

  return null;
}
