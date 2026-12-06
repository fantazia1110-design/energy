import React from 'react';

/** صف تفاصيل ممتد تحت صف الجدول — المكان الوحيد المسموح فيه بـ <tr>/<td> خام لصفوف التفاصيل. */
export function TableDetailRow({ colSpan, children }: { colSpan: number; children: React.ReactNode }) {
  return (
    <tr className="bravo-dt-detail">
      <td colSpan={colSpan} className="px-4 py-3 border-b border-[var(--border)]">
        {children}
      </td>
    </tr>
  );
}

export default TableDetailRow;
