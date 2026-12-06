'use client';

import React from 'react';

export interface ProgressProps {
  value: number;
  max?: number;
  label?: React.ReactNode;
  /** إظهار النسبة المئوية بجانب التسمية */
  showValue?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * شريط تقدّم مركزي — يعتمد .progress-bar/.progress-fill الموحّد
 * ويأخذ لون القسم من --sc تلقائيًا.
 */
export default function Progress({ value, max = 100, label, showValue = false, size = 'md', className }: ProgressProps) {
  const safeMax = max > 0 ? max : 100;
  const percent = Math.max(0, Math.min(100, (value / safeMax) * 100));

  return (
    <div className={`bravo-progress${className ? ` ${className}` : ''}`}>
      {(label || showValue) && (
        <div className="bravo-progress-head">
          <span>{label}</span>
          {showValue && <span className="bravo-progress-value">{Math.round(percent)}%</span>}
        </div>
      )}
      <div
        className={`progress-bar bravo-progress-bar${size === 'md' ? '' : ` is-${size}`}`}
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-label={typeof label === 'string' ? label : undefined}
      >
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
