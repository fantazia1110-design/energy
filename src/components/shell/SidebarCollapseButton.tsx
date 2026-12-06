'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import React from 'react';
import { Button } from '@/design/primitives/Button';

export interface SidebarCollapseLabels {
  /** aria-label في حالة الطي */
  expand: string;
  /** aria-label في حالة التوسيع */
  collapse: string;
  /** النص الظاهر في حالة التوسيع */
  visible?: string;
}

export interface SidebarCollapseButtonProps {
  collapsed: boolean;
  onToggle: () => void;
  /** يُمرَّر كما هو (يحتوي على is-collapsed وصنافات كل سايدبار) */
  className?: string;
  /** يُمرَّر كما هو — ألوان كل سايدبار خاصة به */
  style?: React.CSSProperties;
  labels: SidebarCollapseLabels;
  /** 17 للسايدبار العام/التمبليت، 18 لسايدبار الأقسام */
  iconSize?: number;
  /** وجوده يلفّ السهم في <span> (سايدبار الأقسام) */
  iconClassName?: string;
  /** صنف النص الظاهر حين يُلفّ في span (سايدبار الأقسام) */
  labelClassName?: string;
  /** حاوية اختيارية حول الزر (سايدبار الأقسام) */
  wrapperClassName?: string;
  wrapperStyle?: React.CSSProperties;
}

/** زر الطي/القفل الموحّد للسايدبارات الثلاثة — بلا تغيير في الـDOM أو الأنماط. */
export function SidebarCollapseButton({
  collapsed,
  onToggle,
  className,
  style,
  labels,
  iconSize = 17,
  iconClassName,
  labelClassName,
  wrapperClassName,
  wrapperStyle,
}: SidebarCollapseButtonProps) {
  const chevron = collapsed
    ? <ChevronLeft size={iconSize} strokeWidth={3} />
    : <ChevronRight size={iconSize} strokeWidth={3} />;

  const button = (
    <Button
      bare
      onClick={onToggle}
      ariaLabel={collapsed ? labels.expand : labels.collapse}
      className={className}
      style={style}
    >
      {iconClassName ? <span className={iconClassName}>{chevron}</span> : chevron}
      {!collapsed && labels.visible !== undefined && (
        labelClassName
          ? <span className={labelClassName}>{labels.visible}</span>
          : <span>{labels.visible}</span>
      )}
    </Button>
  );

  if (wrapperClassName || wrapperStyle) {
    return <div className={wrapperClassName} style={wrapperStyle}>{button}</div>;
  }
  return button;
}
