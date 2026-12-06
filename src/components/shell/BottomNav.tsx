'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React from 'react';
import { Menu } from "lucide-react";
import { buildBottomNavItems, isBottomNavItemActive } from './BottomNavItems';
import { getSectionFromPathname } from '@/config/sections';
import { Button } from '@/design/primitives/Button';

/**
 * BottomNav — تنقّل سفلي للهواتف فقط (max-width: 767px عبر CSS).
 * روابط موجودة فعليًا فقط — لا مسارات وهمية ولا تغيير صلاحيات.
 * زر "القائمة" يفتح نفس Drawer الجانبي الموجود (يُفعّل زر .sidebar-toggle).
 */
export default function BottomNav() {
  const pathname = usePathname();
  const section = getSectionFromPathname(pathname);
  const base = section ? section.basePath : '/detergents';

  const items = buildBottomNavItems(base);

  const isActive = (href: string) => isBottomNavItemActive(href, pathname);

  const openDrawer = () => {
    const toggle = document.querySelector<HTMLButtonElement>('.sidebar-toggle');
    if (toggle) toggle.click();
  };

  return (
    <nav className="bottom-nav" aria-label="التنقل السريع">
      {items.map((item) => (
        <Link
          key={item.label}
          href={item.href}
          className={isActive(item.match) ? 'active' : undefined}
          aria-current={isActive(item.match) ? 'page' : undefined}
        >
          {item.icon}
          <span>{item.label}</span>
        </Link>
      ))}
      <Button bare type="button" onClick={openDrawer} ariaLabel="فتح القائمة الكاملة">
        <Menu size={22} />
        <span>القائمة</span>
      </Button>
    </nav>
  );
}
