'use client';
import { P } from '../../system/palette';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, AlertTriangle, type LucideIcon } from 'lucide-react';
import { useFocusTrap } from './useFocusTrap';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  /** سطر وصفي صغير تحت العنوان */
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  showClose?: boolean;
  footer?: React.ReactNode;
  danger?: boolean;
  /** نافذة غامقة بنص أبيض — بديل نظيف عن الخلفية الحمراء */
  tone?: 'default' | 'danger' | 'dark';
  /** كلاس إضافي على كارت النافذة (زي form-tinted لهوية الفورم) */
  className?: string;
  /** أيقونة في الهيدر جنب العنوان — بلمعة وقوف */
  icon?: LucideIcon;
  /** لون هوية صريح للنافذة بدل لون القسم الحالي */
  accent?: { main: string; light?: string; soft?: string };
  /** شكل الهيدر: الافتراضي للمودال أو بشكل هيدر كروت/فورم البرنامج */
  headerVariant?: 'default' | 'card';
}

const sizeClasses = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  full: 'max-w-4xl',
};

export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  size = 'md',
  showClose = true,
  footer,
  danger = false,
  tone,
  className,
  icon: Icon,
  accent,
  headerVariant = 'default',
}: ModalProps) {
  /* التركيز الأول، حصر Tab، Escape والاستعادة — كلها في المصدر المشترك. */
  const srcRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  useFocusTrap(isOpen, modalRef, onClose);

  /* طمس خلفية الصفحة أثناء فتح النافذة — السلوك القديم محفوظ كما هو. */
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const [rawMaterialsSection, setSectionCtx] = useState<{ name: string; sc: string; light: string; soft: string } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const src = srcRef.current?.closest('[data-section]');
    if (!src) return;
    const name = src.getAttribute('data-section') || '';
    const cs = getComputedStyle(src);
    const ctx = {
      name,
      sc: cs.getPropertyValue('--sc').trim(),
      light: cs.getPropertyValue('--sc-light').trim(),
      soft: cs.getPropertyValue('--sc-soft').trim(),
    };
    const t = window.setTimeout(() => setSectionCtx(ctx), 0);
    return () => window.clearTimeout(t);
  }, [isOpen]);

  /* الوضع الفعلي: danger قديم · dark الغامق الجديد · default العادي */
  const mode: 'default' | 'danger' | 'dark' = tone ?? (danger ? 'danger' : 'default');
  const isDark = mode === 'dark';
  const isDanger = mode === 'danger';

  const overlay = isOpen ? (
    <div
      ref={overlayRef}
      className="modal-overlay"
      data-section={rawMaterialsSection?.name || undefined}
      data-tone={isDark ? 'dark' : isDanger ? 'danger' : undefined}
      style={
        {
          ...(accent
            ? ({
                '--sc': accent.main,
                '--sc-light': accent.light || accent.main,
                '--sc-soft': accent.soft || P['f5f3ff'],
              } as React.CSSProperties)
            : rawMaterialsSection
              ? ({ '--sc': rawMaterialsSection.sc, '--sc-light': rawMaterialsSection.light, '--sc-soft': rawMaterialsSection.soft } as React.CSSProperties)
              : undefined),
          ...(isDanger
            ? {
                background: 'linear-gradient(180deg, var(--p-rgba-153-27-27-0-93), var(--p-rgba-127-29-29-0-96))',
                backdropFilter: 'blur(var(--p-px-10))',
                WebkitBackdropFilter: 'blur(var(--p-px-10))',
              }
            : undefined),
          /* وضع التنبيه: خلفية غامقة هادية — من غير ضباب أحمر */
          ...(isDark
            ? {
                background: P['rgba-2-6-23-0-68'],
              }
            : undefined),
        }
      }
      onClick={onClose}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal ${sizeClasses[size]}${className ? ` ${className}` : ''}`}
        onClick={(e) => e.stopPropagation()}
        style={
          isDanger
            ? {
                borderTop: 'none',
                overflow: 'hidden',
                color: P['ffffff'],
                background:
                  'radial-gradient(circle at 50% 0%, var(--p-rgba-255-255-255-0-16), transparent 55%), linear-gradient(165deg, var(--p-ef4444), var(--p-dc2626) 55%, var(--p-b91c1c))',
                boxShadow: '0 var(--p-px-25) var(--p-px-60) -15px var(--p-rgba-153-27-27-0-65)',
              }
            : isDark
              ? {
                  borderTop: 'none',
                  overflow: 'hidden',
                  color: P['ffffff'],
                  background: 'linear-gradient(165deg, var(--p-ef4444) 0%, var(--p-dc2626) 45%, var(--p-991b1b) 100%)',
                  border: 'var(--p-px-1) solid var(--p-rgba-255-255-255-0-2)',
                  boxShadow: '0 var(--p-px-30) var(--p-px-70) -18px var(--p-rgba-153-27-27-0-8)',
                }
              : accent
                ? ({
                    '--sc': accent.main,
                    '--sc-light': accent.light || accent.main,
                    '--sc-soft': accent.soft || P['f5f3ff'],
                    borderTopColor: accent.main,
                  } as React.CSSProperties)
                : undefined
        }
      >
        {isDanger && (
          <div
            style={{
              height: 'var(--px-8)',
              background: 'linear-gradient(90deg, var(--ds-color-red-200), var(--ds-color-white), var(--ds-color-red-200))',
              backgroundSize: '200% 100%',
              animation: 'dangerShift var(--ds-t-2) var(--ds-ease-linear) infinite',
            }}
          />
        )}
        <div
          className={headerVariant === 'card' && !isDanger && !isDark ? 'modal-header form-card-head flex items-center justify-between gap-4' : 'modal-header'}
          style={
            isDanger
              ? { background: 'transparent', borderBottom: 'var(--p-px-2) solid var(--p-rgba-255-255-255-0-3)' }
              : isDark
                ? {
                    background: P['rgba-0-0-0-0-16'],
                    borderBottom: 'var(--p-px-2) solid var(--p-rgba-255-255-255-0-3)',
                  }
                : headerVariant === 'card'
                  ? {
                      margin: 0,
                      width: '100%',
                      borderRadius: 0,
                      borderTopLeftRadius: 'inherit',
                      borderTopRightRadius: 'inherit',
                      borderBottom: 'none',
                    }
                  : undefined
          }
        >
          {headerVariant === 'card' && !isDanger && !isDark ? (
            <>
              <div className="form-card-head-text flex items-center gap-3 min-w-0">
                {Icon && (
                  <div className="form-card-head-icon">
                    <Icon size={20} strokeWidth={2.3} />
                  </div>
                )}
                <div className="min-w-0">
                  <h2 className="form-card-head-title truncate" style={{ margin: 0 }}>{title}</h2>
                  {subtitle && <p className="form-card-head-sub truncate" style={{ margin: 0 }}>{subtitle}</p>}
                </div>
              </div>
              {showClose && (
                <button
                  onClick={onClose}
                  className="modal-close form-card-head-action"
                  aria-label="إغلاق"
                  style={{ flexShrink: 0 }}
                >
                  <X size={22} strokeWidth={2.6} />
                </button>
              )}
            </>
          ) : (
            <>
              <h2
                className="modal-title"
                style={
                  isDanger || isDark
                    ? {
                        color: P['ffffff'],
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--p-rem-0-55)',
                        fontSize: 'var(--p-rem-1-25)',
                      }
                    : undefined
                }
              >
                {(isDanger || isDark) && (
                  <span className="del-head-icon">
                    <AlertTriangle size={20} strokeWidth={2.6} />
                  </span>
                )}
                {Icon && (
                  <span className="modal-head-icon">
                    <Icon size={22} strokeWidth={2.4} />
                  </span>
                )}
                <span>
                  {title}
                  {subtitle && (
                    <span className="modal-subtitle">{subtitle}</span>
                  )}
                </span>
              </h2>
              {showClose && (
                <button
                  onClick={onClose}
                  className={`modal-close${isDanger ? ' modal-close-danger' : ''}`}
                  aria-label="إغلاق"
                >
                  <X size={22} strokeWidth={2.6} />
                </button>
              )}
            </>
          )}
        </div>
        <div className="modal-body">{children}</div>
        {footer && (
          <div
            className="modal-footer"
            style={
              isDanger
                ? {
                    background: 'transparent',
                    borderTop: 'var(--p-px-2) solid var(--p-rgba-255-255-255-0-25)',
                    paddingTop: 'var(--p-rem-1-15)',
                  }
                : isDark
                  ? {
                      background: P['rgba-0-0-0-0-16'],
                      borderTop: 'var(--p-px-2) solid var(--p-rgba-255-255-255-0-3)',
                      paddingTop: 'var(--p-rem-1-15)',
                    }
                  : undefined
            }
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  ) : null;

  return (
    <>
      <div ref={srcRef} style={{ display: 'none' }} aria-hidden="true" />
      {isOpen && typeof document !== 'undefined' && createPortal(overlay, document.body)}
    </>
  );
}
