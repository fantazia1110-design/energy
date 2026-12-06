'use client';

import { Button } from '@/design/primitives/Button';
import { ButtonLink } from '@/design/primitives/Button';
import React, { useEffect, useState } from 'react';
import { Img } from '@/design/primitives/Image';
import { SidebarLogoutButton } from '@/components/shell/SidebarLogoutButton';
import { ROLE_LABELS } from '@/lib/permissions';

export interface HomeWelcomeBannerProps {
  /** رابط زر الكتب (من تعريف القائمة) */
  booksHref: string;
}

/**
 * بانر الترحيب بالصفحة الرئيسية للقسم: خلفية تدرّج بلون القسم الحالي، أفاتار، وثلاثة أزرار زجاجية
 * (الإشعارات، الخروج، الكتب). الإشعارات والخروج بيستخدموا نفس المكوّنات الحالية.
 */
export default function HomeWelcomeBanner({ booksHref }: HomeWelcomeBannerProps) {
  const [roleLabel, setRoleLabel] = useState('');
  const [hasUnread, setHasUnread] = useState(false);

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

  useEffect(() => {
    const check = () => setHasUnread(Boolean(document.querySelector('[data-section-header-bar] .notification-bell-count')));
    check();
    const id = window.setInterval(check, 3000);
    return () => window.clearInterval(id);
  }, []);

  const openBell = () => {
    (document.querySelector('[data-section-header-bar] .notification-bell-btn') as HTMLElement | null)?.click();
  };

  return (
    <div className="hw-banner" data-home-welcome="">
      <div className="hw-avatar">
        <Img src="/images/3d/avatar.png" alt="" draggable={false} />
        <span className="hw-new">NEW</span>
      </div>
      <div className="hw-welcome">
        <small>أهلا بك في BRAVO</small>
        <strong>{roleLabel}</strong>
      </div>
      <ButtonLink variant="hero" href={booksHref}  aria-label="الكتب">
        <Img src="/images/3d/infobtn.png" alt="" draggable={false} />
      </ButtonLink>
      <SidebarLogoutButton
        collapsed
        className="hw-btn"
        wrappedIcon={false}
        icon={<Img src="/images/3d/logout.png" alt="" draggable={false} />}
      />
      <Button bare variant="hero" type="button"  aria-label="الإشعارات" onClick={openBell}>
        <Img src="/images/3d/bell.png" alt="" draggable={false} />
        {hasUnread && <i className="hw-dot" />}
      </Button>
    </div>
  );
}
