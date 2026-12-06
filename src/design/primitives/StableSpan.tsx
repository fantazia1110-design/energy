'use client';

import React from 'react';

interface StableProps {
  as?: 'span' | 'td' | 'div' | 'label' | 'p';
  className?: string;
  children: React.ReactNode;
}

/** غلاف يعرض النصوص المتغيّرة بين السيرفر والعميل (مثل formatCurrency) بلا خطأ Hydration */
export default function Stable({ as = 'span', className, children }: StableProps) {
  const Tag = as;
  return (
    <Tag suppressHydrationWarning className={className}>
      {children}
    </Tag>
  );
}