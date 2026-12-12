'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

/** Warm only the destination the user intends to open, not the whole sidebar.
 * Delay mouse hover to avoid compiling many routes when crossing the menu. */
export function useNavigationIntent() {
  const router = useRouter();
  const pending = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const warmed = useRef(new Map<string, number>());
  const cancel = () => clearTimeout(pending.current);
  useEffect(() => () => clearTimeout(pending.current), []);
  const warm = (href: string) => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (connection?.saveData || connection?.effectiveType === '2g' || connection?.effectiveType === 'slow-2g') return;
    if (Date.now() - (warmed.current.get(href) ?? 0) < 30_000) return;
    if (warmed.current.size > 16) warmed.current.clear();
    warmed.current.set(href, Date.now());
    router.prefetch(href);
  };
  return (href: string) => ({
    onPointerEnter: () => { cancel(); pending.current = setTimeout(() => warm(href), 250); },
    onPointerLeave: cancel,
    onFocus: () => { cancel(); pending.current = setTimeout(() => warm(href), 150); },
    onBlur: cancel,
    onTouchStart: () => warm(href),
  });
}
