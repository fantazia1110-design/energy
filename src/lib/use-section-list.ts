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
): { data: T[]; loading: boolean; usingFallback: boolean; refresh: () => void } {
  const [data, setData] = useState<T[]>(fallback);
  const [loading, setLoading] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);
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
      } else {
        setData(fallbackRef.current);
        setUsingFallback(true);
      }
      setLoading(false);
    };
    void run();
    return () => { cancelled = true; };
  }, [url, tick]);

  const refresh = () => setTick((t) => t + 1);

  return { data, loading, usingFallback, refresh };
}
