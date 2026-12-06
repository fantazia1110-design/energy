'use client';

import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { Button } from '@/design/primitives/Button';
import { useToast } from '@/design/primitives/feedback/Toast';
import { getCsrfToken } from '@/lib/client-csrf';

export interface SidebarLogoutButtonProps {
  collapsed: boolean;
  /** يُمرَّر كما هو: "nav-item nav-logout w-full dsr-chip" */
  className?: string;
  /** يُمرَّر كما هو — متغيرات اللون خاصة بكل سايدبار */
  style?: React.CSSProperties;
  type?: 'button' | 'submit' | 'reset';
  /** التمبليت يستخدم أيقونة بلا strokeWidth */
  icon?: React.ReactNode;
  /** التمبليت لا يلفّ الأيقونة في span */
  wrappedIcon?: boolean;
  iconWrapperClassName?: string;
  iconWrapperStyle?: React.CSSProperties;
  label?: React.ReactNode;
  labelClassName?: string;
}

/** زر تسجيل الخروج الموحّد في السايدبار — نفس الـclassNames والأنماط. */
export function SidebarLogoutButton({
  collapsed,
  className = 'nav-item nav-logout w-full dsr-chip',
  style,
  type,
  icon = <LogOut size={20} strokeWidth={2.4} />,
  wrappedIcon = true,
  iconWrapperClassName = 'nav-item-icon nav-logout-icon',
  iconWrapperStyle,
  label = 'تسجيل الخروج',
  labelClassName = 'font-bold',
}: SidebarLogoutButtonProps) {
  const router = useRouter();
  const toast = useToast();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const csrf = await getCsrfToken();
      if (!csrf) {
        toast.error('تعذر تسجيل الخروج', 'تعذر الحصول على رمز التحقق — حاول مرة أخرى');
        return;
      }
      const res = await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'x-csrf-token': csrf },
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null) as { error?: string } | null;
        toast.error('تعذر تسجيل الخروج', json?.error || 'حدث خطأ أثناء تسجيل الخروج');
        return;
      }
      router.replace('/');
      router.refresh();
    } catch {
      toast.error('تعذر تسجيل الخروج', 'تعذر الاتصال بالخادم');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <Button bare type={type} className={className} style={style} onClick={handleLogout} disabled={loggingOut}
      ariaLabel={typeof label === 'string' ? label : 'تسجيل الخروج'}>
      {wrappedIcon
        ? <span className={iconWrapperClassName} style={iconWrapperStyle}>{icon}</span>
        : icon}
      {!collapsed && <span className={labelClassName}>{label}</span>}
    </Button>
  );
}
