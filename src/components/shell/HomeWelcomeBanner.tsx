'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { LogOut, Settings, UserRound } from 'lucide-react';
import { Img } from '@/design/primitives/Image';
import { SidebarLogoutButton } from '@/components/shell/SidebarLogoutButton';
import { ROLE_LABELS } from '@/lib/permissions';
import NotificationBell from './NotificationBell';

export interface HomeWelcomeBannerProps {
  /** رابط زر الكتب (من تعريف القائمة) */
  booksHref: string;
  sectionName?: string;
  sectionDescription?: string;
}

/**
 * بانر الترحيب بالصفحة الرئيسية للقسم: خلفية تدرّج بلون القسم الحالي، أفاتار، وثلاثة أزرار زجاجية
 * (الإشعارات والخروج). الإشعارات والخروج بيستخدموا نفس المكوّنات الحالية.
 */
export default function HomeWelcomeBanner({ sectionName, sectionDescription }: HomeWelcomeBannerProps) {
  const [roleLabel, setRoleLabel] = useState(ROLE_LABELS.user);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j: { data?: { role?: string }; user?: { role?: string } }) => {
        const role = j?.data?.role ?? j?.user?.role;
        if (!cancelled) setRoleLabel(role ? (ROLE_LABELS[role] ?? ROLE_LABELS.user) : ROLE_LABELS.user);
      })
      .catch(() => { if (!cancelled) setRoleLabel(ROLE_LABELS.user); });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="hw-banner" data-home-welcome="">
      <div className="hw-avatar">
        <Img src="/images/3d/avatar.png" alt="" draggable={false} width={270} height={320} loading="eager" fetchPriority="high" />
        <span className="hw-avatar-fallback" aria-hidden="true"><UserRound size={34} strokeWidth={2.2} /></span>
      </div>
      <div className="hw-welcome">
        <small>أهلا بك في BRAVO</small>
        <strong>{roleLabel}</strong>
        {sectionName && <span className="hw-section">{sectionName}</span>}
      </div>
      <div className="hw-actions" aria-label="إجراءات الحساب">
        <span
          className="hw-action hw-action-bell"
          onClick={(e) => {
            if (!(e.target as HTMLElement).closest('button, a, [role="dialog"]')) {
              e.currentTarget.querySelector<HTMLButtonElement>('.notification-bell-btn')?.click();
            }
          }}
        >
          <NotificationBell />
          <small>الإشعارات</small>
        </span>
        <Link className="hw-action" href="/settings?section=users" aria-label="حسابي">
          <span className="hw-btn" aria-hidden="true"><UserRound size={18} strokeWidth={2.4} /></span>
          <small>حسابي</small>
        </Link>
        <Link className="hw-action" href="/settings" aria-label="الإعدادات">
          <span className="hw-btn" aria-hidden="true"><Settings size={18} strokeWidth={2.4} /></span>
          <small>الإعدادات</small>
        </Link>
        <span className="hw-action hw-action-logout" title="تسجيل الخروج">
          <SidebarLogoutButton
            collapsed
            className="hw-btn hw-logout-btn"
            wrappedIcon={false}
            label=""
            icon={<LogOut size={17} strokeWidth={2.4} />}
          />
          <small>خروج</small>
        </span>
      </div>
    </div>
  );
}
