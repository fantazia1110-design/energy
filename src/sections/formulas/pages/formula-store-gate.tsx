'use client';

import React, { useEffect, useState } from 'react';
import { getFormula, hydrateOneFromDb } from '@/lib/formula-store';
import type { SectionId } from '@/config/sections';

/**
 * يضمن وجود التركيبة في المخزن المحلي قبل عرض الصفحة.
 * بدونه يفتح رابط التفاصيل/التعديل/الإصدارات مباشرة (دون المرور بالقائمة)
 * على «التركيبة غير موجودة» لأن المخزن لم يُغذَّ من DB بعد.
 */
export function FormulaStoreGate({ sectionId, id, children }: { sectionId?: SectionId; id: string; children: React.ReactNode }) {
  const [ready, setReady] = useState(() => Boolean(getFormula(id)));
  useEffect(() => {
    if (ready) return;
    let alive = true;
    hydrateOneFromDb(id, sectionId)
      .catch(() => null)
      .finally(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, [id, sectionId, ready]);
  if (!ready) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-20 text-lg font-bold text-[color:var(--c-violet-500)]">
        <div className="w-6 h-6 dsr-pill border-[var(--p-px-3)] border-[color:var(--c-violet-200)] border-t-violet-600 animate-spin" />
        جاري تحميل التركيبة...
      </div>
    );
  }
  return <>{children}</>;
}

export default FormulaStoreGate;
