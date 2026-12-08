'use client';

/**
 * نواة شريط التبويبات — التعريف الوحيد لبنية `.form-tabs` / `.form-tab`
 * (الوسم، دور tablist، السمات، أيقونة، تسمية، وتبديل زر↔رابط).
 *
 * مستخدموها: PageTabs (تبويبات الصفحات) و FormTabs (تبويبات الفورم).
 * الشكل كله من CSS المركزي `.form-tabs` / `.form-tab*` — لا أنماط هنا.
 * أي اختلاف بين النوعين يبقى في مكوّنه: PageTabs يضيف href/dock،
 * وFormTabs يضيف شارة الحالة (form-tab-state) وصنف الاكتمال done.
 */
import React from 'react';
import Link from 'next/link';
import { Button } from '@/design/primitives/Button';

/** حاوية التبويبات: `.form-tabs` + أي أصناف إضافية من المستدعي. */
export function TabBar({
  children,
  className = '',
  ariaLabel,
}: {
  children: React.ReactNode;
  /** أصناف تُضاف بعد `form-tabs` (مثل tabs-purchases / mb-6 / form-tabs-wrap) */
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div className={`form-tabs${className ? ` ${className}` : ''}`} role="tablist" aria-label={ariaLabel}>
      {children}
    </div>
  );
}

/**
 * عنصر تبويب واحد. `icon` يُمرَّر جاهزًا (span.form-tab-icon أو أيقونة مباشرة)
 * عشان يفضل الـDOM لكل مستخدم زي ما هو بالحرف.
 */
export function TabItem({
  active,
  icon,
  label,
  trailing,
  href,
  onClick,
  className,
}: {
  active: boolean;
  icon?: React.ReactNode;
  label: string;
  /** محتوى يلي التسمية (شارة الحالة في تبويبات الفورم) */
  trailing?: React.ReactNode;
  /** لو موجود التاب بيبقى رابط لصفحة تانية بدل تبديل داخلي */
  href?: string;
  onClick?: () => void;
  /** أصناف تُضاف بعد form-tab (مثل done) */
  className?: string;
}) {
  const cls = `form-tab${active ? ' active' : ''}${className ? ` ${className}` : ''}`;
  const inner = (
    <>
      {icon}
      <span className="form-tab-label">{label}</span>
      {trailing}
    </>
  );
  return href ? (
    <Link href={href} role="tab" aria-selected={active} className={cls}>
      {inner}
    </Link>
  ) : (
    <Button bare type="button" role="tab" ariaSelected={active} className={cls} onClick={onClick}>
      {inner}
    </Button>
  );
}
