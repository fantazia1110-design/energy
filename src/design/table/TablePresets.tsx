'use client';
import React from 'react';
import { DataTable } from '@/design/primitives/Table';
import { EmptyState } from '@/design/primitives/Feedback';
/** Table presets مركزية: Editable/Selection/Hierarchical/Transaction/Inventory/Financial/Responsive عبر DataTable. */
type Col<T> = { key: string; header: React.ReactNode; render?: (item: T, index: number) => React.ReactNode; className?: string; align?: 'start' | 'center' | 'end' };
export function EditableTable<T>({ columns, data, keyExtractor, onRowClick, isLoading, emptyMessage, pagination, rowWrapper, tableClassName }: { columns: Col<T>[]; data: T[]; keyExtractor: (item: T) => string; onRowClick?: (item: T) => void; isLoading?: boolean; emptyMessage?: string; pagination?: { currentPage: number; totalPages: number; onPageChange: (p: number) => void }; rowWrapper?: ({ children, item }: { children: React.ReactNode; item: T }) => React.ReactNode; tableClassName?: string }) {
  return <DataTable columns={columns} data={data} keyExtractor={keyExtractor} onRowClick={onRowClick} isLoading={isLoading} emptyMessage={emptyMessage} pagination={pagination} rowWrapper={rowWrapper} tableClassName={`editable-table ${tableClassName ?? ''}`} />;
}
export function SelectionTable<T>({ columns, data, keyExtractor, selected, onToggle, onRowClick, isLoading, emptyMessage, pagination }: { columns: Col<T>[]; data: T[]; keyExtractor: (item: T) => string; selected: Set<string>; onToggle: (id: string, on: boolean) => void; onRowClick?: (item: T) => void; isLoading?: boolean; emptyMessage?: string; pagination?: { currentPage: number; totalPages: number; onPageChange: (p: number) => void } }) {
  const cols: Col<T>[] = [{ key: '__sel', header: '', render: (item) => { const id = keyExtractor(item); return <input type="checkbox" aria-label={`تحديد ${id}`} checked={selected.has(id)} onChange={(e) => onToggle(id, e.target.checked)} style={{ accentColor: 'var(--sc, var(--ds-color-violet-700))' }} />; } }, ...columns];
  return <DataTable columns={cols} data={data} keyExtractor={keyExtractor} onRowClick={onRowClick} isLoading={isLoading} emptyMessage={emptyMessage} pagination={pagination} tableClassName="selection-table" />;
}
export function HierarchicalTable<T>({ columns, data, keyExtractor, getChildren, onRowClick, isLoading, emptyMessage }: { columns: Col<T>[]; data: T[]; keyExtractor: (item: T) => string; getChildren: (item: T) => T[]; onRowClick?: (item: T) => void; isLoading?: boolean; emptyMessage?: string }) {
  const flat: T[] = [];
  const walk = (items: T[]) => { for (const it of items) { flat.push(it); walk(getChildren(it)); } };
  walk(data);
  return <DataTable columns={columns} data={flat} keyExtractor={keyExtractor} onRowClick={onRowClick} isLoading={isLoading} emptyMessage={emptyMessage} tableClassName="hierarchical-table" />;
}
export function TransactionTable<T>(props: React.ComponentProps<typeof DataTable<T>>) {
  return <DataTable {...props} tableClassName={`transaction-table ${props.tableClassName ?? ''}`} />;
}
export function InventoryTable<T>(props: React.ComponentProps<typeof DataTable<T>>) {
  return <DataTable {...props} tableClassName={`inventory-table ${props.tableClassName ?? ''}`} />;
}
export function FinancialTable<T>(props: React.ComponentProps<typeof DataTable<T>>) {
  return <DataTable {...props} tableClassName={`financial-table ${props.tableClassName ?? ''}`} />;
}
export function ResponsiveTable<T>(props: React.ComponentProps<typeof DataTable<T>>) {
  // السلوك التجاوبي يعتمد data-table-mode من adaptive.css/SizingProvider — لا تُعاد إدارته هنا.
  return <DataTable {...props} tableClassName={`bravo-data-table ${props.tableClassName ?? ''}`} />;
}
export function TableEmpty({ title = 'لا توجد بيانات' }: { title?: string }) {
  return <EmptyState title={title} />;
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
