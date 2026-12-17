'use client';

import { Beaker, ChevronDown, ChevronRight, Home, LayoutDashboard } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import React, { useEffect, useRef, useState } from 'react';
import { Brand } from './Brand';
import { MobileSidebarToggle } from './MobileSidebarToggle';
import { SidebarCollapseButton } from './SidebarCollapseButton';
import { SidebarLogoutButton } from './SidebarLogoutButton';
import { buildSectionNav } from '@/config/navigation';
import { useNavigationIntent } from '@/lib/use-navigation-intent';
import { usePermissions } from '@/lib/use-permissions';
import { SECTIONS, MODULE_COLORS } from '@/config/sections';
import { Button } from '@/design/primitives/Button';
import type { SectionId } from '@/config/sections';
import { CONTROL_EVENT, policyBool } from '@/design/system/control/policy';

/**
 * القائمة الجانبية الموحدة للأقسام الثلاثة
 * - موحدة: تعريف واحد (src/config/navigation.ts) يحكم العناصر والترتيب والألوان في كل الأقسام
 * - منفصلة: كل قسم يستعرض روابطه الخاصة فقط داخل نطاقه (/detergents/raw-materials ... إلخ)
 * - نزلة: كل عنصر له قائمة نزلة تحته، لو فيه عناصر فرعية ليه
 */
export default function SectionSidebar({ sectionId }: { sectionId: SectionId }) {
  const pathname = usePathname();
  const router = useRouter();
  const navigationIntent = useNavigationIntent();
  const searchParams = useSearchParams();
  const [isOpen, setIsOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  /* «طي القائمة الجانبية» من التحكم المركزي — يتزامن مع أي تغيير هناك،
     ولا يلمس الحالة اليدوية للمستخدم إلا لما قيمة المحرك تتغيّر فعلًا. */
  const appliedCollapsed = useRef<boolean | null>(null);
  useEffect(() => {
    const sync = () => {
      const next = policyBool('layout', 'sidebarCollapsed', false);
      if (appliedCollapsed.current === next) return;
      appliedCollapsed.current = next;
      setCollapsed(next);
    };
    const timer = window.setTimeout(sync, 0);
    window.addEventListener(CONTROL_EVENT, sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(CONTROL_EVENT, sync);
    };
  }, []);
  /** العناصر المفتوحة نزولها — والمفتوح تلقائياً لو فيه وجه نشط جواه */
  const [openKeys, setOpenKeys] = useState<Record<string, boolean>>({});

  const section = SECTIONS[sectionId];
  const { canOpen } = usePermissions();
  /** الوضع المحاسبي: عنصر «الحسابات» بيظهر بس في الوضع المحاسبي — الافتراضي مبسط */
  const [accountingMode, setAccountingMode] = useState<'simple' | 'full'>('simple');
  useEffect(() => {
    let alive = true;
    fetch('/api/settings?key=accounting_mode', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j: { values?: Record<string, unknown> }) => {
        if (alive) setAccountingMode(j?.values?.accounting_mode === 'full' ? 'full' : 'simple');
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const navItems = buildSectionNav(sectionId)
    .filter((i) => canOpen(i.href))
    .filter((i) => accountingMode === 'full' || i.key !== 'accounting');
  const sectionIconCount = navItems.filter((i) => i.scope === 'section').length;
  const SectionIcon = section.icon;

  /** العنوان الحالي كامل بالمسار والاستعلام — عشان الوجوه اللي فيها ?view= تتظبط */
  const here = searchParams?.get('view') ? `${pathname}?view=${searchParams.get('view')}` : pathname;

  const isActive = (href: string) => {
    if (href === section.basePath) return pathname === href;
    if (pathname === href) return true;
    // نشِط إذا كنا داخل صفحة فرعية من نفس النطاق (مثال: /detergents/raw-materials/new)
    const rest = pathname.startsWith(href + '/') ? pathname.slice(href.length) : null;
    if (!rest) return false;
    // لا يسرق تنشيط العنصر من عنصر آخر أقصر مساراً (/formulas مقابل /formula-lab)
    const siblings = navItems.map((i) => i.href);
    return !siblings.some((other) => other !== href && other.startsWith(href) && rest.startsWith(other.slice(href.length)));
  };

  /** مطابقة دقيقة للوجوه الفرعية — بتشمل ?view= */
  const isSubActive = (href: string) => here === href;

  const toggleKey = (key: string) => setOpenKeys((v) => ({ ...v, [key]: !v[key] }));
  const seenNavGroups = new Set<string>();

  return (
    <>
      {/* زر فتح القائمة للموبايل */}
      <MobileSidebarToggle
        isOpen={isOpen}
        onToggle={() => setIsOpen(!isOpen)}
        onClose={() => setIsOpen(false)}
      />

      <aside
        className={`sidebar ${isOpen ? 'open' : ''} ${collapsed ? 'collapsed' : ''} ssb-auto-1`}
        
       style={{ ['--ssb-dyn-1' as string]: isOpen ? 'translateX(0)' : undefined, ['--ssb-dyn-2' as string]: collapsed ? 'var(--px-72)' : undefined, ['--section-color' as string]: section.color, ['--section-color-light' as string]: section.colorLight, ['--section-color-border' as string]: section.color + '26' }}>
        {/* الهيدر: الشعار وشارة القسم */}
        <Brand
          linkClassName="sidebar-brand"
          markClassName="sidebar-brand-mark"
          markStyle={{ flexShrink: 0 }}
          mark={<Beaker className="text-white" size={28} />}
          showCopy={!collapsed}
          copyClassName="sidebar-brand-copy"
          titleClassName="sidebar-brand-name"
          subtitleClassName="sidebar-brand-subtitle"
          lang="en"
          subtitle="Formula & Factory"
        >
          {!collapsed && (
            <div
              key={section.id}
              className="sidebar-section-badge"
            >
              <SectionIcon size={16} />
              <span>قسم {section.name}</span>
            </div>
          )}
        </Brand>

        {/* زر الطي — سهم بلون القسم */}
        <SidebarCollapseButton
          collapsed={collapsed}
          onToggle={() => setCollapsed(!collapsed)}
          className={`sidebar-collapse ${collapsed ? 'is-collapsed' : ''}`}
          labels={{ expand: 'توسيع القائمة', collapse: 'طي القائمة', visible: 'طي القائمة' }}
          iconSize={18}
          iconClassName="sidebar-collapse-icon"
          labelClassName="sidebar-collapse-label"
          wrapperClassName="sidebar-collapse-wrap"
          wrapperStyle={{ padding: '0.85rem 0.85rem 0.35rem', display: 'flex', justifyContent: collapsed ? 'center' : 'stretch' }}
        />

        {/* الصفحة الرئيسية ولوحة التحكم — جزء من نفس قائمة الأقسام */}
        <nav className="sidebar-nav" aria-label={`أقسام ${section.name}`}>
          {!collapsed && <div className="nav-group-heading" aria-hidden="true"><span>الوصول السريع</span></div>}
          <div className="nav-row-pair ssb-auto-2"  style={{ ['--ssb-dyn-3' as string]: collapsed ? 0 : 2 }}>
            <Button
              bare
              type="button"
              className={`nav-item nav-flat w-full dsr-chip ${pathname === '/' ? 'active' : ''} ssb-auto-3`}
              onClick={() => { setIsOpen(false); router.push('/'); }}
              {...navigationIntent('/')}
              title={collapsed ? 'الصفحة الرئيسية' : undefined}
             style={{ ['--ssb-dyn-4' as string]: collapsed ? 'center' : 'flex-start', ['--ssb-dyn-5' as string]: collapsed ? 'var(--rem-0-85)' : 'var(--rem-0-8) var(--rem-1)', ['--ssb-dyn-6' as string]: collapsed ? '0' : 'var(--rem-0-9)', ['--ssb-dyn-7' as string]: collapsed ? undefined : 'var(--rem-0-92)' }}>
              <span className={`nav-item-icon text-[color:var(--c-slate-600)] ssb-auto-4`}  style={{ ['--ssb-dyn-8' as string]: collapsed ? '0' : undefined }}><Home size={18} /></span>
              {!collapsed && <span className="w-full">الصفحة الرئيسية</span>}
            </Button>
          </div>
          <div className="nav-row-pair ssb-auto-2"  style={{ ['--ssb-dyn-3' as string]: collapsed ? 0 : 2 }}>
            <Button
              bare
              type="button"
              className={`nav-item nav-flat w-full dsr-chip ${isActive(section.basePath) ? 'active' : ''} ssb-auto-3`}
              onClick={() => { setIsOpen(false); router.push(section.basePath); }}
              {...navigationIntent(section.basePath)}
              title={collapsed ? `لوحة تحكم ${section.name}` : undefined}
             style={{ ['--ssb-dyn-4' as string]: collapsed ? 'center' : 'flex-start', ['--ssb-dyn-5' as string]: collapsed ? 'var(--rem-0-85)' : 'var(--rem-0-8) var(--rem-1)', ['--ssb-dyn-6' as string]: collapsed ? '0' : 'var(--rem-0-9)', ['--ssb-dyn-7' as string]: collapsed ? undefined : 'var(--rem-0-92)' }}>
              <span className={`nav-item-icon ssb-auto-5`}  style={{ ['--ssb-dyn-9' as string]: section.color, ['--ssb-dyn-8' as string]: collapsed ? '0' : undefined }}><LayoutDashboard size={18} /></span>
              {!collapsed && <span className="w-full">لوحة التحكم</span>}
            </Button>
          </div>
          {navItems.map((item, index) => {
            const Icon = item.icon;
            const kids = item.children ?? [];
            const hasKids = kids.length > 0;
            const kidActive = hasKids && kids.some((c) => isSubActive(c.href));
            const active = isActive(item.href) || kidActive || (item.key === 'academy' && pathname.startsWith(`${section.basePath}/books`));
            const open = hasKids && !collapsed && (openKeys[item.key] ?? Boolean(kidActive));
            const showGroupHeading = Boolean(item.group && !collapsed && !seenNavGroups.has(item.group));
            if (item.group) seenNavGroups.add(item.group);
            return (
              <React.Fragment key={item.key}>
                {showGroupHeading && (
                  <div className="nav-group-heading" aria-hidden="true"><span>{item.group}</span></div>
                )}
                {/* العنصر + زر النزلة جنبه */}
                <div className="nav-row-pair ssb-auto-2"  style={{ ['--ssb-dyn-3' as string]: collapsed ? 0 : 2 }}>
                  <Link
                    href={item.href}
                    {...navigationIntent(item.href)}
                    className={`nav-item ${active ? 'active' : ''}`}
                    onClick={() => setIsOpen(false)}
                    style={{
                      justifyContent: collapsed ? 'center' : 'flex-start',
                      padding: collapsed ? 'var(--rem-0-85)' : 'var(--rem-0-8) var(--rem-1)',
                      gap: collapsed ? '0' : 'var(--rem-0-9)',
                      fontSize: collapsed ? undefined : 'var(--rem-0-92)',
                      opacity: item.scope === 'global' && !collapsed ? 0.92 : undefined,
                      flex: hasKids && !collapsed ? '1 1 auto' : undefined,
                      minWidth: 0,
                      /* لون الوحدة: تُقرأ منه حدود العنصر وأيقونته
                         وخلفيته عند الوقوف. colorClass في navigation.ts
                         يعطي لون الأيقونة، وهذا يعطي لون العنصر كله. */
                      ['--nav-c' as string]: MODULE_COLORS[item.module]?.main,
                    }}
                    title={collapsed ? item.label : undefined}
                  >
                    <span
                      className={`nav-item-icon ${active ? 'text-[var(--primary)]' : item.colorClass} ssb-auto-4`}
                      
                     style={{ ['--ssb-dyn-8' as string]: collapsed ? '0' : undefined }}>
                      <Icon size={20} />
                    </span>
                    {!collapsed && <span className="w-full">{item.label}</span>}
                  </Link>

                  {/* زر النزلة — جزء من العنصر مش مربع طائر جنبه */}
                  {hasKids && !collapsed && (
                    <Button
                      bare
                      type="button"
                      onClick={() => toggleKey(item.key)}
                      ariaExpanded={open}
                      ariaLabel={open ? `طي قائمة ${item.label}` : `إظهار قائمة ${item.label}`}
                      title={open ? `طي قائمة ${item.label}` : `إظهار قائمة ${item.label}`}
                      className={`nav-caret ${open ? 'is-open' : ''} ${active ? 'on-active' : ''}`}
                    >
                      <ChevronDown
                        size={18}
                        strokeWidth={2.8}
                        className="nav-caret-icon"
                      />
                    </Button>
                  )}
                </div>

                {/* القائمة النزلة */}
                {open && hasKids && (
                  <div
                    className="nav-sub ssb-auto-6"
                    
                   style={{ ['--ssb-dyn-12' as string]: 'var(--px-2) solid var(--section-color-border)', ['--ssb-dyn-13' as string]: 'navSubIn var(--ds-t-0p2) var(--ds-ease-default) both' }}>
                    {kids.map((c) => {
                      const CIcon = c.icon ?? ChevronRight;
                      const cActive = isSubActive(c.href);
                      return (
                        <Link
                          key={c.key}
                          href={c.href}
                          {...navigationIntent(c.href)}
                          onClick={() => setIsOpen(false)}
                          title={c.label}
                          className={`nav-sub-item ${cActive ? 'active' : ''} ssb-auto-7`}
                          
                        >
                          <span  className="ssb-auto-8">
                            <CIcon size={15} strokeWidth={2.6} />
                          </span>
                          <span  className="ssb-auto-9">
                            {c.label}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </React.Fragment>
            );
          })}
          {!collapsed && <div className="nav-group-heading" aria-hidden="true"><span>إنهاء الجلسة</span></div>}
          <div className="nav-row-pair ssb-auto-2"  style={{ ['--ssb-dyn-3' as string]: collapsed ? 0 : 2 }}>
            <SidebarLogoutButton
              collapsed={collapsed}
              type="button"
              
              iconWrapperStyle={{
                margin: collapsed ? '0' : undefined,
                display: 'inline-flex',
                flexShrink: 0,
                ['--nav-c' as string]: 'var(--ssb-red-600)',
              }}
             className="ssb-auto-10" style={{ ['--ssb-dyn-4' as string]: collapsed ? 'center' : 'flex-start', ['--ssb-dyn-14' as string]: collapsed ? 'var(--rem-0-9)' : 'var(--rem-0-85) var(--rem-1-1)', ['--ssb-dyn-15' as string]: collapsed ? '0' : 'var(--rem-1)' }} />
          </div>
        </nav>
      </aside>

      <style>{`
        /* هندسة القائمة الجانبية وهامش المحتوى مصدرهما الوحيد:
           src/app/responsive-system.css — لا تُضاف قواعد margin هنا. */
        @keyframes navSubIn {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: none; }
        }
      `}</style>
    </>
  );
}
