'use client';

import { useEffect, useRef, useState } from 'react';
import { fetchApiList } from './section-api';
import type { SectionId } from '@/config/sections';

/**
 * Hook موحد لجلب قوائم البيانات حسب القسم مع سقوط آمن:
 * - نجح الجلب → البيانات الحقيقية من قاعدة البيانات
 * - فشل (قاعدة البيانات غير متاحة) → البيانات التجريبية الممررة كاحتياطي
 */
export function useSectionList<T>(
  endpoint: string,
  sectionId?: SectionId,
  fallback: T[] = []
): { data: T[]; loading: boolean; usingFallback: boolean; error: boolean; truncated: boolean; refresh: () => void } {
  const [data, setData] = useState<T[]>(fallback);
  const [loading, setLoading] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);
  const [error, setError] = useState(false);
  const [truncated, setTruncated] = useState(false);
  const [tick, setTick] = useState(0);
  const fallbackRef = useRef(fallback);
  useEffect(() => {
    fallbackRef.current = fallback;
  }, [fallback]);

  const url = sectionId
    ? `${endpoint}${endpoint.includes('?') ? '&' : '?'}section=${sectionId}`
    : endpoint;

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      const result = await fetchApiList<T>(url);
      if (cancelled) return;
      if (result) {
        setData(result.data);
        setUsingFallback(false);
        setError(false);
        setTruncated(Boolean(result.truncated));
      } else {
        // فشل الجلب حالة خطأ صريحة — لا قائمة فارغة تُعرض كأنها الحقيقة.
        // الاحتياطي يبقى متاحًا للشاشات التي تعرضه مع تنبيه usingFallback.
        setData(fallbackRef.current);
        setUsingFallback(true);
        setError(true);
        setTruncated(false);
      }
      setLoading(false);
    };
    void run();
    return () => { cancelled = true; };
  }, [url, tick]);

  const refresh = () => setTick((t) => t + 1);

  return { data, loading, usingFallback, error, truncated, refresh };
}
