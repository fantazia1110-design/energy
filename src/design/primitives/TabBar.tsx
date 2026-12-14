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
    <div data-tabs-template="standard" className={`form-tabs${className ? ` ${className}` : ''}`} role="tablist" aria-label={ariaLabel} onKeyDown={(event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      const target = (event.target as HTMLElement).closest<HTMLElement>('[role="tab"]');
      if (!target) return;
      const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')).filter(item => !item.hasAttribute('disabled'));
      const current = items.indexOf(target);
      if (current < 0 || items.length === 0) return;
      event.preventDefault();
      const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
      const delta = event.key === 'ArrowLeft' ? (rtl ? 1 : -1) : (rtl ? -1 : 1);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (current + delta + items.length) % items.length;
      items[next].focus({ preventScroll: true });
      if (items[next].tagName === 'BUTTON') {
        const label = items[next].getAttribute('aria-label');
        const group = event.currentTarget.getAttribute('aria-label');
        items[next].click();
        // Some workspaces render the tab strip inside the newly active panel.
        // Follow its replacement DOM so arrow navigation never drops focus.
        requestAnimationFrame(() => {
          const replacement = Array.from(document.querySelectorAll<HTMLElement>('[role="tab"][aria-selected="true"]')).find(item =>
            item.getAttribute('aria-label') === label && item.getClientRects().length > 0 && item.closest('[role="tablist"]')?.getAttribute('aria-label') === group
          );
          replacement?.focus({ preventScroll: true });
        });
      }
    }}>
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
  description,
  href,
  onClick,
  className,
}: {
  active: boolean;
  icon?: React.ReactNode;
  label: string;
  /** محتوى يلي التسمية (شارة الحالة في تبويبات الفورم) */
  trailing?: React.ReactNode;
  description?: string;
  /** لو موجود التاب بيبقى رابط لصفحة تانية بدل تبديل داخلي */
  href?: string;
  onClick?: () => void;
  /** أصناف تُضاف بعد form-tab (مثل done) */
  className?: string;
}) {
  const cls = `form-tab${active ? ' active' : ''}${className ? ` ${className}` : ''}`;
  const inner = (
    <>
      {icon && <span className="form-tab-icon-shell" aria-hidden="true">{icon}</span>}
      <span className="form-tab-label">{label}</span>
      {trailing}
    </>
  );
  const title = [label, active ? 'التبويب الحالي' : '', description].filter(Boolean).join(' — ');
  return href ? (
    <Link href={href} title={title} role="tab" aria-label={label} aria-selected={active} tabIndex={active ? 0 : -1} className={cls}>
      {inner}
    </Link>
  ) : (
    <Button bare type="button" title={title} role="tab" ariaLabel={label} ariaSelected={active} tabIndex={active ? 0 : -1} className={cls} onClick={onClick}>
      {inner}
    </Button>
  );
}
