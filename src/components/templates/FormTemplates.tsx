'use client';
import React from 'react';
import PageHeader from '@/components/shell/PageHeader';

/**
 * ============================================================================
 * القالب الرئيسي الموحّد لكل شاشات البرنامج (StandardTemplate)
 * ----------------------------------------------------------------------------
 * نفس نظام صفحة «إضافة مورد جديد» / «إضافة مادة خام»:
 * PageHeader بأيقونة متدرّجة بلون القسم (--sc) + عنوان + وصف + أزرار
 * (back link قبل أي أزرار أخرى) — لا يوجد زر رجوع في نهاية الصفحة.
 *
 * «الفرق في اللون فقط»: كل قسم يأخذ --sc تلقائيًا من [data-section] أو
 * بتمرير color/colorLight صراحةً. لا تضف هيدرز زخرفية مكررة في الصفحات.
 * ============================================================================
 */
export function StandardTemplate({
  title,
  subtitle,
  icon,
  color,
  colorLight,
  actions,
  children,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  /** لون صريح — وبدونه يأخذ --sc من القسم تلقائيًا */
  color?: string;
  colorLight?: string;
  /** أزرار الهيدر: ضع «رجوع للقائمة» أولًا (نفس زر المورد/المادة الخام) */
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <PageHeader icon={icon} title={title} subtitle={subtitle} color={color} colorLight={colorLight} actions={actions} />
      {children}
    </div>
  );
}

export default StandardTemplate;
