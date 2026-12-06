'use client';

import React from 'react';

/**
 * حالة "لا توجد بيانات" الموحّدة — نفس قالب DataTable/المواد الخام:
 * أيقونة عائمة + عنوان + وصف اختياري + زر إجراء اختياري.
 * الشكل كله في globals.css (.empty-state / .empty-state-icon / .empty-state-title).
 */
export default function EmptyState({
  title = 'لا توجد بيانات',
  description,
  icon,
  action,
  children,
  className,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** أيقونة مخصصة (لو فاضية تعرض أيقونة صندوق البريد الافتراضية) */
  icon?: React.ReactNode;
  /** زر/رابط إجراء اختياري */
  action?: React.ReactNode;
  /** أي محتوى إضافي تحت الوصف */
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`empty-state${className ? ` ${className}` : ''}`}>
      {icon ? (
        <div className="empty-state-icon flex items-center justify-center mx-auto">{icon}</div>
      ) : (
        <div className="empty-state-icon flex items-center justify-center mx-auto">
          <svg className="empty-state-svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
          </svg>
        </div>
      )}
      <p className="empty-state-title">{title}</p>
      {description && (
        <p className="empty-state-subtitle">
          {description}
        </p>
      )}
      {action && <div className="mt-2">{action}</div>}
      {children}
    </div>
  );
}
