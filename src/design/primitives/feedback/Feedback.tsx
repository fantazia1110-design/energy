'use client';
import React from 'react';
import { Spinner } from './Spinner';
import { Alert } from '@/design/system/Alert';
/** Feedback مركزي: ErrorState/LoadingState + PanelMessage — مبنية على Alert المركزي وCSS المركزي. */

/** نص التحميل المضمّن كما هو في شاشات التقارير (بثلاث نقاط مطموسة…). */
const INLINE_LOADING_LABEL = 'جاري التحميل…';

/**
 * لوحة رسالة مضمّنة: إطار + سطح + نص مركزي — الشكل المستخدم في شاشات
 * التقارير للحالة التي تمنع عرض المحتوى (خطأ تحميل أو لا أرصدة).
 * الشكل في أصناف مركزية فقط؛ النص من المستدعي.
 */
export function PanelMessage({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[var(--r-card)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] p-8 text-center text-sm text-[color:var(--sys-text-2)]${className ? ` ${className}` : ''}`}>
      {children}
    </div>
  );
}

/**
 * حالة الخطأ — شكلان قائمان فعلًا:
 *   'alert' (افتراضي): Alert مركزي داخل .empty-state + زر إعادة المحاولة.
 *   'panel': لوحة مضمّنة بنفس شكل شاشات التقارير (PanelMessage).
 */
export function ErrorState({
  title = 'حدث خطأ',
  description,
  onRetry,
  variant = 'alert',
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  variant?: 'alert' | 'panel';
}) {
  if (variant === 'panel') {
    return (
      <PanelMessage>
        {title}
        {onRetry && (
          <button type="button" className="btn btn-sm btn-primary mt-3" onClick={onRetry}>
            إعادة المحاولة
          </button>
        )}
      </PanelMessage>
    );
  }
  return (
    <div className="empty-state">
      <Alert tone="danger" title={title}>{description ?? 'تعذر تحميل البيانات. تحقق من الاتصال ثم أعد المحاولة.'}</Alert>
      {onRetry && <button type="button" className="btn btn-sm btn-primary mt-3" onClick={onRetry}>إعادة المحاولة</button>}
    </div>
  );
}

/**
 * حالة التحميل — شكلان قائمان فعلًا:
 *   'block' (افتراضي): Spinner + نص في منتصف مساحة.
 *   'inline': سطر نصي صغير (شكل شاشات التقارير المحاسبية).
 */
export function LoadingState({ label, variant = 'block' }: { label?: string; variant?: 'block' | 'inline' }) {
  if (variant === 'inline') {
    return <div className="text-sm text-[color:var(--sys-text-3)]" role="status">{label ?? INLINE_LOADING_LABEL}</div>;
  }
  const text = label ?? 'جاري التحميل...';
  return (
    <div className="flex items-center justify-center gap-3 p-8" role="status" aria-label={text}>
      <Spinner />
      <span>{text}</span>
    </div>
  );
}
