'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useEffect, useRef } from 'react';
import { Menu } from "lucide-react";
import { buildBottomNavItems, isBottomNavItemActive } from './BottomNavItems';
import { usePermissions } from '@/lib/use-permissions';
import { getSectionFromPathname } from '@/config/sections';
import { Button } from '@/design/primitives/Button';

/**
 * BottomNav — تنقّل سفلي للهواتف فقط (max-width: 767px عبر CSS).
 * روابط موجودة فعليًا فقط — لا مسارات وهمية ولا تغيير صلاحيات.
 * زر "القائمة" يفتح نفس Drawer الجانبي الموجود (يُفعّل زر .sidebar-toggle).
 */
export default function BottomNav() {
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const root = document.documentElement;
    const measure = () => root.style.setProperty('--bottom-nav-occupied-height', `${Math.ceil(nav.getBoundingClientRect().height)}px`);
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    measure();
    return () => { observer.disconnect(); root.style.removeProperty('--bottom-nav-occupied-height'); };
  }, []);
  const pathname = usePathname();
  const section = getSectionFromPathname(pathname);

  const { canOpen } = usePermissions();
  const items = buildBottomNavItems(section?.basePath || '/detergents').filter((item) => canOpen(item.href));

  const isActive = (href: string) => isBottomNavItemActive(href, pathname);

  const openDrawer = () => {
    const toggle = document.querySelector<HTMLButtonElement>('.sidebar-toggle');
    if (toggle) toggle.click();
  };

  return (
    <nav ref={navRef} className="bottom-nav" aria-label="التنقل السريع" style={{ '--section-color': section?.color || 'var(--primary)' } as React.CSSProperties}>
      {items.map((item) => (
        <Link
          key={item.label}
          href={item.href}
          style={{ '--nav-c': item.color } as React.CSSProperties}
          className={isActive(item.match) ? 'active' : undefined}
          aria-current={isActive(item.match) ? 'page' : undefined}
        >
          <span className="bottom-nav-icon" aria-hidden="true">{item.icon}</span>
          <span className="bottom-nav-label">{item.label}</span>
        </Link>
      ))}
      <Button bare type="button" onClick={openDrawer} ariaLabel="فتح القائمة الكاملة">
        <span className="bottom-nav-icon" aria-hidden="true"><Menu size={22} /></span>
        <span className="bottom-nav-label">القائمة</span>
      </Button>
    </nav>
  );
}
