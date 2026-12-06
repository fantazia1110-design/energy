'use client';

import React from 'react';

/**
 * Canonical table primitives. `DataTable` is a protected implementation and
 * remains the single source at `src/components/ui/DataTable.tsx`; this module is
 * the official design-layer surface for it and for the shared cell helpers.
 */
export { default as DataTable } from '@/design/primitives/table/DataTable';
export type { Column, DataTableProps } from '@/design/primitives/table/DataTable';
export { RMTableCard } from './Card';
export { RMMoney } from './Text';

/**
 * حزمة بنية الجداول المنخفضة المستوى — للمستندات والجداول المخصّصة التي لا
 * تناسبها `DataTable`. تُمرّر كل الخصائص كما هي (className/style/data-*)
 * حتى يبقى الشكل الناتج مطابقًا تمامًا للجدول المكتوب يدويًا.
 */
type TableElementProps<T extends keyof React.JSX.IntrinsicElements> =
  React.ComponentPropsWithoutRef<T>;

export const Table = React.forwardRef<HTMLTableElement, TableElementProps<'table'>>(
  function Table(props, ref) {
    return <table ref={ref} {...props} />;
  },
);

export const THead = React.forwardRef<HTMLTableSectionElement, TableElementProps<'thead'>>(
  function THead(props, ref) {
    return <thead ref={ref} {...props} />;
  },
);

export const TBody = React.forwardRef<HTMLTableSectionElement, TableElementProps<'tbody'>>(
  function TBody(props, ref) {
    return <tbody ref={ref} {...props} />;
  },
);

export const TR = React.forwardRef<HTMLTableRowElement, TableElementProps<'tr'>>(
  function TR(props, ref) {
    return <tr ref={ref} {...props} />;
  },
);

export const TH = React.forwardRef<HTMLTableCellElement, TableElementProps<'th'>>(
  function TH(props, ref) {
    return <th ref={ref} {...props} />;
  },
);

export const TD = React.forwardRef<HTMLTableCellElement, TableElementProps<'td'>>(
  function TD(props, ref) {
    return <td ref={ref} {...props} />;
  },
);

/** خلية الكود الموحدة — شارة تنقلب عند الوقوف مثل الخامات */
export function RMCode({ children }: { children: React.ReactNode }) {
  return (
    <span className="font-mono rm-code">
      {children}
    </span>
  );
}
