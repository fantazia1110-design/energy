'use client';

import { useEffect, useState } from 'react';
import { requirementFor } from '@/lib/permission-routes';

interface PermissionState {
  loaded: boolean;
  enforced: boolean;
  all: boolean;
  permissions: Set<string>;
}

const INITIAL: PermissionState = { loaded: false, enforced: false, all: true, permissions: new Set() };
let shared: Promise<PermissionState> | null = null;

function load(): Promise<PermissionState> {
  if (!shared) {
    shared = fetch('/api/auth/session', { cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok) return { loaded: true, enforced: false, all: true, permissions: new Set<string>() };
        const j = (await r.json()) as { data?: { enforced?: boolean; permissions?: string[] } };
        const list = j.data?.permissions ?? [];
        return { loaded: true, enforced: !!j.data?.enforced, all: list.includes('*'), permissions: new Set(list) };
      })
      .catch(() => ({ loaded: true, enforced: false, all: true, permissions: new Set<string>() }));
  }
  return shared;
}

/** صلاحيات المستخدم الحالي للواجهة. لو الفرض مغلق أو المستخدم مدير أو لا جلسة: كل شيء ظاهر. */
export function usePermissions() {
  const [state, setState] = useState<PermissionState>(INITIAL);
  useEffect(() => {
    let alive = true;
    void load().then((s) => {
      if (alive) setState(s);
    });
    return () => {
      alive = false;
    };
  }, []);
  const canOpen = (href: string): boolean => {
    if (!state.loaded || !state.enforced || state.all) return true;
    const need = requirementFor(href, 'GET');
    return !need || need.anyOf.some((p) => state.permissions.has(p));
  };
  /** صلاحية محددة (مثل academy:edit) لإظهار/إخفاء أزرار الإجراءات */
  const can = (permission: string): boolean => {
    if (!state.loaded || !state.enforced || state.all) return true;
    return state.permissions.has(permission);
  };
  return { ...state, canOpen, can };
}
