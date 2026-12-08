'use client';

import React from 'react';
import PageHeader from '@/components/shell/PageHeader';
import { PAGE_SETTINGS, type PageId } from '@/config/page-settings';

/**
 * إطار الصفحة الموحّد للشاشات المُدارة من `config/page-settings.ts`.
 *
 * صغير بقصد: يملك **الإطار والهيدر فقط** (حاوية الصفحة + عنوان/وصف/أيقونة من المصدر
 * المركزي) ويترك الجسم كما هو في شاشته. حالات التحميل/الخطأ/الفراغ تظل من
 * `LoadingState`/`ErrorState`/`PanelMessage` — فلا شروط ولا استثناءات هنا.
 *
 * الشاشات ذات السلوك الخاص لا تستخدمه: تبقى مخصّصة بهيدرها.
 */
export default function PageRenderer({
  page,
  actions,
  subtitle,
  children,
}: {
  page: PageId;
  /** أزرار/أدوات الهيدر كما تكتبها الشاشة */
  actions?: React.ReactNode;
  /** وصف متغيّر بالبيانات — لو فاضي يُستخدم وصف الإعدادات */
  subtitle?: string;
  children: React.ReactNode;
}) {
  const setting = PAGE_SETTINGS[page];
  const Icon = setting.icon;
  return (
    <div className="p-4 md:p-6" dir="rtl">
      <PageHeader icon={<Icon />} title={setting.title} subtitle={subtitle ?? setting.subtitle} actions={actions} />
      {children}
    </div>
  );
}
