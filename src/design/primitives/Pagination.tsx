'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/design/primitives/Button';
import { CountText } from '@/design/primitives/Text';

/** عدد الصفوف في صفحة الجداول الموحّدة — نفس رقم صفحة المواد الخام. */
export const TABLE_PAGE_SIZE = 25;

export interface TablePaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

/**
 * الشريط الوحيد للتنقل بين صفحات الجداول: «السابق» + أرقام الصفحات + «التالي».
 * كل الجداول (بما فيها سجل التدقيق) تستخدم هذا المكوّن — الشكل والألوان
 * من الطبقة الموحّدة `.table-pagination` في `src/app/tables.css`.
 */
export function TablePagination({ currentPage, totalPages, onPageChange }: TablePaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav className="table-pagination" aria-label="التنقل بين الصفحات">
      <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <Button
          bare
          className="btn btn-sm btn-outline justify-self-start"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
        >
          <ChevronRight size={16} />
          السابق
        </Button>
        <div className="flex flex-wrap items-center justify-center gap-1.5" role="group" aria-label="أرقام الصفحات">
          {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => {
            const isCurrent = page === currentPage;
            return (
              <Button
                bare
                key={page}
                type="button"
                className={`grid h-9 min-w-9 place-items-center dsr-chip border px-2 text-sm font-bold transition-colors ${isCurrent ? 'border-[var(--sc,var(--p-3b82f6))] bg-[var(--sc,var(--p-3b82f6))] text-[color:var(--sys-surface)] shadow-sm' : 'border-[var(--border)] bg-[color:var(--sys-surface)] text-[var(--text-primary)] hover:border-[var(--sc,var(--p-3b82f6))] hover:text-[var(--sc,var(--p-3b82f6))]'}`}
                onClick={() => onPageChange(page)}
                ariaLabel={`الصفحة ${page}`}
                ariaCurrent={isCurrent ? 'page' : undefined}
              >
                <CountText value={page} />
              </Button>
            );
          })}
        </div>
        <Button
          bare
          className="btn btn-sm btn-outline justify-self-end"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages}
        >
          التالي
          <ChevronLeft size={16} />
        </Button>
      </div>
    </nav>
  );
}

export default TablePagination;
