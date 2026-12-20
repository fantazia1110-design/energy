'use client';
import React, { useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Spinner } from './Spinner';
/** Feedback مركزي: ErrorState/LoadingState + PanelMessage — شكل واحد لكل الشاشات. */

/** أرقام إنجليزية دائمًا في الرسائل (0-9) مهما كان مصدر النص. */
export function toEnglishDigits(text: string): string {
  return text
    .replace(/[٠-٩]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0))
    .replace(/٪/g, '%');
}

const INLINE_LOADING_LABEL = 'جاري التحميل…';

export function PanelMessage({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[var(--r-card)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] p-8 text-center text-sm text-[color:var(--sys-text-2)]${className ? ` ${className}` : ''}`}>
      {children}
    </div>
  );
}

/**
 * حالة خطأ مركزية واحدة: أيقونة بلون القسم + عنوان + وصف + إعادة محاولة.
 * بديل أي خطأ عارٍ بملء الشاشة. variant='panel' نفس الشكل داخل لوحة.
 */
export function ErrorState({
  title = 'تعذّر تحميل البيانات',
  description,
  onRetry,
  retryLabel = 'إعادة المحاولة',
  variant = 'alert',
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  variant?: 'alert' | 'panel';
}) {
  const body = (
    <>
      <span className="bravo-error-state-icon" aria-hidden="true">
        <AlertTriangle size={30} />
      </span>
      <p className="bravo-error-state-title">{toEnglishDigits(title)}</p>
      <p className="bravo-error-state-desc">
        {toEnglishDigits(description ?? 'تعذر تحميل البيانات. تحقق من الاتصال ثم أعد المحاولة.')}
      </p>
      {onRetry && (
        <button type="button" className="btn btn-sm btn-primary" onClick={onRetry}>
          <RefreshCw size={15} aria-hidden="true" /> {retryLabel}
        </button>
      )}
    </>
  );
  if (variant === 'panel') {
    return (
      <PanelMessage>
        <div className="bravo-error-state bravo-error-state-plain" role="alert">{body}</div>
      </PanelMessage>
    );
  }
  return (
    <div className="bravo-error-state" role="alert">{body}</div>
  );
}

/**
 * حالة تحميل مركزية تتصاعد: بعد 8 ثوانٍ توضح أن التحميل طال،
 * وبعد 20 ثانية تعرض إعادة المحاولة بدل دوران بلا نهاية (لو onRetry موجود).
 */
export function LoadingState({
  label,
  variant = 'block',
  onRetry,
}: {
  label?: string;
  variant?: 'block' | 'inline';
  onRetry?: () => void;
}) {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const slow = window.setTimeout(() => setPhase(1), 8000);
    const stuck = window.setTimeout(() => setPhase(2), 20000);
    return () => {
      window.clearTimeout(slow);
      window.clearTimeout(stuck);
    };
  }, []);
  if (phase === 2 && onRetry) {
    return (
      <ErrorState
        title="التحميل أخذ وقتًا أطول من المعتاد"
        description="قد تكون الشبكة بطيئة أو الخادم مشغولًا. أعد المحاولة، وإن تكرر الأمر راجع الاتصال."
        onRetry={onRetry}
      />
    );
  }
  if (variant === 'inline') {
    return (
      <div className="text-sm text-[color:var(--sys-text-3)]" role="status">
        {label ?? INLINE_LOADING_LABEL}
        {phase === 1 ? ' الشبكة بطيئة شوية…' : ''}
      </div>
    );
  }
  const text = label ?? 'جاري التحميل...';
  return (
    <div className="bravo-error-state" role="status" aria-label={text}>
      <Spinner />
      <p className="bravo-error-state-title">{text}</p>
      {phase === 1 && <p className="bravo-error-state-desc">لسه بنحمّل — الشبكة بطيئة شوية، استنى لحظات.</p>}
    </div>
  );
}

export default ErrorState;
