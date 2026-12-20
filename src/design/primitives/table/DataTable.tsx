'use client';
import { detailSurface } from '@/lib/detail-surface';

import React, { useState, useSyncExternalStore } from 'react';
import { Button } from '@/design/primitives/Button';
import {
  TablePagination,
  TABLE_PAGE_SIZE,
  type TablePaginationProps,
} from '@/design/primitives/Pagination';
import { CONTROL_EVENT, policyPageSize } from '@/design/system/control/policy';
import EmptyState from '@/design/primitives/feedback/EmptyState';

/* حجم الصفحة من التحكم المركزي بلا وميض ولا اختلاف بين السيرفر والمتصفح:
   getServerSnapshot = الثابت (25)، وبعد الترطيب نقرأ السياسة الفعلية.
   أي تغيير في المحرك ينشر CONTROL_EVENT فيُعاد الحساب فورًا. */
function subscribePageSize(onChange: () => void): () => void {
  window.addEventListener(CONTROL_EVENT, onChange);
  return () => window.removeEventListener(CONTROL_EVENT, onChange);
}

interface Column<T> {
  key: string;
  header: React.ReactNode;
  /** عنوان البطاقة على الهاتف عندما يكون رأس العمود عنصرًا وليس نصًا. */
  mobileLabel?: string;
  render?: (item: T, index: number) => React.ReactNode;
  className?: string;
  /** كلاس للرأس فقط (وضع plain) — يسمح بمحاذاة مختلفة عن الخلية. */
  headerClassName?: string;
  /** محاذاة قيم الخلايا لو مختلفة عن محاذاة الرأس (الأرقام: الرأس متوسّط والقيمة start) */
  cellAlign?: 'start' | 'center' | 'end';
  /**
   * محاذاة العمود — بتتطبّق على الرأس والخلية مع بعض عشان
   * العنوان يبقى فوق محتواه بالظبط (start = من اليمين في RTL).
   * الافتراضي: center (مناسب للأرقام والشارات).
   */
  align?: 'start' | 'center' | 'end' | (string & {});
}

export type { Column };

/**
 * كلاس المحاذاة — بيتضاف للرأس والخلية مع بعض عشان العنوان
 * يبقى فوق محتواه بالظبط (start = من اليمين في RTL).
 * بنستخدم كلاس مش inline style عشان الطبقة الموحّدة للجداول
 * (src/app/tables.css) هي اللي تتحكم في المحاذاة.
 */
function alignClass(align?: Column<unknown>['align']): string {
  if (align === 'start') return ' rm-col-text';
  if (align === 'end') return ' rm-col-end';
  return '';
}

/** محاذاة قيمة الخلية لوحدها (الرأس يفضل متوسّط): الأرقام start + أرقام ثابتة العرض. الشكل في tables-standard.css */
function cellAlignClass(a: 'start' | 'center' | 'end'): string {
  return ` dt-cell-${a}`;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (item: T, index: number) => string;
  onRowClick?: (item: T) => void;
  isLoading?: boolean;
  emptyMessage?: string;
  /** أيقونة معبرة للحالة الفارغة (افتراضي: صندوق بريد) — تُعرض بيضاء داخل شريحة 3D بلون القسم */
  emptyIcon?: React.ReactNode;
  pagination?: TablePaginationProps;
  /**
   * التقسيم التلقائي لصفوف الجدول على صفحات من 25 عند عدم تمرير `pagination`.
   * يُوقف في الجداول التي تدير ظهور صفوفها بنفسها (مثل «عرض المزيد»).
   */
  autoPaginate?: boolean;
  rowWrapper?: ({ children, item }: { children: React.ReactNode; item: T }) => React.ReactNode;
  /** أصناف إضافية على عنصر <table> — لضبط عرض الأعمدة وحجم الخط. */
  tableClassName?: string;
  /**
   * `card` (افتراضي) = بطاقة + رأس ملوّن + تأثير وقوف على الصفوف.
   * `plain` = نفس <table className="table"> الخام بلا أي غلاف أو تلوين إضافي،
   * للشاشات القديمة اللي لازم تفضل مطابقة بصريًا 100% أثناء الترحيل.
   */
  variant?: 'card' | 'plain';
  /** وضع `plain` فقط: صنف <table> الأساسي (افتراضي: table). */
  tableBaseClassName?: string;
  /**
   * وضع `plain` فقط: صف يُعرض عندما تكون البيانات فارغة (بدل بطاقة empty-state).
   */
  emptyRow?: React.ReactNode;
  /** وضع `plain` فقط: كلاسات الغلاف حول الجدول (افتراضي: overflow-x-auto). */
  wrapperClassName?: string;
}

function DefaultTableRow<T>({ children, onRowClick, className }: { children: React.ReactNode; onRowClick?: () => void, className?: string }) {
  return (
    <tr
      {...(onRowClick ? detailSurface(onRowClick) : {})}
      className={`bravo-dt-row transition-all duration-[var(--ds-t-0p2)] ease-out ${onRowClick ? 'cursor-pointer' : ''} ${className || ''}`}
      style={{ position: 'relative' }}
    >
      {children}
    </tr>
  );
}

function subscribeCompactTable(onChange: () => void) {
  const query = window.matchMedia('(max-width: 767px)');
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** Phones show every field in a labelled two-column record, without scaling. */
function TableViewport({ children }: { children: React.ReactNode }) {
  const compact = useSyncExternalStore(subscribeCompactTable, () => window.matchMedia('(max-width: 767px)').matches, () => false);
  const [horizontal, setHorizontal] = useState(false);
  return (
    <>
      {compact && (
        <div className="dt-view-controls" role="group" aria-label="طريقة عرض البيانات">
          <Button bare type="button" className={`dt-view-mode ${!horizontal ? 'is-active' : ''}`} onClick={() => setHorizontal(false)} aria-pressed={!horizontal}>كل البيانات</Button>
          <Button bare type="button" className={`dt-view-mode ${horizontal ? 'is-active' : ''}`} onClick={() => setHorizontal(true)} aria-pressed={horizontal}>جدول أفقي</Button>
        </div>
      )}
      <div className="table-container overflow-x-auto dt-scroll-region dt-fit-viewport" data-table-view={compact && !horizontal ? 'records' : 'full'} tabIndex={0} role="region" aria-label={compact && !horizontal ? 'كل بيانات السجلات' : 'جدول البيانات — مرّر أفقيًا لعرض باقي الأعمدة'}>
        {children}
      </div>
    </>
  );
}

export default function DataTable<T>({
  columns,
  data,
  keyExtractor,
  onRowClick,
  isLoading,
  emptyMessage = 'لا توجد بيانات',
  emptyIcon,
  pagination,
  autoPaginate = true,
  rowWrapper: RowWrapper,
  tableClassName,
  tableBaseClassName = 'table',
  variant = 'card',
  emptyRow,
  wrapperClassName = 'overflow-x-auto',
}: DataTableProps<T>) {
  const [autoPage, setAutoPage] = useState(1);
  const pageSize = useSyncExternalStore(
    subscribePageSize,
    () => policyPageSize(TABLE_PAGE_SIZE),
    () => TABLE_PAGE_SIZE,
  );
  const autoTotalPages = Math.max(1, Math.ceil(data.length / pageSize));
  const useAutoPagination = autoPaginate && !pagination && data.length > pageSize;
  const activePage = Math.min(autoPage, autoTotalPages);
  const resolvedPagination: TablePaginationProps | undefined = pagination ?? (
    useAutoPagination
      ? { currentPage: activePage, totalPages: autoTotalPages, onPageChange: setAutoPage }
      : undefined
  );
  const visibleData = useAutoPagination
    ? data.slice((activePage - 1) * pageSize, activePage * pageSize)
    : data;

  /* الوضع البسيط: نفس بنية <table className="table"> المكتوبة يدويًا في الشاشات
     القديمة — بدون .bravo-table-card ولا تلوين رأس ولا كلاسات صفوف. الشريط
     الموحّد يُضاف فقط عند تجاوز عدد الصفوف حجم الصفحة. */
  if (variant === 'plain') {
    const plainTable = (
      <table className={`${tableBaseClassName}${tableClassName ? ` ${tableClassName}` : ''}`}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th scope="col" key={col.key} className={col.headerClassName || col.className || undefined}>{col.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visibleData.map((item, idx) => (
            <tr key={keyExtractor(item, idx)} {...(onRowClick ? detailSurface(() => onRowClick(item)) : {})}>
              {columns.map((col) => (
                <td key={col.key} className={col.className || undefined}>
                  {col.render ? col.render(item, idx) : (item as Record<string, unknown>)[col.key] as React.ReactNode}
                </td>
              ))}
            </tr>
          ))}
          {visibleData.length === 0 ? emptyRow ?? null : null}
        </tbody>
      </table>
    );
    return (
      <>
        <div className={`dt-scroll-region ${wrapperClassName || ''}`} tabIndex={0} role="region" aria-label="جدول البيانات — مرّر أفقيًا لعرض باقي الأعمدة">{plainTable}</div>
        {resolvedPagination ? <TablePagination {...resolvedPagination} /> : null}
      </>
    );
  }
  if (isLoading) {
    return (
      <div className="table-container dt-scroll-region" aria-busy="true">
        <table className={`table${tableClassName ? ' ' + tableClassName : ''}`}>
          <thead>
            <tr>
              {columns.map(col => (
                <th scope="col" key={col.key} className={`bravo-data-table-head px-4 py-3.5 ${col.className || ''}${alignClass(col.align)}`}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...Array(5)].map((_, i) => (
              <tr key={i}>
                {columns.map((col) => (
                  <td key={col.key} className={alignClass(col.align)}>
                    <div className="skeleton h-4 w-full max-w-[var(--p-px-200)]" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (data.length === 0) {
    /* الحالة الفارغة من المصدر المركزي — نفس القالب في كل الجداول */
    return <EmptyState title={emptyMessage} icon={emptyIcon} />;
  }

  return (
    <div className="bravo-table-card">
      <TableViewport>
        <table className={`table bravo-data-table${tableClassName ? ' ' + tableClassName : ''}`}>
          <thead>
            <tr>
              {columns.map((col) => (
                <th scope="col" key={col.key} className={`bravo-data-table-head px-4 py-3.5 ${col.className || ''}${alignClass(col.align)}`}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleData.map((item, idx) => {
              /* الاسم هو عنوان البطاقة على الهاتف — الكود حقل عادي،
                 فلا يأخذ سطرًا كاملًا ولا يترك مساحة فارغة. */
              const identityIdx = columns.findIndex((c) => /^(name|title|supplier|customer|product|material|item|employee|warehouse|account)$/i.test(c.key) || c.className?.includes('rm-col-name'));
              const fieldCols = columns.filter((c, i) => i !== identityIdx && c.key !== 'actions' && !c.className?.includes('rm-col-actions'));
              const rowContent = columns.map((col, colIdx) => (
                <td
                  key={col.key}
                  data-column-key={col.key}
                  data-field-role={colIdx === identityIdx ? 'identity' : /code/i.test(col.key) ? 'code' : /status/i.test(col.key) || col.className?.includes('rm-col-status') ? 'status' : /category/i.test(col.key) ? 'category' : undefined}
                  data-span-row={fieldCols.length % 2 === 1 && col === fieldCols[fieldCols.length - 1] ? 'odd-last' : undefined}
                  data-label={col.mobileLabel ?? (typeof col.header === 'string' ? col.header : undefined)}
                  data-cell-kind={col.key === 'actions' || col.className?.includes('rm-col-actions') ? 'actions' : undefined}
                  className={`px-4 py-3 border-b border-[var(--border)] ${col.className || ''}${col.cellAlign ? cellAlignClass(col.cellAlign) : alignClass(col.align)}`}
                >
                  <div className="dt-cell-value">
                    {col.render ? col.render(item, idx) : (item as Record<string, unknown>)[col.key] as React.ReactNode}
                  </div>
                </td>
              ));

              if (RowWrapper) {
                return <RowWrapper key={keyExtractor(item, idx)} item={item}>{rowContent}</RowWrapper>;
              }
              return <DefaultTableRow key={keyExtractor(item, idx)} onRowClick={onRowClick ? () => onRowClick(item) : undefined} className="group default-hover">{rowContent}</DefaultTableRow>;
            })}
          </tbody>
        </table>
      </TableViewport>

      {resolvedPagination ? <TablePagination {...resolvedPagination} /> : null}
    </div>
  );
}
