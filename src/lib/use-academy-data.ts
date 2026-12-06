'use client';

import { useCallback, useEffect, useState } from 'react';

export interface LocalizedText { ar?: string }
export interface TopicOption { id: string; name: string }

/** يقرأ قائمة من API ويعيد حالة التحميل والخطأ. manage=1 يشمل المسودات */
export function useApiRows<T>(url: string) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(url, { cache: 'no-store' });
        const json = await res.json();
        if (!alive) return;
        if (!res.ok || !json?.success || !Array.isArray(json.data)) throw new Error('bad');
        setRows(json.data as T[]);
        setError(false);
      } catch {
        if (alive) setError(true);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [url, tick]);
  const refresh = useCallback(() => setTick((n) => n + 1), []);
  return { rows, loading, error, refresh };
}

/** تصنيفات المعرفة (نوع lesson) المشتركة بين الدروس والكتب */
export function useTopics() {
  const { rows, refresh } = useApiRows<{ id: string; name: LocalizedText }>('/api/categories?type=lesson');
  const topics: TopicOption[] = rows.map((r) => ({ id: r.id, name: r.name?.ar ?? '' })).filter((r) => r.name);
  return { topics, refresh };
}

export async function createTopic(name: string): Promise<string | null> {
  try {
    const res = await fetch('/api/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: { ar: name.trim() }, type: 'lesson' }),
    });
    const json = await res.json();
    return json?.success ? (json.data?.id as string) : null;
  } catch {
    return null;
  }
}

/** طلب كتابة موحّد: يرجع { ok, error } برسالة عربية من الخادم */
export async function sendJson(url: string, method: 'POST' | 'PUT' | 'DELETE', body?: unknown): Promise<{ ok: boolean; error?: string; data?: unknown }> {
  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.success) return { ok: false, error: json?.error ?? 'تعذّر تنفيذ العملية' };
    return { ok: true, data: json.data };
  } catch {
    return { ok: false, error: 'تعذّر الاتصال بالخادم' };
  }
}
