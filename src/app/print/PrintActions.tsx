'use client';

import { useEffect } from 'react';
import { Printer } from 'lucide-react';
import { Button } from '@/design/primitives/Button';

/**
 * أزرار شريط أدوات الطباعة الموحّدة لكل مستندات /print (فاتورة مبيعات،
 * أمر شراء، كشف نواقص): ظاهرة على الشاشة فقط، وتنسيقها معها هنا حتى
 * لا تعتمد على CSS داخل صفحة مستند بعينه.
 * الطباعة التلقائية تنتظر تحميل الخطوط حتى لا تخرج الورقة بخط بديل.
 */
export default function PrintActions() {
  useEffect(() => {
    let cancelled = false;
    const ready = document.fonts?.ready ?? Promise.resolve();
    const timeout = new Promise((resolve) => window.setTimeout(resolve, 1200));
    void Promise.race([ready, timeout]).then(() => {
      if (!cancelled) window.setTimeout(() => window.print(), 150);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const goBack = () => {
    // المستند يُفتح غالبًا في نافذة/تبويب جديد: لا تاريخ للرجوع إليه،
    // فالزر يغلق النافذة بدل أن يبقى بلا أثر.
    if (window.opener || window.history.length <= 1) {
      window.close();
      window.setTimeout(() => {
        if (!window.closed) window.location.href = '/';
      }, 250);
    } else {
      window.history.back();
    }
  };

  return (
    <div className="po-toolbar" role="toolbar" aria-label="أدوات الطباعة">
      <style>{`
        .po-toolbar {
          display: flex;
          align-items: center;
          gap: var(--p-rem-0-6);
          max-width: var(--p-px-1080);
          margin: 0 auto var(--p-rem-0-9);
          padding-inline: var(--p-rem-1);
          position: sticky;
          top: var(--p-rem-0-5);
          z-index: 30;
          font-family: var(--font-ar);
          direction: rtl;
        }
        .po-btn {
          display: inline-flex;
          align-items: center;
          gap: var(--p-rem-0-4);
          border: var(--p-px-1-5) solid var(--pr-c-e7c9b8);
          background: var(--pr-white);
          color: var(--pr-c-431407);
          font-weight: 800;
          font-size: var(--p-rem-0-9);
          padding: var(--p-rem-0-45) var(--p-rem-1-15);
          border-radius: var(--p-px-9999);
          cursor: pointer;
          text-decoration: none;
          box-shadow: 0 var(--p-px-2) var(--p-px-5) var(--pr-c-431407-10);
        }
        .po-btn-primary {
          background: linear-gradient(150deg, var(--pr-c-431407), var(--pr-orange-700));
          color: var(--pr-c-fed7aa);
          border-color: var(--pr-c-431407);
        }
        .po-btn-primary:hover, .po-btn:hover { filter: brightness(1.12); }
        .po-hint { font-size: var(--p-rem-0-78); font-weight: 600; color: var(--pr-c-78716c); }
        @media print {
          .po-toolbar, .bottom-nav, .bravo-scroll-fab, .toast-container { display: none !important; }
        }
      `}</style>
      <Button bare type="button" className="po-btn" onClick={goBack}>
        رجوع
      </Button>
      <Button bare type="button" className="po-btn po-btn-primary" onClick={() => window.print()}>
        <Printer size={16} strokeWidth={2.4} />
        طباعة
      </Button>
      <span className="po-hint">ستُفتح نافذة الطباعة تلقائيًا — اختر «حفظ كـ PDF» للأرشفة</span>
    </div>
  );
}
