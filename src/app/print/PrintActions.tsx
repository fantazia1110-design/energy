'use client';

import { useEffect } from 'react';
import { Printer } from 'lucide-react';
import { Button } from '@/design/primitives/Button';

/** أزرار شريط أدوات الطباعة (ظاهرة على الشاشة فقط) + طباعة تلقائية بعد فتح المستند */
export default function PrintActions() {
  useEffect(() => {
    const t = window.setTimeout(() => window.print(), 450);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="po-toolbar" role="toolbar" aria-label="أدوات الطباعة">
      <Button bare type="button" className="po-btn" onClick={() => window.history.back()}>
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
