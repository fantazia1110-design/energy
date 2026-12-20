'use client';
import { P } from '../../system/palette';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { Button } from '@/design/primitives/Button';
import { useNotificationColorMode } from '@/lib/notification-style';
import { toEnglishDigits } from './Feedback';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastItem {
  id: number;
  type: ToastType;
  title: string;
  message?: React.ReactNode;
  duration: number;
}

interface ToastOptions {
  type?: ToastType;
  title: string;
  message?: React.ReactNode;
  duration?: number;
}

interface ToastContextValue {
  toast: (options: ToastOptions) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

const ICONS: Record<ToastType, React.ComponentType<{ size?: number | string }>> = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  warning: AlertTriangle,
};

/**
 * ألوان الإشعارات:
 *  • `error`   — أحمر دايماً (الخطأ لازم يبان).
 *  • `warning` — كهرماني دايماً (تحذير/استرجاع).
 *  • `success` / `info` — **بلون القسم الحالي** (أزرق المنظفات، بنفسجي
 *    التجميل، كهرماني العطور) عن طريق متغيّرَي CSS اللي AppShell بيحطّهم.
 *    برّه الأقسام بيرجعوا للأزرق الافتراضي.
 */
const BG: Record<ToastType, string> = {
  success: 'linear-gradient(135deg, var(--section-color, var(--p-7c3aed)) 0%, var(--section-color-light, var(--p-8b5cf6)) 100%)',
  error: 'linear-gradient(135deg, var(--p-dc2626) 0%, var(--p-b91c1c) 100%)',
  info: 'linear-gradient(135deg, var(--section-color, var(--p-2563eb)) 0%, var(--section-color-light, var(--p-3b82f6)) 100%)',
  warning: 'linear-gradient(135deg, var(--p-d97706) 0%, var(--p-b45309) 100%)',
};

const ICON_BG: Record<ToastType, string> = {
  success: P['rgba-255-255-255-0-2'],
  error: P['rgba-255-255-255-0-2'],
  info: P['rgba-255-255-255-0-2'],
  warning: P['rgba-255-255-255-0-2'],
};

/** ظل كل إشعار بلون خلفيته */
const SHADOW: Record<ToastType, string> = {
  success: '0 var(--p-px-20) var(--p-px-50) -10px color-mix(in srgb, var(--section-color, var(--p-7c3aed)) 45%, transparent)',
  error: '0 var(--p-px-20) var(--p-px-50) -10px var(--p-rgba-220-38-38-0-45)',
  info: '0 var(--p-px-20) var(--p-px-50) -10px color-mix(in srgb, var(--section-color, var(--p-2563eb)) 45%, transparent)',
  warning: '0 var(--p-px-20) var(--p-px-50) -10px var(--p-rgba-217-119-6-0-45)',
};

let counter = 0;

export default function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const colorMode = useNotificationColorMode();

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    ({ type = 'info', title, message, duration = 4000 }: ToastOptions) => {
      counter += 1;
      const id = counter;
      const capped = Math.min(duration, 4000);
      // إشعاران كحد أقصى على الشاشة، و4 ثوانٍ كحد أقصى، وأرقام إنجليزية.
      setItems((prev) => [...prev.slice(-1), {
        id, type,
        title: toEnglishDigits(title),
        message: typeof message === 'string' ? toEnglishDigits(message) : message,
        duration: capped,
      }]);
      window.setTimeout(() => dismiss(id), capped);
    },
    [dismiss]
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      toast: push,
      success: (title, message) => push({ type: 'success', title, message }),
      error: (title, message) => push({ type: 'error', title, message }),
      info: (title, message) => push({ type: 'info', title, message }),
      warning: (title, message) => push({ type: 'warning', title, message }),
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className={`toast-container toast-mode-${colorMode}`} role="status" aria-live="polite" aria-atomic="true">
        {items.map((t, i) => {
          const Icon = ICONS[t.type];
          const isLast = i === items.length - 1;
          return (
            <div
              key={t.id}
              className={`toast-item ${isLast ? 'toast-latest' : ''}`}
              style={{
                background: BG[t.type],
                boxShadow: SHADOW[t.type],
                '--toast-accent': 'transparent',
              } as React.CSSProperties}
            >
              <span className="toast-icon" style={{ color: 'var(--tst-white)' }}>
                <Icon size={24} />
              </span>
              <div className="toast-content">
                <p className="toast-title" style={{ color: 'var(--tst-white)' }}>{t.title}</p>
                {t.message && <div className="toast-message" style={{ color: 'var(--tst-white)' }}>{t.message}</div>}
              </div>
              <Button bare onClick={() => dismiss(t.id)} className={`toast-close toast-close-${t.type}`} ariaLabel="إغلاق الإشعار">
                <X size={15} strokeWidth={3} />
              </Button>
              <span className="toast-progress" style={{ background: 'var(--tst-white-35)', animationDuration: `${t.duration}ms` }} />
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
