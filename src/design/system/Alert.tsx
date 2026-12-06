'use client';

import React from 'react';

/**
 * التنبيه (Alert) — الشكل الوحيد لأي رسالة حالة داخل الصفحة.
 * كل الأنماط من system.css (.sys-alert*) وكل القيم من tokens.css.
 */
export type AlertTone = 'info' | 'success' | 'warning' | 'danger' | 'neutral';

export function Alert({
  tone = 'neutral',
  title,
  children,
  icon,
  action,
  className = '',
}: {
  tone?: AlertTone;
  title?: React.ReactNode;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`sys-alert${tone !== 'neutral' ? ` sys-alert--${tone}` : ''}${className ? ` ${className}` : ''}`}
      role={tone === 'danger' ? 'alert' : 'status'}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <div className="min-w-0 flex-1">
        {title && <p className="font-extrabold text-[length:var(--sys-fs-14)]">{title}</p>}
        {children && <div className="leading-6">{children}</div>}
      </div>
      {action}
    </div>
  );
}

export default Alert;
