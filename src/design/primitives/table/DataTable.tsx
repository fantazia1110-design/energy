'use client';
import { detailSurface } from '@/lib/detail-surface';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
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


/* أعمدة الهاتف الأساسية: الاسم + الكمية + القيمة + الحالة فقط،
   وباقي الحقول في صف تفاصيل قابل للتوسيع — لا حشر ولا كسر كلمات. */
const IDENTITY_RE = /^(name|title|supplier|customer|product|material|item|employee|warehouse|account)$/i;
const QTY_RE = /available|quantity|qty|stock|count/i;
const VALUE_RE = /value|total|amount|price|cost|balance|debit|credit|paid|due/i;
const STATUS_RE = /status|state/i;
const ACTIONS_RE = /actions/i;

function isActions<T>(c: Column<T>) { return ACTIONS_RE.test(c.key) || !!c.className?.includes('rm-col-actions'); }
function headerText<T>(c: Column<T>) { return c.mobileLabel ?? (typeof c.header === 'string' ? c.header : ''); }

export function essentialColumns<T>(columns: Column<T>[]): Column<T>[] {
  /* الحالة مش من الأساسي: مكانها صف التفاصيل (باقي المعلومات) */
  const isStatus = (c: Column<T>) => STATUS_RE.test(c.key) || !!c.className?.includes('rm-col-status') || headerText(c) === 'الحالة';
  const usable = columns.filter((c) => !isActions(c) && !isStatus(c));
  if (usable.length <= 3) return usable;
  const picked = new Set<string>();
  const pick = (c?: Column<T>) => { if (c && picked.size < 3) picked.add(c.key); };
  pick(usable.find((c) => IDENTITY_RE.test(c.key) || c.className?.includes('rm-col-name'))
    ?? usable.find((c) => !/code/i.test(c.key)));
  pick(usable.find((c) => QTY_RE.test(c.key) || /الكمية|المتاح|الرصيد الكمي/.test(headerText(c))));
  pick(usable.find((c) => (VALUE_RE.test(c.key) && !QTY_RE.test(c.key)) || /القيمة|الإجمالي|السعر|المبلغ/.test(headerText(c))));
  for (const c of usable) { if (picked.size >= 3) break; if (!/code/i.test(c.key)) pick(c); }
  return usable.filter((c) => picked.has(c.key));
}

function essentialRole<T>(c: Column<T>): string {
  if (IDENTITY_RE.test(c.key) || c.className?.includes('rm-col-name')) return 'identity';
  if (STATUS_RE.test(c.key) || c.className?.includes('rm-col-status')) return 'status';
  if (QTY_RE.test(c.key)) return 'qty';
  if (VALUE_RE.test(c.key)) return 'value';
  return 'field';
}

const SHORT_HEADERS: Record<string, string> = {
  'اسم المادة': 'المادة', 'اسم المنتج': 'المنتج', 'إجمالي المشتريات': 'المشتريات',
  'إجمالي المدفوع': 'المدفوع', 'الرصيد المستحق': 'المستحق', 'التاريخ والوقت': 'التاريخ',
  'رقم الأمر': 'الأمر', 'عدد الأوامر': 'الأوامر', 'الكمية المتاحة': 'المتاح',
  'إجمالي المبيعات': 'المبيعات', 'سعر البيع': 'السعر', 'سعر الشراء': 'الشراء',
};
function shortHeader<T>(c: Column<T>): React.ReactNode {
  const t = headerText(c);
  return SHORT_HEADERS[t] ?? c.header;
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

/* وضع العرض من الإعدادات: شكل الهاتف = أعمدة أساسية + تفاصيل،
   شكل الكمبيوتر بمقاسات الهاتف = كل الأعمدة بنفس الترتيب. */
function useCompactTable() {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia('(max-width: 767px)');
      mq.addEventListener('change', onChange);
      window.addEventListener('bravo:display-mode', onChange);
      return () => { mq.removeEventListener('change', onChange); window.removeEventListener('bravo:display-mode', onChange); };
    },
    () => window.matchMedia('(max-width: 767px)').matches
      && document.documentElement.dataset.bravoDisplayMode !== 'desktop-phone',
    () => false,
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
  const compact = useCompactTable();
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const toggleExpanded = (k: string) => setExpanded((prev) => { const n = new Set(prev); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  /* اختيار الأعمدة الظاهرة/المخفية — يتحفظ لكل جدول على حدة */
  const tableSig = columns.map((c) => c.key).join('|');
  const storageKey = `bravo-table-cols:${typeof window !== 'undefined' ? window.location.pathname : ''}:${tableSig}`;
  const [hiddenKeys, setHiddenKeys] = useState<ReadonlySet<string>>(new Set());
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) setHiddenKeys(new Set(JSON.parse(raw) as string[]));
    } catch { /* تجاهل */ }
  }, [storageKey]);
  useEffect(() => {
    if (!pickerOpen) return;
    const onDoc = (e: MouseEvent) => { if (!pickerRef.current?.contains(e.target as Node)) setPickerOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPickerOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [pickerOpen]);
  const toggleColumn = (key: string) => setHiddenKeys((prev) => {
    const next = new Set(prev);
    if (next.has(key)) next.delete(key);
    else if (columns.length - next.size > 1) next.add(key);
    try { window.localStorage.setItem(storageKey, JSON.stringify([...next])); } catch { /* تجاهل */ }
    return next;
  });
  const visibleColumns = columns.filter((c) => !hiddenKeys.has(c.key));
  const columnsPicker = (
    <div className="dt-columns-picker" ref={pickerRef}>
      <button type="button" className="dt-columns-btn" aria-haspopup="true" aria-expanded={pickerOpen}
        onClick={() => setPickerOpen((v) => !v)}>
        <span aria-hidden="true">▦</span> الأعمدة
        {hiddenKeys.size ? <span className="dt-columns-count">{visibleColumns.length}/{columns.length}</span> : null}
      </button>
      {pickerOpen ? (
        <div className="dt-columns-menu" role="menu" aria-label="اختيار الأعمدة الظاهرة">
          {columns.map((col) => {
            const label = headerText(col) || col.key;
            const shown = !hiddenKeys.has(col.key);
            return (
              <button key={col.key} type="button" role="menuitemcheckbox" aria-checked={shown}
                className={`dt-columns-item${shown ? ' is-shown' : ''}`} onClick={() => toggleColumn(col.key)}>
                <span className="dt-columns-check" aria-hidden="true">{shown ? '✓' : ''}</span>
                <span>{label}</span>
              </button>
            );
          })}
          {hiddenKeys.size ? (
            <button type="button" className="dt-columns-reset" onClick={() => { setHiddenKeys(new Set()); try { window.localStorage.removeItem(storageKey); } catch { /* تجاهل */ } }}>
              إظهار الكل
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
  const essential = compact ? essentialColumns(visibleColumns) : visibleColumns;
  const detailCols = compact ? visibleColumns.filter((c) => !essential.includes(c)) : [];
  const hasDetails = detailCols.length > 0;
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

  const cellValue = (col: Column<T>, item: T, idx: number) =>
    col.render ? col.render(item, idx) : (item as Record<string, unknown>)[col.key] as React.ReactNode;

  /* مؤشر بسيط داخل أول خلية — من غير عمود/خانة سهم.
     الضغط على الصف نفسه يفتح التفاصيل، والمؤشر يبدّلها كمان. */
  const expandIndicator = (rowKey: string) => hasDetails ? (
    <button type="button" className="dt-row-indicator" aria-expanded={expanded.has(rowKey)}
      aria-label={expanded.has(rowKey) ? 'إخفاء التفاصيل' : 'عرض كل التفاصيل'}
      onClick={(e) => { e.stopPropagation(); toggleExpanded(rowKey); }}>
      <span aria-hidden="true" className={`dt-expand-chevron${expanded.has(rowKey) ? ' is-open' : ''}`} />
    </button>
  ) : null;
  const rowOpen = (item: T, rowKey: string) => () => {
    if (onRowClick) onRowClick(item);
    else if (hasDetails) toggleExpanded(rowKey);
  };

  const detailRow = (item: T, idx: number, rowKey: string, colSpan: number) =>
    hasDetails && expanded.has(rowKey) ? (
      <tr key={`${rowKey}-details`} className="dt-detail-row">
        <td colSpan={colSpan}>
          <div className="dt-detail-grid">
            {detailCols.map((col) => (
              <div key={col.key} className={`dt-detail-item${isActions(col) ? ' dt-detail-actions' : ''}`}>
                {!isActions(col) && headerText(col) ? <span className="dt-detail-label">{headerText(col)}</span> : null}
                <div className="dt-detail-value">{cellValue(col, item, idx)}</div>
              </div>
            ))}
          </div>
        </td>
      </tr>
    ) : null;

  /* الوضع البسيط: نفس الجدول، وعلى الهاتف أعمدة أساسية + تفاصيل قابلة للتوسيع. */
  if (variant === 'plain') {
    const plainTable = (
      <table className={`${tableBaseClassName} bravo-smart-table${tableClassName ? ` ${tableClassName}` : ''}`}>
        <thead>
          <tr>
            {essential.map((col) => (
              <th scope="col" key={col.key} data-column-key={col.key} data-field-role={essentialRole(col) === 'identity' ? 'identity' : /(code|number|ref)/i.test(col.key) ? 'code' : essentialRole(col) === 'status' ? 'status' : /category/i.test(col.key) ? 'category' : undefined} data-cell-kind={isActions(col) ? 'actions' : undefined} data-essential-role={compact ? essentialRole(col) : undefined} className={col.headerClassName || col.className || undefined}>{compact ? shortHeader(col) : col.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visibleData.map((item, idx) => {
            const rowKey = keyExtractor(item, idx);
            return (
              <React.Fragment key={rowKey}>
                <tr {...((onRowClick || hasDetails) ? detailSurface(rowOpen(item, rowKey)) : {})}
                  className={hasDetails ? `dt-expandable-row${expanded.has(rowKey) ? ' is-expanded' : ''}` : undefined}
                  aria-expanded={hasDetails ? expanded.has(rowKey) : undefined}>
                  {essential.map((col, colIdx) => (
                    <td key={col.key} data-essential-role={compact ? essentialRole(col) : undefined} className={col.className || undefined}>
                      {colIdx === 0 ? expandIndicator(rowKey) : null}
                      {cellValue(col, item, idx)}
                    </td>
                  ))}
                </tr>
                {detailRow(item, idx, rowKey, essential.length)}
              </React.Fragment>
            );
          })}
          {visibleData.length === 0 ? emptyRow ?? null : null}
        </tbody>
      </table>
    );
    return (
      <>
        <div className="dt-toolbar">{columnsPicker}</div>
        <div className={`dt-scroll-region ${wrapperClassName || ''}`} tabIndex={0} role="region" aria-label="جدول البيانات">{plainTable}</div>
        {resolvedPagination ? <TablePagination {...resolvedPagination} /> : null}
      </>
    );
  }
  if (isLoading) {
    return (
      <div className="table-container dt-scroll-region" aria-busy="true">
        <table className={`table bravo-smart-table${tableClassName ? ' ' + tableClassName : ''}`}>
          <thead>
            <tr>
              {essential.map(col => (
                <th scope="col" key={col.key} data-column-key={col.key} data-field-role={essentialRole(col) === 'identity' ? 'identity' : /(code|number|ref)/i.test(col.key) ? 'code' : essentialRole(col) === 'status' ? 'status' : /category/i.test(col.key) ? 'category' : undefined} data-cell-kind={isActions(col) ? 'actions' : undefined} data-essential-role={compact ? essentialRole(col) : undefined} className={`bravo-data-table-head px-4 py-3.5 ${col.className || ''}${alignClass(col.align)}`}>
                  {compact ? shortHeader(col) : col.header}
                </th>
              ))}
              </tr>
          </thead>
          <tbody>
            {[...Array(5)].map((_, i) => (
              <tr key={i}>
                {essential.map((col) => (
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
    return <EmptyState title={emptyMessage} icon={emptyIcon} />;
  }

  return (
    <div className="bravo-table-card">
      <div className="dt-toolbar">{columnsPicker}</div>
      <div className="table-container overflow-x-auto dt-scroll-region dt-fit-viewport" data-table-view={compact ? 'essential' : 'full'} role="region" aria-label="جدول البيانات" tabIndex={0}>
        <table className={`table bravo-data-table bravo-smart-table${tableClassName ? ' ' + tableClassName : ''}`}>
          <thead>
            <tr>
              {essential.map((col) => (
                <th scope="col" key={col.key} data-column-key={col.key} data-field-role={essentialRole(col) === 'identity' ? 'identity' : /(code|number|ref)/i.test(col.key) ? 'code' : essentialRole(col) === 'status' ? 'status' : /category/i.test(col.key) ? 'category' : undefined} data-cell-kind={isActions(col) ? 'actions' : undefined} data-essential-role={compact ? essentialRole(col) : undefined} className={`bravo-data-table-head px-4 py-3.5 ${col.className || ''}${alignClass(col.align)}`}>
                  {compact ? shortHeader(col) : col.header}
                </th>
              ))}
              </tr>
          </thead>
          <tbody>
            {visibleData.map((item, idx) => {
              const rowKey = keyExtractor(item, idx);
              const rowContent = [
                ...essential.map((col, colIdx) => (
                  <td
                    key={col.key}
                    data-column-key={col.key}
                    data-essential-role={compact ? essentialRole(col) : undefined}
                    data-field-role={essentialRole(col) === 'identity' ? 'identity' : /(code|number|ref)/i.test(col.key) ? 'code' : essentialRole(col) === 'status' ? 'status' : /category/i.test(col.key) ? 'category' : undefined}
                    data-label={headerText(col) || undefined}
                    data-cell-kind={isActions(col) ? 'actions' : undefined}
                    className={`px-4 py-3 border-b border-[var(--border)] ${col.className || ''}${col.cellAlign ? cellAlignClass(col.cellAlign) : alignClass(col.align)}`}
                  >
                    <div className="dt-cell-value">{colIdx === 0 ? expandIndicator(rowKey) : null}{cellValue(col, item, idx)}</div>
                  </td>
                )),
              ];
              const mainRow = RowWrapper
                ? <RowWrapper key={rowKey} item={item}>{rowContent}</RowWrapper>
                : <DefaultTableRow key={rowKey} onRowClick={(onRowClick || hasDetails) ? rowOpen(item, rowKey) : undefined} className={`group default-hover${hasDetails ? ` dt-expandable-row${expanded.has(rowKey) ? ' is-expanded' : ''}` : ''}`}>{rowContent}</DefaultTableRow>;
              return (
                <React.Fragment key={rowKey}>
                  {mainRow}
                  {detailRow(item, idx, rowKey, essential.length)}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {resolvedPagination ? <TablePagination {...resolvedPagination} /> : null}
    </div>
  );
}
