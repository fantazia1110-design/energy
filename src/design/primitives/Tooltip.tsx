'use client';

import React from 'react';

export type TooltipSide = 'top' | 'bottom' | 'left' | 'right';

export interface TooltipProps {
  /** نص التلميح — قصير (سطر إلى سطرين) */
  label: string;
  side?: TooltipSide;
  className?: string;
  children: React.ReactNode;
}

/**
 * Tooltip المركزي — الشكل والحركة في components.css/motion.css.
 * يظهر بالوقوف أو بالتركيز بالكيبورد (focus-within).
 */
export default function Tooltip({ label, side = 'top', className, children }: TooltipProps) {
  if (!label) return <>{children}</>;
  return (
    <span
      className={`bravo-tip${className ? ` ${className}` : ''}`}
      data-tooltip={label}
      data-side={side}
    >
      {children}
    </span>
  );
}
