'use client';

import { useEffect } from 'react';

/**
 * قفل تمرير الصفحة أثناء فتح طبقة منبثقة — المصدر الوحيد لهذا السلوك.
 *
 * يحفظ قيمة `body.style.overflow` السابقة ويرجّعها عند الإغلاق، فلو فُتحت
 * طبقة فوق طبقة (مستند أمر شراء فوق مودال مثلًا) يرجع الوضع لحاله بالترتيب.
 * Escape والتركيز لمكانهم في `useFocusTrap` — الهوك ده مسؤول عن التمرير فقط.
 */
export function useBodyScrollLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof document === 'undefined') return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [active]);
}

export default useBodyScrollLock;
