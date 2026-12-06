'use client';

import { useCallback, useEffect, useState } from 'react';
import type { SectionId } from '@/config/sections';

export interface ExpenseCategoryOption {
  id: string;
  name: string;
  /** مفتاح أيقونة lucide كما هو مخزن في الإعدادات (اختياري) */
  iconKey: string | null;
  color: string | null;
}

/** تصنيفات المصروفات من الإعدادات (جدول categories، النوع expense) — لا قوائم مكتوبة في الصفحات. */
export function useExpenseCategories(sectionId?: SectionId): {
  categories: ExpenseCategoryOption[];
  loading: boolean;
} {
  const [categories, setCategories] = useState<ExpenseCategoryOption[]>([]);
  const [loading, setLoading] = useState(true);

  const apply = useCallback((rows: ExpenseCategoryOption[] | null) => {
    if (rows) setCategories(rows);
    setLoading(false);
  }, []);

  useEffect(() => {
    let alive = true;
    const qs = `type=expense${sectionId ? `&section=${sectionId}` : ''}`;
    fetch(`/api/categories?${qs}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { success?: boolean; data?: Array<Record<string, unknown>> } | null) => {
        if (!alive) return;
        if (!json?.success || !Array.isArray(json.data)) return apply(null);
        const rows = json.data
          .map((c) => ({
            id: String(c.id),
            name: String((c.name as { ar?: string } | null)?.ar ?? ''),
            iconKey: typeof c.icon === 'string' ? c.icon : null,
            color: typeof c.color === 'string' ? c.color : null,
            sortOrder: typeof c.sortOrder === 'number' ? c.sortOrder : 0,
          }))
          .filter((c) => c.name)
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map(({ sortOrder: _s, ...rest }) => rest);
        apply(rows);
      })
      .catch(() => alive && apply(null));
    return () => {
      alive = false;
    };
  }, [sectionId, apply]);

  return { categories, loading };
}
