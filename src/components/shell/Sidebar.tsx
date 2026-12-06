'use client';

import { Beaker, Droplets, Flower2, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useState } from 'react';
import { Brand } from './Brand';
import { MobileSidebarToggle } from './MobileSidebarToggle';
import { SidebarCollapseButton } from './SidebarCollapseButton';
import { SidebarLogoutButton } from './SidebarLogoutButton';
import { getSectionFromPathname, SECTIONS } from '@/config/sections';
import { SBR_COLORS } from '@/design/sbr-palette';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  color: string;
}

const navItems: NavItem[] = [
  { label: 'المنظفات', href: '/detergents', icon: <Droplets size={20} />, color: 'text-[color:var(--c-blue-500)]' },
  { label: 'مستحضرات التجميل', href: '/cosmetics', icon: <Sparkles size={20} />, color: 'text-[color:var(--c-violet-500)]' },
  { label: 'العطور', href: '/perfumes', icon: <Flower2 size={20} />, color: 'text-[color:var(--c-amber-500)]' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const section = getSectionFromPathname(pathname);
  const pricingTheme = pathname.includes('/formula-lab') ? SECTIONS.perfumes : null;
  const secColor = section?.color || pricingTheme?.color || SBR_COLORS.violet600;
  const secColorLight = section?.colorLight || pricingTheme?.colorLight || SBR_COLORS.violet500;

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* زر فتح القائمة للموبايل — داخل ارتفاع الشريط العلوي حتى لا يتداخل معه */}
      <MobileSidebarToggle
        isOpen={isOpen}
        onToggle={() => setIsOpen(!isOpen)}
        onClose={() => setIsOpen(false)}
      />

      {/* القائمة الجانبية */}
      <aside
        className={`sidebar ${isOpen ? 'open' : ''} ${collapsed ? 'collapsed' : ''} sbr-auto-1`}
        
       style={{ ['--sbr-dyn-1' as string]: isOpen ? 'translateX(0)' : undefined, ['--section-color' as string]: secColor, ['--section-color-light' as string]: secColorLight, ['--section-color-soft' as string]: secColor + '1f', ['--section-color-softer' as string]: secColor + '10', ['--section-color-border' as string]: secColor + '26' }}>
        {/* الشعار */}
        <Brand
          linkClassName="flex items-center gap-3"
          markClassName="w-12 h-12 dsr-control bg-white/20 flex items-center justify-center backdrop-blur"
          mark={<Beaker className="text-white" size={28} />}
          titleClassName="text-xl font-extrabold text-white"
          subtitleClassName="text-xs text-white/80 font-semibold"
          lang="en"
        />

        <SidebarCollapseButton
          collapsed={collapsed}
          onToggle={() => setCollapsed(!collapsed)}
          className={`nav-collapse ${collapsed ? 'is-collapsed' : ''} sbr-auto-2`}
          
          labels={{ expand: 'توسيع القائمة', collapse: 'طي القائمة', visible: 'قفل' }}
          wrapperStyle={{ padding: '0.6rem 0.85rem', display: 'flex', justifyContent: collapsed ? 'center' : 'flex-end' }}
         style={{ ['--sbr-dyn-2' as string]: collapsed ? 'var(--sdb-white-60)' : `linear-gradient(135deg, var(--sdb-white-92), ${secColor}10)`, ['--sbr-dyn-3' as string]: `var(--px-1-5) solid ${secColor}33`, ['--sbr-dyn-4' as string]: secColor, ['--sbr-dyn-5' as string]: collapsed ? '0 var(--rem-0-65)' : '0 var(--rem-1-05) 0 var(--rem-0-8)' }} />

        {/* القائمة */}
        <nav className="sidebar-nav">
          {navItems.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-item ${isActive(item.href) ? 'active' : ''} sbr-auto-3`}
              data-nav-key={item.href === '/formula-lab' ? 'formula-lab' : undefined}
              onClick={() => setIsOpen(false)}
              
              title={collapsed ? item.label : undefined}
             style={{ ['--sbr-dyn-6' as string]: collapsed ? 'center' : 'flex-start', ['--sbr-dyn-7' as string]: collapsed ? 'var(--rem-0-85)' : 'var(--rem-0-8) var(--rem-1)', ['--sbr-dyn-8' as string]: collapsed ? '0' : 'var(--rem-0-9)', ['--sbr-dyn-9' as string]: collapsed ? undefined : 'var(--rem-0-92)' }}>
              <span
                className={`nav-item-icon ${isActive(item.href) ? 'text-[var(--primary)]' : item.color} sbr-auto-4`}
                
               style={{ ['--sbr-dyn-10' as string]: collapsed ? '0' : undefined }}>
                {item.icon}
              </span>
              {!collapsed && <span>{item.label}</span>}
            </Link>
          ))}
        </nav>

        {/* تسجيل الخروج — زر الوضع الليلي أصبح في الشريط العلوي */}
        <div className="sidebar-footer">
          <SidebarLogoutButton
            collapsed={collapsed}
            
            iconWrapperStyle={{ display: 'inline-flex', flexShrink: 0, ['--nav-c' as string]: 'var(--sdb-red-600)' }}
           className="sbr-auto-5" style={{ ['--sbr-dyn-6' as string]: collapsed ? 'center' : 'flex-start', ['--sbr-dyn-11' as string]: collapsed ? 'var(--rem-0-9)' : 'var(--rem-0-85) var(--rem-1-1)', ['--sbr-dyn-12' as string]: collapsed ? '0' : 'var(--rem-1)', ['--sbr-dyn-13' as string]: 'var(--sdb-red-600)', ['--sbr-dyn-14' as string]: 'var(--px-2) solid var(--sdb-red-200)', ['--sbr-dyn-15' as string]: 'var(--sdb-white-95)' }} />
        </div>
      </aside>
    </>
  );
}
