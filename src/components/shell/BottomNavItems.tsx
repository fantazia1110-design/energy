'use client';

import { Home } from 'lucide-react';
import { SECTION_NAV_ITEMS } from '@/config/navigation';
import { MODULE_COLORS } from '@/config/sections';
import React from 'react';

export interface BottomNavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  match: string;
  color?: string;
}

/** اختصارات التشغيل بنفس مسارات وأيقونات القائمة الجانبية. */
export function buildBottomNavItems(base: string): BottomNavItem[] {
  const shortcuts = [
    { key: 'formulas', label: 'التركيبات' },
    { key: 'inventory', label: 'المخزن' },
    { key: 'pos', label: 'الكاشير' },
  ];
  return [
    { label: 'الرئيسية', href: base, icon: <Home size={22} />, match: base },
    ...shortcuts.flatMap(({ key, label }) => {
      const item = SECTION_NAV_ITEMS.find((entry) => entry.key === key);
      if (!item) return [];
      const Icon = item.icon;
      const href = `${base}${item.path}`;
      return [{ label, href, match: href, icon: <Icon size={22} />, color: MODULE_COLORS[item.module]?.main }];
    }),
  ];
}

/** منطق التنشيط نفسه المستخدم في BottomNav — دون تغيير في السلوك. */
export function isBottomNavItemActive(match: string, pathname: string): boolean {
  if (match === '/' || /^\/(detergents|cosmetics|perfumes)$/.test(match)) return pathname === match;
  return pathname === match || pathname.startsWith(`${match}/`);
}
