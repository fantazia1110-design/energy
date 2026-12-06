'use client';

import React from 'react';

export interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  className?: string;
}

/** هيكل تحميل واحد — نفس وميض .skeleton الموحّد. */
export default function Skeleton({ width = '100%', height = 'var(--p-rem-1)', radius, className }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={`skeleton bravo-skeleton${className ? ` ${className}` : ''}`}
      style={{ width, height, borderRadius: radius }}
    />
  );
}

export interface SkeletonTextProps {
  /** عدد الأسطر — الأخير أقصر تلقائيًا */
  lines?: number;
  lineHeight?: number | string;
  className?: string;
}

/** عدة أسطر تحميل — بديل النص أثناء الجلب. */
export function SkeletonText({ lines = 3, lineHeight = 'var(--p-rem-0-85)', className }: SkeletonTextProps) {
  return (
    <span className={`bravo-skeleton-lines${className ? ` ${className}` : ''}`} aria-hidden="true">
      {Array.from({ length: Math.max(1, lines) }).map((_, index) => (
        <span
          key={index}
          className="skeleton bravo-skeleton"
          style={{ height: lineHeight, width: index === lines - 1 ? '65%' : '100%' }}
        />
      ))}
    </span>
  );
}
