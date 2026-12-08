'use client';
import React from 'react';
import { Spinner } from './Spinner';
import { Alert } from '@/design/system/Alert';
/** Feedback مركزي: ErrorState/LoadingState/PermissionState/ConnectionState — مبنية على Alert المركزي. */

export function ErrorState({ title = 'حدث خطأ', description, onRetry }: { title?: string; description?: string; onRetry?: () => void }) {
  return (
    <div className="empty-state">
      <Alert tone="danger" title={title}>{description ?? 'تعذر تحميل البيانات. تحقق من الاتصال ثم أعد المحاولة.'}</Alert>
      {onRetry && <button type="button" className="btn btn-sm btn-primary mt-3" onClick={onRetry}>إعادة المحاولة</button>}
    </div>
  );
}
export function LoadingState({ label = 'جاري التحميل...' }: { label?: string }) {
  return <div className="flex items-center justify-center gap-3 p-8" role="status" aria-label={label}><Spinner /><span>{label}</span></div>;
}
export function PermissionState({ title = 'غير مصرح', description }: { title?: string; description?: string }) {
  return (
    <div className="empty-state">
      <Alert tone="warning" title={title}>{description ?? 'ليس لديك صلاحية للوصول إلى هذه الصفحة.'}</Alert>
    </div>
  );
}
export function ConnectionState({ online, onRetry }: { online: boolean; onRetry?: () => void }) {
  if (online) return null;
  return <Alert tone="warning" title="انقطع الاتصال" action={onRetry ? <button type="button" className="btn btn-sm btn-primary" onClick={onRetry}>إعادة المحاولة</button> : undefined}>تأكد من الاتصال ثم أعد المحاولة.</Alert>;
}
