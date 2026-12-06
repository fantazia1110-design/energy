/**
 * RBAC للمقاعد المالية/المخزنية — أدوات للتفعيل بعد اعتماد المالك.
 * لا تُفرض هنا؛ أي route يفعّل `requireRole` دون قرار منتج سيكسر Electron/بيئات بدون cookie.
 */
import type { NextRequest } from 'next/server';
import { getSessionFromRequest } from '@/lib/auth';

export type Role = 'admin' | 'manager' | 'production_manager' | 'accountant' | 'warehouse_manager' | 'sales_manager' | 'user';

export async function getRequestRole(request: NextRequest): Promise<Role | null> {
  const session = await getSessionFromRequest(request.headers);
  const user = (session as { user?: { role?: string } } | null | undefined)?.user;
  const role = String(user?.role || '').toLowerCase();
  if (['admin', 'manager', 'production_manager', 'accountant', 'warehouse_manager', 'sales_manager'].includes(role)) return role as Role;
  return 'user';
}

const ROLES: Record<string, Role[]> = {
  financial: ['admin', 'manager', 'accountant'],
  inventory: ['admin', 'manager', 'warehouse_manager', 'production_manager'],
  sales: ['admin', 'manager', 'sales_manager', 'accountant'],
  settings: ['admin'],
  users: ['admin'],
};

export function roleAllowed(role: Role | null, area: keyof typeof ROLES): boolean {
  if (!role) return false;
  return ROLES[area]?.includes(role) ?? false;
}
