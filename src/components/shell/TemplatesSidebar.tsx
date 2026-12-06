'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { LayoutGrid, LogOut } from 'lucide-react';
import { Brand } from './Brand';
import { MobileSidebarToggle } from './MobileSidebarToggle';
import { SidebarCollapseButton } from './SidebarCollapseButton';
import { SidebarLogoutButton } from './SidebarLogoutButton';
import { SECTION_TEMPLATES } from '@/config/templates';
import { sectionColor, sectionStyleVars } from '@/config/sections';
import { Button } from '@/design/primitives/Button';

/**
 * القائمة الجانبية في صفحة «معرض القوالب» — مبدّل أقسام البرنامج.
 *
 * نفس مكان وشكل القائمة الأساسية في البرنامج (BRAVO + قفل + footer)،
 * بس محتواها أقسام البرنامج الـ17 عشان تشوف تمبلت كل قسم.
 */
export default function TemplatesSidebar() {
  const router = useRouter();
  const params = useSearchParams();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  /* نفس درج القوائم الأخرى: لازم زر فتح على ≤1024px وإلا تبقى القائمة مخفية بلا سبيل لفتحها */
  const [isOpen, setIsOpen] = useState(false);

  const active = params.get('section') || SECTION_TEMPLATES[0].key;
  /* نفس دالة الألوان اللي بتغذّي <SectionHeader /> — يعني لون القائمة = لون القسم بالظبط */
  const pal = sectionColor(active);
  const sc = pal.sc;
  const scLight = pal.scLight;

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--sc', sc);
    root.style.setProperty('--sc-light', scLight);
    root.style.setProperty('--sc-soft', pal.scSoft);
  }, [sc, scLight, pal.scSoft]);

  const go = (key: string) => {
    router.push(`${pathname}?section=${encodeURIComponent(key)}`, { scroll: false });
  };

  return (
    <>
      <MobileSidebarToggle
        isOpen={isOpen}
        onToggle={() => setIsOpen(!isOpen)}
        onClose={() => setIsOpen(false)}
      />
      <aside
        className={`sidebar tsb ${isOpen ? 'open' : ''} ${collapsed ? 'collapsed' : ''}`}
        style={{
          transform: isOpen ? 'translateX(0)' : undefined,
          ...sectionStyleVars(active),
          /* متغيرات القائمة الأساسية — كلها لون القسم الثابت */
          ['--section-color' as string]: sc,
          ['--section-color-light' as string]: sc,
          ['--section-color-soft' as string]: 'var(--tsb-white-18)',
          ['--section-color-softer' as string]: 'var(--tsb-white-14)',
          ['--section-color-border' as string]: 'var(--tsb-white-28)',
          /* خلفية القائمة كلها = لون القسم الثابت */
          background: sc,
          borderInlineEndColor: 'var(--tsb-white-25)',
          boxShadow: `inset -1px 0 0 var(--tsb-white-18), 0 var(--px-20) var(--px-45) -22px ${sc}`,
        } as React.CSSProperties}
        aria-label="تبديل القسم"
      >
      <Brand
        headerStyle={{
          background: `linear-gradient(135deg, ${sc} 0%, ${sectionColor(active).scLight} 100%)`,
          borderBottom: 'var(--px-1) solid var(--tsb-white-28)',
        }}
        linkClassName="flex items-center gap-3"
        markClassName="w-12 h-12 dsr-control flex items-center justify-center"
        markStyle={{ background: 'var(--tsb-white)', boxShadow: `0 8px 18px -8px ${sc}` }}
        mark={<LayoutGrid size={28}   className="tsb-auto-1" style={{ ['--tsb-dyn-2' as string]: sc }} />}
        title="التمبليت"
        subtitle="قوالب البرنامج"
        titleClassName="text-xl font-extrabold text-white"
        subtitleClassName="text-xs text-white/80 font-semibold"
      />

      <SidebarCollapseButton
        collapsed={collapsed}
        onToggle={() => setCollapsed(!collapsed)}
        className={`nav-collapse ${collapsed ? 'is-collapsed' : ''} tsb-auto-2`}
        
        labels={{ expand: 'افتح القائمة', collapse: 'قفل القائمة', visible: 'قفل' }}
        wrapperStyle={{ padding: '0.6rem 0.85rem', display: 'flex', justifyContent: collapsed ? 'center' : 'flex-end' }}
       style={{ ['--tsb-dyn-3' as string]: collapsed ? 'var(--tsb-white-75)' : 'var(--tsb-white)', ['--tsb-dyn-4' as string]: `var(--px-1-5) solid ${pal.tint(45)}`, ['--tsb-dyn-2' as string]: sc, ['--tsb-dyn-5' as string]: collapsed ? '0 var(--rem-0-65)' : '0 var(--rem-1-05) 0 var(--rem-0-8)' }} />

      <nav className="sidebar-nav">
        {SECTION_TEMPLATES.map((item) => {
          const isActive = item.key === active;
          const Icon = item.icon;
          const isFormulaLab = item.key === 'formula-lab';
          return (
            <Button
              bare
              key={item.key}
              type="button"
              onClick={() => go(item.key)}
              className={`nav-item ${isActive ? 'active' : ''} ${isFormulaLab ? 'formula-lab-item' : ''} tsb-auto-3`}
              ariaCurrent={isActive ? 'true' : undefined}
              title={collapsed ? item.label : undefined}
              
             style={{ ['--tsb-dyn-6' as string]: collapsed ? 'center' : 'flex-start', ['--tsb-dyn-7' as string]: collapsed ? 'var(--rem-0-85)' : 'var(--rem-0-8) var(--rem-1)', ['--tsb-dyn-8' as string]: collapsed ? '0' : 'var(--rem-0-9)', ['--tsb-dyn-9' as string]: collapsed ? undefined : 'var(--rem-0-92)', ['--tsb-dyn-10' as string]: isActive ? 'var(--tsb-white)' : 'var(--tsb-white-16)', ['--tsb-dyn-11' as string]: isActive ? 'var(--tsb-white)' : 'var(--tsb-white-30)', ['--tsb-dyn-12' as string]: isActive ? sc : 'var(--tsb-white)' }}>
              <span
                className="nav-item-icon tsb-auto-4"
                
               style={{ ['--tsb-dyn-13' as string]: collapsed ? '0' : undefined, ['--tsb-dyn-14' as string]: isActive ? sc : 'var(--tsb-white-92)', ...(isFormulaLab ? { background: 'linear-gradient(135deg, var(--tsb-amber-400), var(--tsb-amber-600))', borderRadius: 8, padding: 'var(--px-4)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } : {}) }}>
                <Icon size={20}   className="tsb-auto-5" style={{ ['--tsb-dyn-15' as string]: isFormulaLab ? 'white' : undefined }} />
              </span>
              {!collapsed && <span>{item.label}</span>}
            </Button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <SidebarLogoutButton
          collapsed={collapsed}
          type="button"
          
          icon={<LogOut size={20} />}
          wrappedIcon={false}
          labelClassName="font-bold tsb-logout-label"
         className="tsb-auto-6" style={{ ['--tsb-dyn-6' as string]: collapsed ? 'center' : 'flex-start', ['--tsb-dyn-16' as string]: collapsed ? 'var(--rem-0-9)' : 'var(--rem-0-85) var(--rem-1-1)', ['--tsb-dyn-17' as string]: collapsed ? '0' : 'var(--rem-1)' }} />
      </div>
      </aside>
    </>
  );
}