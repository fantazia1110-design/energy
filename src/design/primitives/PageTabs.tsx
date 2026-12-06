'use client';

import React from 'react';
import Link from 'next/link';
import TabsDock from '@/components/shell/TabsDock';
import { Button } from '@/design/primitives/Button';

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
 * أي تغيير في الشكل أو المقاس يتعمل في CSS ده فقط.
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
    <div className={`form-tabs tabs-purchases mb-6${wrap ? ' form-tabs-wrap' : ''}`} role="tablist" aria-label={ariaLabel}>
      {tabs.map((t) => {
        const on = active === t.key;
        const cls = `form-tab${on ? ' active' : ''}`;
        const inner = (
          <>
            {t.icon ? <span className="form-tab-icon">{t.icon}</span> : null}
            <span className="form-tab-label">{t.label}</span>
          </>
        );
        return t.href ? (
          <Link key={t.key} href={t.href} role="tab" aria-selected={on} className={cls}>{inner}</Link>
        ) : (
          <Button bare key={t.key} type="button" role="tab" ariaSelected={on} className={cls} onClick={() => onChange?.(t.key)}>
            {inner}
          </Button>
        );
      })}
    </div>
  );
  return dock ? <TabsDock>{bar}</TabsDock> : bar;
}
