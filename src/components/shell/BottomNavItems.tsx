'use client';

import { Beaker, Factory, FlaskConical, LayoutDashboard, ShoppingCart } from 'lucide-react';
import React from 'react';

export interface BottomNavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  match: string;
}

/**
 * مصدر واحد لقائمة التنقل السفلي (المسارات/الأيقونات/التسميات).
 * المسارات تُبنى من basePath القسم تمامًا كما كانت تُبنى داخل BottomNav.
 */
export function buildBottomNavItems(base: string): BottomNavItem[] {
  const homeHref = '/';
  return [
    { label: 'الرئيسية', href: homeHref, icon: <LayoutDashboard size={22} />, match: homeHref },
    { label: 'المواد الخام', href: `${base}/raw-materials`, icon: <FlaskConical size={22} />, match: `${base}/raw-materials` },
    { label: 'التركيبات', href: `${base}/formulas`, icon: <Beaker size={22} />, match: `${base}/formulas` },
    { label: 'التصنيع', href: `${base}/production`, icon: <Factory size={22} />, match: `${base}/production` },
    { label: 'المبيعات', href: `${base}/sales`, icon: <ShoppingCart size={22} />, match: `${base}/sales` },
  ];
}

/** منطق التنشيط نفسه المستخدم في BottomNav — دون تغيير في السلوك. */
export function isBottomNavItemActive(match: string, pathname: string): boolean {
  if (match === '/') return pathname === '/';
  return pathname === match || pathname.startsWith(`${match}/`);
}
