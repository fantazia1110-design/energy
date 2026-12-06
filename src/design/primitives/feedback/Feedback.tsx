'use client';
import React from 'react';
import { Spinner } from './Spinner';
/** Feedback مركزي: InlineAlert/ErrorState/LoadingState/PermissionState/ConnectionState. */
export type AlertVariant = 'success' | 'warning' | 'error' | 'info';

export function InlineAlert({ variant = 'info', title, children, action }: { variant?: AlertVariant; title?: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className={`alert alert-${variant}`} role={variant === 'error' ? 'alert' : 'status'}>
      <div className="flex-1">
        {title && <div className="font-bold">{title}</div>}
        {children}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
export function ErrorState({ title = 'حدث خطأ', description, onRetry }: { title?: string; description?: string; onRetry?: () => void }) {
  return (
    <div className="empty-state" role="alert">
      <InlineAlert variant="error" title={title}>{description ?? 'تعذر تحميل البيانات. تحقق من الاتصال ثم أعد المحاولة.'}</InlineAlert>
      {onRetry && <button type="button" className="btn btn-sm btn-primary mt-3" onClick={onRetry}>إعادة المحاولة</button>}
    </div>
  );
}
export function LoadingState({ label = 'جاري التحميل...' }: { label?: string }) {
  return <div className="flex items-center justify-center gap-3 p-8" role="status" aria-label={label}><Spinner /><span>{label}</span></div>;
}
export function PermissionState({ title = 'غير مصرح', description }: { title?: string; description?: string }) {
  return (
    <div className="empty-state" role="alert">
      <InlineAlert variant="warning" title={title}>{description ?? 'ليس لديك صلاحية للوصول إلى هذه الصفحة.'}</InlineAlert>
    </div>
  );
}
export function ConnectionState({ online, onRetry }: { online: boolean; onRetry?: () => void }) {
  if (online) return null;
  return <InlineAlert variant="warning" title="انقطع الاتصال" action={onRetry ? <button type="button" className="btn btn-sm btn-primary" onClick={onRetry}>إعادة المحاولة</button> : undefined}>تأكد من الاتصال ثم أعد المحاولة.</InlineAlert>;
}

/** الاسم الرسمي للتنبيه داخل الصفحة (Banner/Alert) — نفس تنفيذ InlineAlert. */
export const Alert = InlineAlert;
