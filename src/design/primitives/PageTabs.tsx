'use client';

import React from 'react';
import TabsDock from '@/components/shell/TabsDock';
import { TabBar, TabItem } from '@/design/primitives/TabBar';

export interface PageTab {
  key: string;
  label: string;
  icon?: React.ReactNode;
  /** لو موجود التاب بيبقى رابط لصفحة تانية بدل تبديل داخلي */
  href?: string;
}

/**
 * شريط تبويبات الصفحة — المصدر الوحيد لكل صفحات البرنامج.
 * بيتحط فوق الجدول مباشرة (TabsDock) والشكل كله من `.form-tabs` في CSS المركزي.
 * البنية (tablist/tab/أيقونة/تسمية) من `TabBar`، وأي تغيير في الشكل من CSS فقط.
 */
export default function PageTabs({
  tabs,
  active,
  onChange,
  ariaLabel,
  dock = true,
  wrap = false,
}: {
  tabs: PageTab[];
  active: string;
  onChange?: (key: string) => void;
  ariaLabel?: string;
  dock?: boolean;
  /** للأشرطة اللي تابّاتها كتير: تنزل سطر بدل ما تتقص */
  wrap?: boolean;
}) {
  const bar = (
    <TabBar className={`tabs-purchases mb-6${wrap ? ' form-tabs-wrap' : ''}`} ariaLabel={ariaLabel}>
      {tabs.map((t) => (
        <TabItem
          key={t.key}
          active={active === t.key}
          icon={t.icon ? <span className="form-tab-icon">{t.icon}</span> : null}
          label={t.label}
          href={t.href}
          onClick={t.href ? undefined : () => onChange?.(t.key)}
        />
      ))}
    </TabBar>
  );
  return dock ? <TabsDock>{bar}</TabsDock> : bar;
}
