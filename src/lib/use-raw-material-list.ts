'use client';
import { useEffect, useState } from 'react';
import type { SectionId } from '@/config/sections';
import { loadRawMaterialList } from '@/lib/section-insights-loader.mjs';

/** Bounded complete list; failed or incomplete loads are never treated as empty. */
export function useRawMaterialList(sectionId?: SectionId) {
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(false); setData([]);
    void loadRawMaterialList(sectionId, { signal: controller.signal }).then(rows => {
      if (!controller.signal.aborted) { setData(rows); setLoading(false); }
    }).catch(() => { if (!controller.signal.aborted) { setError(true); setLoading(false); } });
    return () => controller.abort();
  }, [sectionId, attempt]);
  return { data, loading, error, refresh: () => setAttempt(n => n + 1) };
}
