'use client';

/**
 * بوابة قسم الحسابات: لو الوضع «مبسط» بتظهر بطاقة توضح إن المحاسبة مش مفعّلة،
 * مع لينك للإعدادات — مش redirect صامت ومش 404.
 */
import React, { useEffect, useState } from 'react';
import Link from 'next/link';

export default function AccountingModeGate({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/settings?key=accounting_mode', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j: { values?: { accounting_mode?: string } }) => {
        if (alive) setMode(j?.values?.accounting_mode === 'full' ? 'full' : 'simple');
      })
      .catch(() => {
        if (alive) setMode('full');
      });
    return () => {
      alive = false;
    };
  }, []);

  if (mode === null) return <div className="p-6 text-sm text-[var(--sys-text-3)]">جاري التحميل…</div>;

  if (mode === 'simple') {
    return (
      <div className="p-4 md:p-6" dir="rtl">
        <div className="mx-auto max-w-lg rounded-[var(--r-card)] border border-[var(--sys-warning)] bg-[var(--sys-warning-soft)] p-6 text-center">
          <div className="mb-2 text-base font-bold text-[var(--sys-warning-text)]">الوضع المحاسبي غير مفعّل</div>
          <p className="mb-4 text-xs leading-relaxed text-[var(--sys-warning-text)]">
            البرنامج شغال بالوضع المبسط: حسابات العملاء والموردين وكشوف الحساب والتحصيل من غير مصطلحات محاسبية.
            لو عايز شجرة الحسابات والقيود المزدوجة والميزان والقوائم المالية، فعّل الوضع المحاسبي من الإعدادات.
          </p>
          <Link
            href="/settings?section=accounting-mode"
            className="inline-flex items-center rounded-[var(--r-control)] bg-[var(--sys-warning)] px-4 py-2 text-xs font-semibold text-[var(--sys-text-on-accent)]"
          >
            افتح إعدادات الوضع المحاسبي
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
