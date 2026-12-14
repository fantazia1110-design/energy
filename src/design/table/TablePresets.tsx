'use client';
import React from 'react';
import { DataTable } from '@/design/primitives/Table';
import { EmptyState } from '@/design/primitives/Feedback';
/** Table presets مركزية فوق DataTable — الأنواع المستخدمة فعليًا فقط:
 *  Transaction / Inventory / Financial (وسوم صنف بلا CSS خاص) + StaticReportTable (جداول تقارير ثابتة). */

export function TransactionTable<T>(props: React.ComponentProps<typeof DataTable<T>>) {
  return <DataTable {...props} tableClassName={`transaction-table ${props.tableClassName ?? ''}`} />;
}
export function InventoryTable<T>(props: React.ComponentProps<typeof DataTable<T>>) {
  return <DataTable {...props} tableClassName={`inventory-table ${props.tableClassName ?? ''}`} />;
}
export function FinancialTable<T>(props: React.ComponentProps<typeof DataTable<T>>) {
  return <DataTable {...props} tableClassName={`financial-table ${props.tableClassName ?? ''}`} />;
}

/* ── التقارير المطبوعة ──
   جدول عرض ثابت (لا فرز/ترقيم/اختيار صفوف). يوحّد جداول التقارير التي كانت
   تكتب <table> يدويًا في كل صفحة، دون إقحام DataTable التفاعلي عليها.
   الأعمدة تأتي بـ header/render فقط، والتنسيق (.data-table/.table) يُمرَّر صريحًا. */
export type ReportColumn<T> = {
  key: string;
  header: React.ReactNode;
  render?: (item: T, index: number) => React.ReactNode;
  className?: string;
  align?: 'start' | 'center' | 'end' | (string & {});
};

export function StaticReportTable<T>({
  columns,
  data,
  keyExtractor,
  tableClassName = 'data-table w-full',
  emptyTitle = 'لا توجد بيانات',
  footer,
  caption,
  emptyMode = 'placeholder',
  footerRows,
  emptyRowText,
}: {
  columns: ReportColumn<T>[];
  data: T[];
  keyExtractor: (item: T, index: number) => string;
  tableClassName?: string;
  emptyTitle?: string;
  footer?: React.ReactNode;
  /** صفوف تذييل جاهزة بدل footer، مع دعم colSpan لصفوف المجاميع. */
  footerRows?: Array<Array<{ content: React.ReactNode; colSpan?: number; className?: string }>>;
  caption?: React.ReactNode;
  /**
   * 'placeholder' (افتراضي): يعرض EmptyState عند غياب البيانات.
   * 'headers-only': يُبقي جدول التقارير بترويساته وقيم صفرية — يطابق شكل
   * جدول تقرير مطبوع فارغ، بدل استبداله بحالة فارغة (تغيير بصري غير مقصود).
   */
  emptyMode?: 'placeholder' | 'headers-only';
  /** نص صف «لا بيانات» داخل tbody يمتد على كل الأعمدة (شكل جداول التقارير). */
  emptyRowText?: string;
}) {
  if (data.length === 0 && emptyMode === 'placeholder') return <EmptyState title={emptyTitle} />;
  return (
    <table className={tableClassName}>
      {caption ? <caption>{caption}</caption> : null}
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c.key} className={c.className} style={c.align ? { textAlign: (c.align === 'start' ? 'start' : c.align) as React.CSSProperties['textAlign'] } : undefined}>
              {c.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((item, index) => (
          <tr key={keyExtractor(item, index)}>
            {columns.map((c) => (
              <td key={c.key} className={c.className} style={c.align ? { textAlign: (c.align === 'start' ? 'start' : c.align) as React.CSSProperties['textAlign'] } : undefined}>
                {c.render ? c.render(item, index) : String((item as Record<string, unknown>)[c.key] ?? '')}
              </td>
            ))}
          </tr>
        ))}
        {data.length === 0 && emptyRowText ? (
          <tr>
            <td colSpan={columns.length} className="text-center text-[var(--text-muted)] py-6">
              {emptyRowText}
            </td>
          </tr>
        ) : null}
      </tbody>
      {footerRows?.length ? (
        <tfoot>
          {footerRows.map((cells, ri) => (
            <tr key={ri}>
              {cells.map((cell, ci) => (
                <td key={ci} colSpan={cell.colSpan} className={cell.className}>
                  {cell.content}
                </td>
              ))}
            </tr>
          ))}
        </tfoot>
      ) : footer ? (
        <tfoot>{footer}</tfoot>
      ) : null}
    </table>
  );
}
