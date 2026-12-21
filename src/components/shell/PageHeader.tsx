'use client';

import React from 'react';
import {useHeaderActionsLayout} from './useHeaderActionsLayout';
import { Search } from 'lucide-react';
import { PageHeaderChrome, resolveHeaderColors } from './PageHeaderChrome';
import { TextField } from '@/design/primitives/Field';

/**
 * الهيدر الموحّد لكل شاشات البرنامج — نفس قالب المواد الخام والموردين:
 * أيقونة بتدرّج لون القسم (--sc) + عنوان + وصف + بحث + أزرار.
 *
 *   اللون: بياخده من var(--sc) لو مفيش color صريح، فأي قسم جديد
 *   بياخد لونه تلقائيًا. الشكل كله في globals.css (.page-header*).
 */
export default function PageHeader({
  icon,
  title,
  subtitle,
  color,
  colorLight,
  search,
  actions,
  children,
  className,
}: {
  icon?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** لون صريح (لو فاضي بياخد --sc من القسم تلقائيًا) */
  color?: string;
  colorLight?: string;
  /** حقل بحث موحّد */
  search?: {
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
  };
  /** أزرار الهيدر (HeaderActionButton / أزرار عادية) */
  actions?: React.ReactNode;
  /** أي محتوى إضافي في مساحة الأزرار */
  children?: React.ReactNode;
  className?: string;
}) {
  const headerRef=useHeaderActionsLayout();
  const { sc, scLight } = resolveHeaderColors(color, colorLight);
  return (
    <>
    <div ref={headerRef} data-header-template="standard" className={`page-header${className ? ` ${className}` : ''}`}>
      <div className="page-header-identity flex items-center gap-4 min-w-0">
        {icon && (
          <PageHeaderChrome
            className="page-header-icon w-12 h-12 dsr-control flex items-center justify-center shadow-sm shrink-0"
            sc={sc}
            scLight={scLight}
            icon={React.isValidElement(icon)
              ? React.cloneElement(icon as React.ReactElement<{ size?: number | string; className?: string; style?: React.CSSProperties }>, {
                  size: 28,
                  className: 'text-white',
                  style: { color: 'var(--sc-on, #fff)' },
                })
              : icon}
          />
        )}
        <div className="page-header-copy min-w-0">
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="page-subtitle text-sm mt-1">{subtitle}</p>}
        </div>
      </div>
      {(search || actions || children) && (
        <div className="page-header-actions" aria-label="أدوات الصفحة">
          {search && (
            <div className="page-header-search">
              <Search size={15} />
              <TextField
                bare
                placeholder={search.placeholder || 'بحث...'}
                value={search.value}
                onChange={search.onChange}
              />
            </div>
          )}
          {actions}
          {children}
        </div>
      )}
    </div>
    <div data-header-tabs-slot="" />
    </>
  );
}
