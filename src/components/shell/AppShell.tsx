'use client';

import { pickOnColor } from './colors';
import Sidebar from './Sidebar';
import SectionSidebar from './SectionSidebar';
import ScrollButtons from './ScrollButtons';
import SmoothScroll from './SmoothScroll';
import BottomNav from './BottomNav';
import {
  FALLBACK_SECTION_COLOR,
  getSectionFromPathname,
  moduleCssVars,
  moduleKeyFromPathname,
  sectionCssVars,
  sectionModuleVars,
} from '@/config/sections';
import { usePathname } from 'next/navigation';
import React, { Suspense, useEffect, useMemo } from 'react';
import TemplatesSidebar from './TemplatesSidebar';
import { useDesign } from '@/components/providers/DesignProvider';
import { useControl } from '@/design/control/ControlProvider';
import { getSectionTheme, sectionIdFromPathname } from '@/design/system/control/sections';

/**
 * غلاف التطبيق - يبدّل القائمة الجانبية تلقائياً حسب المسار:
 * - الصفحة الرئيسية / : بدون سايدبار
 * - الأقسام /detergents /cosmetics /perfumes وما بداخلها : القائمة الموحدة المنفصلة لكل قسم
 * - باقي الصفحات العامة (dashboard, academy, books, settings...) : السايدبار العام
 */
/* exported as before — implementation now lives in the single shell source */
export { pickOnColor };

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLanding = pathname === '/';
  /* صفحة الدخول بلا غلاف: لا قائمة جانبية ولا تنقّل سفلي ولا أزرار عائمة */
  const isAuthPage = pathname === '/login' || pathname === '/platform/login';
  const isTemplates = pathname === '/templates';
  /* مستندات الطباعة بلا غلاف: لا قائمة جانبية ولا تنقّل سفلي حول الورقة أو داخلها */
  const isPrint = pathname.startsWith('/print/');
  const section = getSectionFromPathname(pathname);
  const design = useDesign();
  const { policy } = useControl();

  /* ألوان الصفحة على مستوى التطبيق كله. كل القيم من المصدر الموحد
     src/config/sections.ts — لا تُكتب هنا أي قيمة لون.

     · --section-color* → لون القسم (غلاف القائمة + لوحة القسم)
     · --sc*            → لون الوحدة (ألوان أزرار وبطاقات الصفحة)

     القاعدة: لون صفحة الوحدة = لون أيقونتها في القائمة الجانبية.
     وكلاهما يقرأ من MODULE_COLORS، فلا يمكن أن يختلفا.

     نكتبها على <html> أيضاً لأن الـportal (الإشعارات) يقع على
     document.body خارج الحاوية. */
  /* ── هوية القسم الكاملة (17 قسمًا) — مصدرها الواحد control/sections.ts ──
     تُكتب كمتغيرات CSS على <html> و<div> الحاوية، فيأخذ كل عنصر في الصفحة
     لون القسم (`--sc*`): الهيدر والأزرار والإحصائيات والنوافذ والقوائم.
     الخلفيات مسطّحة — لا تدرّجات ولا هالات ولا شبكة نقطية. */
  const sectionTheme = useMemo(() => {
    const worldId = pathname.split('/').filter(Boolean)[0] ?? '';
    const base = getSectionTheme(sectionIdFromPathname(pathname), worldId);
    const overrides: Record<string, string> = {
      detergents: 'deptColorDetergents',
      cosmetics: 'deptColorCosmetics',
      perfumes: 'deptColorPerfumes',
      inventory: 'deptColorInventory',
      manufacturing: 'deptColorManufacturing',
      accounting: 'deptColorAccounting',
    };
    const key = overrides[base.id];
    const cell = key ? policy.theme?.[key] : undefined;
    const accent = cell?.enabled !== false && typeof cell?.value === 'string' ? (cell.value as string) : base.accent;
    return { ...base, accent: accent || base.accent };
  }, [pathname, policy.theme]);

  const vars = useMemo(() => {
    const moduleKey = moduleKeyFromPathname(pathname);
    const designMod = moduleKey ? design.active.modules[moduleKey] : undefined;
    const base = sectionCssVars(section);
    const mod = moduleKey ? moduleCssVars(moduleKey) : {};
    const moduleVars = designMod
      ? { '--module-color': designMod.main, '--module-color-light': designMod.light, '--module-color-soft': designMod.soft,
          '--sc': designMod.main, '--sc-light': designMod.light, '--sc-soft': designMod.soft }
      : mod;
    /* لون القسم الفرعي يصبغ الصفحة كلها مركزيًا عبر --sc*. */
    const resolved = { ...base, ...sectionModuleVars(section), ...moduleVars };
    const scOn = pickOnColor(resolved['--sc'] as string);
    return { ...resolved, '--sc-on': scOn };
  }, [section, pathname, design.active]);

  useEffect(() => {
    const root = document.documentElement;
    for (const [key, value] of Object.entries(vars)) {
      root.style.setProperty(key, value);
    }
  }, [vars]);

  const shellModuleKey = moduleKeyFromPathname(pathname);
  const shellSection = shellModuleKey ?? section?.id ?? 'dashboard';
  if (isAuthPage || isPrint) {
    return (
      <div className="min-h-screen" style={vars as React.CSSProperties} data-section={isPrint ? 'print' : 'login'}>
        {children}
      </div>
    );
  }
  if (isLanding) {
    return (
      <div className="min-h-screen" style={vars as React.CSSProperties} data-section="dashboard">
        {children}
        <SmoothScroll />
        <ScrollButtons />
      </div>
    );
  }
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      {/* اللون يُكتب هنا أيضاً (inline) لا في useEffect فقط، حتى
          يظهر صحيحاً من أول إطار مرسوم بلا وميض. */}
      {/* حاوية مساحة العمل: محرك مقاسات الكمبيوتر يضبط أبعادها في وضع النافذة.
          في وضع ملء الشاشة تبقى بلا قيود (المساحة المتاحة كاملة). */}
      <div
        id="bravo-workspace"
        className="min-h-screen app-shell ash-auto-1"
        
        data-section={shellSection}
        data-sc-on={(vars)['--sc-on'] as string}
       style={{ ...(vars as React.CSSProperties) }}>
        {isTemplates ? (
          /* في صفحة التمبليت القائمة تتحوّل لمبدّل أقسام البرنامج */
          <Suspense fallback={null}>
            <TemplatesSidebar />
          </Suspense>
        ) : section ? (
          <SectionSidebar key={section.id} sectionId={section.id} />
        ) : (
          <Sidebar />
        )}
        <main className="main-content">
          {children}
        </main>
        <SmoothScroll />
        <BottomNav />
        <ScrollButtons />
      </div>
    </Suspense>
  );
}
