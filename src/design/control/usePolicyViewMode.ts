'use client';

import { useSyncExternalStore } from 'react';
import { CONTROL_EVENT, policyDefaultViewMode } from '@/design/system/control/policy';

export type ViewMode = 'grid' | 'table';

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CONTROL_EVENT, onChange);
  return () => window.removeEventListener(CONTROL_EVENT, onChange);
}

/**
 * BRAVO — شكل العرض الافتراضي من التحكم المركزي (table_grid.defaultViewMode).
 *
 * • server snapshot = fallback ⇒ صفر اختلاف في الترطيب.
 * • أي تغيير في المحرك ينشر CONTROL_EVENT فيُعاد الحساب فورًا على كل الشاشات.
 * • الشاشة تقدر تتفوق على الافتراضي باختيار المستخدم المحلي (override).
 */
export function usePolicyViewMode(fallback: ViewMode = 'grid'): ViewMode {
  return useSyncExternalStore(
    subscribe,
    () => policyDefaultViewMode(fallback),
    () => fallback,
  );
}
