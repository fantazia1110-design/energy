'use client';

import { useCallback, useRef } from 'react';

/**
 * مفتاح منع التكرار للعمليات المالية من الواجهة (D1 — Idempotency).
 *
 * العقد:
 *  - مفتاح واحد ثابت يولَّد عند أول محاولة لعملية منطقية ويُعاد استخدامه
 *    عند إعادة المحاولة بعد فشل الشبكة أو انتهاء المهلة — فالخادم يعيد
 *    نفس النتيجة بدل تسجيل عملية ثانية.
 *  - `resetKey()` بعد نجاح العملية فقط: العملية المنطقية التالية تحصل
 *    على مفتاح جديد.
 *  - إعادة العرض (re-render) لا تغيّر المفتاح، والزر يبقى معطّلًا أثناء
 *    الإرسال، والضمان الأساسي على مستوى قاعدة البيانات.
 *  - لا يُولَّد مفتاح عند العرض (تجنّب مشاكل SSR) بل عند أول إرسال.
 */
export function useIdempotencyKey() {
  const keyRef = useRef<string | null>(null);

  const getKey = useCallback((): string => {
    if (!keyRef.current) {
      keyRef.current =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `idem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    }
    return keyRef.current;
  }, []);

  const resetKey = useCallback((): void => {
    keyRef.current = null;
  }, []);

  return { getKey, resetKey };
}
